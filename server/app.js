import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { ROLES } from '../src/data/authData.js';
import { EXTERNAL_TEAM_SCHEDULES, findPlanOverlap } from '../src/utils/planning.js';
import { findDuplicatePetition } from '../src/utils/petitions.js';
import { computeLiveRiskUnits } from '../src/utils/riskEngine.js';
import { formatDateTime } from '../src/utils/date.js';
import {
  hashPasswordScrypt,
  verifyPasswordScrypt,
  generateSessionToken,
  sha256Hex,
  parseCookies,
  formatSessionCookie,
  clearSessionCookie,
  validateUploadedFile,
  extractDocumentMetadata,
  createRateLimiter,
  MAX_UPLOAD_BYTES,
} from './security.js';
import {
  sanitizeUserRow,
  appendAuditLog,
  readHydratedState,
} from './db/sqlite.js';
import { runDailyReminders } from './worker.js';

const DEFAULT_CORS_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

const STATIC_MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.ico': 'image/x-icon',
};

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    ...DEFAULT_CORS_HEADERS,
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(body);
}

async function readJsonBody(req, limitBytes = 35 * 1024 * 1024) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > limitBytes) {
      const err = new Error('PAYLOAD_TOO_LARGE');
      err.statusCode = 413;
      throw err;
    }
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  if (!raw.trim()) return {};
  try {
    return JSON.parse(raw);
  } catch {
    const err = new Error('INVALID_JSON');
    err.statusCode = 400;
    throw err;
  }
}

function getClientMeta(req) {
  const xff = req.headers['x-forwarded-for'];
  const ip = typeof xff === 'string' && xff.length > 0
    ? xff.split(',')[0].trim()
    : req.socket?.remoteAddress || '127.0.0.1';
  const userAgent = String(req.headers['user-agent'] || '').slice(0, 200);
  return { ip, userAgent };
}

function getActorLabel(user) {
  if (!user) return 'Hệ thống';
  const roleLabel = ROLES[user.role]?.shortLabel || user.role;
  return `${user.fullName} (${roleLabel})`;
}

/**
 * Builds an enterprise-grade Node HTTP server backed by SQLite + append-only audit log.
 */
export function createAppServer({
  db,
  uploadDir = path.resolve(process.cwd(), 'server', 'uploads'),
  distDir = path.resolve(process.cwd(), 'dist'),
  serveStatic = false,
  loginRateLimitMax = 20,
} = {}) {
  fs.mkdirSync(uploadDir, { recursive: true });
  const loginLimiter = createRateLimiter({ windowMs: 60_000, maxAttempts: loginRateLimitMax });

  function getSessionUser(req) {
    const cookies = parseCookies(req.headers.cookie || '');
    const token = cookies.tts_session;
    if (!token) return null;

    const tokenHash = sha256Hex(token);
    const now = Date.now();
    const row = db
      .prepare(`
        SELECT s.id AS session_id, u.*
        FROM sessions s
        JOIN users u ON u.id = s.user_id
        WHERE s.token_hash = ? AND s.revoked_at IS NULL AND s.expires_at > ?
      `)
      .get(tokenHash, now);

    if (!row || !row.active) return null;
    return {
      sessionId: row.session_id,
      user: sanitizeUserRow(row),
    };
  }

  function requireAuth(req, res) {
    const auth = getSessionUser(req);
    if (!auth) {
      sendJson(res, 401, { ok: false, error: 'Chưa xác thực hoặc phiên làm việc đã hết hạn.' });
      return null;
    }
    return auth;
  }

  function requireRoles(auth, res, allowedRoles) {
    if (!auth) return false;
    if (!allowedRoles.includes(auth.user.role)) {
      sendJson(res, 403, {
        ok: false,
        error: `Vai trò "${ROLES[auth.user.role]?.label || auth.user.role}" không có quyền thực hiện thao tác này.`,
      });
      return false;
    }
    return true;
  }

  return http.createServer(async (req, res) => {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    const pathname = url.pathname;
    const method = (req.method || 'GET').toUpperCase();
    const meta = getClientMeta(req);

    try {
      // 1. Health Check
      if (method === 'GET' && pathname === '/healthz') {
        const auditCount = db.prepare('SELECT COUNT(*) AS cnt FROM audit_logs').get().cnt;
        return sendJson(res, 200, {
          ok: true,
          service: 'thanh-tra-so-api',
          storage: 'sqlite-wal',
          auditCount,
          timestamp: new Date().toISOString(),
        });
      }

      // 2. Auth endpoints
      if (method === 'POST' && pathname === '/api/auth/login') {
        const rate = loginLimiter.check(meta.ip);
        if (!rate.allowed) {
          return sendJson(
            res,
            429,
            { ok: false, error: `Quá nhiều lần thử đăng nhập. Vui lòng thử lại sau ${rate.retryAfterSec} giây.` },
            { 'Retry-After': String(rate.retryAfterSec) }
          );
        }

        const body = await readJsonBody(req, 32 * 1024);
        const username = String(body.username || '').trim().toLowerCase();
        const password = String(body.password || '');

        if (!username || !password) {
          return sendJson(res, 400, { ok: false, error: 'Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.' });
        }

        const userRow = db.prepare('SELECT * FROM users WHERE lower(username) = ?').get(username);
        if (!userRow) {
          return sendJson(res, 401, { ok: false, error: 'Tên đăng nhập hoặc mật khẩu không chính xác.' });
        }

        const nowMs = Date.now();
        if (userRow.locked_until && userRow.locked_until > nowMs) {
          const waitMin = Math.ceil((userRow.locked_until - nowMs) / 60_000);
          return sendJson(res, 423, {
            ok: false,
            error: `Tài khoản tạm khóa do nhập sai nhiều lần. Thử lại sau ${waitMin} phút.`,
          });
        }

        if (!verifyPasswordScrypt(password, userRow.password_hash)) {
          const nextAttempts = (userRow.failed_attempts || 0) + 1;
          const lockUntil = nextAttempts >= 5 ? nowMs + 15 * 60_000 : null;
          db.prepare('UPDATE users SET failed_attempts = ?, locked_until = ? WHERE id = ?').run(
            nextAttempts,
            lockUntil,
            userRow.id
          );
          return sendJson(res, 401, { ok: false, error: 'Tên đăng nhập hoặc mật khẩu không chính xác.' });
        }

        if (!userRow.active) {
          return sendJson(res, 403, { ok: false, error: 'Tài khoản này đang bị tạm khóa bởi Quản trị viên.' });
        }

        const loginTime = formatDateTime();
        db.prepare(
          'UPDATE users SET failed_attempts = 0, locked_until = NULL, is_online = 1, current_activity = ?, last_login = ? WHERE id = ?'
        ).run('Đang trực tuyến làm việc', loginTime, userRow.id);

        const rawToken = generateSessionToken();
        const sessionId = `SES-${crypto.randomUUID()}`;
        const expiresAt = nowMs + 8 * 3600 * 1000;
        db.prepare(
          'INSERT INTO sessions (id, user_id, token_hash, ip_address, user_agent, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
        ).run(sessionId, userRow.id, sha256Hex(rawToken), meta.ip, meta.userAgent, expiresAt, nowMs);

        const safeUser = sanitizeUserRow({
          ...userRow,
          is_online: 1,
          current_activity: 'Đang trực tuyến làm việc',
          last_login: loginTime,
        });

        appendAuditLog(db, {
          time: loginTime,
          userId: safeUser.id,
          userLabel: getActorLabel(safeUser),
          action: `Đăng nhập hệ thống (${ROLES[safeUser.role]?.label})`,
          resourceType: 'session',
          resourceId: sessionId,
          ipAddress: meta.ip,
          userAgent: meta.userAgent,
        });

        const isHttps = req.headers['x-forwarded-proto'] === 'https';
        return sendJson(
          res,
          200,
          { ok: true, user: safeUser },
          { 'Set-Cookie': formatSessionCookie(rawToken, { secure: isHttps }) }
        );
      }

      if (method === 'POST' && pathname === '/api/auth/logout') {
        const auth = getSessionUser(req);
        if (auth) {
          db.prepare('UPDATE sessions SET revoked_at = ? WHERE id = ?').run(Date.now(), auth.sessionId);
          db.prepare('UPDATE users SET is_online = 0, current_activity = ? WHERE id = ?').run(
            'Đã đăng xuất',
            auth.user.id
          );
          appendAuditLog(db, {
            time: formatDateTime(),
            userId: auth.user.id,
            userLabel: getActorLabel(auth.user),
            action: 'Đăng xuất khỏi hệ thống',
            resourceType: 'session',
            resourceId: auth.sessionId,
            ipAddress: meta.ip,
            userAgent: meta.userAgent,
          });
        }
        return sendJson(res, 200, { ok: true }, { 'Set-Cookie': clearSessionCookie() });
      }

      if (method === 'GET' && pathname === '/api/auth/me') {
        const auth = requireAuth(req, res);
        if (!auth) return;
        return sendJson(res, 200, { ok: true, user: auth.user });
      }

      // 3. Hydrated Workspace Snapshot
      if (method === 'GET' && pathname === '/api/state') {
        const auth = requireAuth(req, res);
        if (!auth) return;
        const snapshot = readHydratedState(db);
        // Non-admin receives masked auditLogs preview unless admin
        if (auth.user.role !== 'admin') {
          snapshot.auditLogs = [];
        }
        return sendJson(res, 200, { ok: true, user: auth.user, data: snapshot });
      }

      // 4. Dashboard live risk engine
      if (method === 'GET' && pathname === '/api/dashboard/risk-units') {
        const auth = requireAuth(req, res);
        if (!auth) return;
        const state = readHydratedState(db);
        const units = computeLiveRiskUnits({
          conclusions: state.conclusions,
          plans: state.plans,
          petitions: state.petitions,
          highThreshold: state.systemConfig?.riskHighThreshold ?? 75,
        });
        return sendJson(res, 200, { ok: true, riskUnits: units });
      }

      // 5. Plans & Overlap & Milestones
      if (method === 'GET' && pathname === '/api/plans') {
        const auth = requireAuth(req, res);
        if (!auth) return;
        const plans = db.prepare('SELECT data_json FROM plans ORDER BY rowid ASC').all().map((r) => JSON.parse(r.data_json));
        return sendJson(res, 200, { ok: true, plans });
      }

      if (method === 'POST' && pathname === '/api/plans/check-overlap') {
        const auth = requireAuth(req, res);
        if (!auth) return;
        const body = await readJsonBody(req);
        const plans = db.prepare('SELECT data_json FROM plans').all().map((r) => JSON.parse(r.data_json));
        const conflict = findPlanOverlap(
          { targetUnit: body.targetUnit, startDate: body.startDate, endDate: body.endDate },
          EXTERNAL_TEAM_SCHEDULES,
          plans
        );
        return sendJson(res, 200, { ok: true, hasOverlap: Boolean(conflict), conflict });
      }

      if (method === 'POST' && pathname === '/api/plans') {
        const auth = requireAuth(req, res);
        if (!auth) return;
        const body = await readJsonBody(req);
        if (!body.title || !body.targetUnit || !body.startDate || !body.endDate) {
          return sendJson(res, 400, { ok: false, error: 'Thiếu thông tin kế hoạch bắt buộc.' });
        }
        const existing = db.prepare('SELECT data_json FROM plans').all().map((r) => JSON.parse(r.data_json));
        const overlapWith = findPlanOverlap(body, EXTERNAL_TEAM_SCHEDULES, existing);
        const id = body.id || `KH-2026-${String(existing.length + 1).padStart(2, '0')}`;
        const newPlan = {
          ...body,
          id,
          status: overlapWith ? 'Trùng lịch (Chờ điều chỉnh)' : body.status || 'Chờ phê duyệt',
          overlapWith: overlapWith || null,
          currentStage: body.currentStage || 1,
        };
        db.prepare('INSERT OR REPLACE INTO plans (id, target_unit, start_date, end_date, status, data_json) VALUES (?, ?, ?, ?, ?, ?)').run(
          newPlan.id,
          newPlan.targetUnit,
          newPlan.startDate,
          newPlan.endDate,
          newPlan.status,
          JSON.stringify(newPlan)
        );
        appendAuditLog(db, {
          time: formatDateTime(),
          userId: auth.user.id,
          userLabel: getActorLabel(auth.user),
          action: `Tạo kế hoạch thanh tra ${newPlan.id} tại ${newPlan.targetUnit}`,
          resourceType: 'plan',
          resourceId: newPlan.id,
          ipAddress: meta.ip,
          userAgent: meta.userAgent,
          after: newPlan,
        });
        return sendJson(res, 201, { ok: true, plan: newPlan });
      }

      if (method === 'PATCH' && pathname.startsWith('/api/plans/')) {
        const auth = requireAuth(req, res);
        if (!auth) return;
        const planId = decodeURIComponent(pathname.slice('/api/plans/'.length));
        const row = db.prepare('SELECT data_json FROM plans WHERE id = ?').get(planId);
        if (!row) return sendJson(res, 404, { ok: false, error: 'Không tìm thấy kế hoạch.' });

        const current = JSON.parse(row.data_json);
        const body = await readJsonBody(req);

        // Approval / return decisions require leader
        if ((body.status === 'Đã phê duyệt' || body.status === 'Yêu cầu chỉnh sửa') && body.status !== current.status) {
          if (!requireRoles(auth, res, ['leader'])) return;
        }

        const updated = { ...current, ...body, id: planId };
        db.prepare('UPDATE plans SET target_unit = ?, start_date = ?, end_date = ?, status = ?, data_json = ? WHERE id = ?').run(
          updated.targetUnit,
          updated.startDate,
          updated.endDate,
          updated.status,
          JSON.stringify(updated),
          planId
        );
        appendAuditLog(db, {
          time: formatDateTime(),
          userId: auth.user.id,
          userLabel: getActorLabel(auth.user),
          action: `Cập nhật kế hoạch ${planId} (${updated.status})`,
          resourceType: 'plan',
          resourceId: planId,
          ipAddress: meta.ip,
          userAgent: meta.userAgent,
          before: current,
          after: updated,
        });
        return sendJson(res, 200, { ok: true, plan: updated });
      }

      // 6. Petitions (KNTC)
      if (method === 'GET' && pathname === '/api/petitions') {
        const auth = requireAuth(req, res);
        if (!auth) return;
        const petitions = db.prepare('SELECT data_json FROM petitions ORDER BY rowid DESC').all().map((r) => JSON.parse(r.data_json));
        return sendJson(res, 200, { ok: true, petitions });
      }

      if (method === 'POST' && pathname === '/api/petitions/check-duplicate') {
        const auth = requireAuth(req, res);
        if (!auth) return;
        const body = await readJsonBody(req);
        const existing = db.prepare('SELECT data_json FROM petitions').all().map((r) => JSON.parse(r.data_json));
        const dup = findDuplicatePetition(body, existing);
        return sendJson(res, 200, { ok: true, duplicateOf: dup || null });
      }

      if (method === 'POST' && pathname === '/api/petitions') {
        const auth = requireAuth(req, res);
        if (!auth) return;
        const body = await readJsonBody(req);
        if (!body.targetUnit || !body.summary) {
          return sendJson(res, 400, { ok: false, error: 'Thiếu đơn vị hoặc nội dung đơn thư.' });
        }
        const existing = db.prepare('SELECT data_json FROM petitions').all().map((r) => JSON.parse(r.data_json));
        const dup = findDuplicatePetition(body, existing);
        const id = body.id || `DT-2026-${String(existing.length + 1).padStart(2, '0')}`;
        const created = {
          ...body,
          id,
          duplicateOfId: body.duplicateOfId ?? dup?.id ?? null,
        };
        db.prepare('INSERT OR REPLACE INTO petitions (id, target_unit, status, deadline, data_json) VALUES (?, ?, ?, ?, ?)').run(
          created.id,
          created.targetUnit,
          created.status || 'Mới tiếp nhận',
          created.deadline || '',
          JSON.stringify(created)
        );
        appendAuditLog(db, {
          time: formatDateTime(),
          userId: auth.user.id,
          userLabel: getActorLabel(auth.user),
          action: `Tiếp nhận đơn thư ${created.id} (${created.targetUnit})`,
          resourceType: 'petition',
          resourceId: created.id,
          ipAddress: meta.ip,
          userAgent: meta.userAgent,
          after: created,
        });
        return sendJson(res, 201, { ok: true, petition: created });
      }

      if (method === 'PATCH' && pathname.startsWith('/api/petitions/')) {
        const auth = requireAuth(req, res);
        if (!auth) return;
        const id = decodeURIComponent(pathname.slice('/api/petitions/'.length));
        const row = db.prepare('SELECT data_json FROM petitions WHERE id = ?').get(id);
        if (!row) return sendJson(res, 404, { ok: false, error: 'Không tìm thấy đơn thư.' });
        const current = JSON.parse(row.data_json);
        const body = await readJsonBody(req);
        const updated = { ...current, ...body, id };
        db.prepare('UPDATE petitions SET target_unit = ?, status = ?, deadline = ?, data_json = ? WHERE id = ?').run(
          updated.targetUnit,
          updated.status,
          updated.deadline,
          JSON.stringify(updated),
          id
        );
        appendAuditLog(db, {
          time: formatDateTime(),
          userId: auth.user.id,
          userLabel: getActorLabel(auth.user),
          action: `Cập nhật đơn thư ${id} → ${updated.status}`,
          resourceType: 'petition',
          resourceId: id,
          ipAddress: meta.ip,
          userAgent: meta.userAgent,
          before: current,
          after: updated,
        });
        return sendJson(res, 200, { ok: true, petition: updated });
      }

      // 7. Conclusions
      if (method === 'GET' && pathname === '/api/conclusions') {
        const auth = requireAuth(req, res);
        if (!auth) return;
        const conclusions = db.prepare('SELECT data_json FROM conclusions ORDER BY rowid ASC').all().map((r) => JSON.parse(r.data_json));
        return sendJson(res, 200, { ok: true, conclusions });
      }

      if (method === 'PATCH' && pathname.startsWith('/api/conclusions/')) {
        const auth = requireAuth(req, res);
        if (!auth) return;
        const id = decodeURIComponent(pathname.slice('/api/conclusions/'.length));
        const row = db.prepare('SELECT data_json FROM conclusions WHERE id = ?').get(id);
        if (!row) return sendJson(res, 404, { ok: false, error: 'Không tìm thấy kết luận.' });
        const current = JSON.parse(row.data_json);
        const body = await readJsonBody(req);
        if (body.status === 'Đã hoàn thành' && current.status !== 'Đã hoàn thành') {
          if (!requireRoles(auth, res, ['leader'])) return;
        }
        const updated = { ...current, ...body, id };
        db.prepare('UPDATE conclusions SET target_unit = ?, status = ?, deadline = ?, data_json = ? WHERE id = ?').run(
          updated.targetUnit,
          updated.status,
          updated.deadline,
          JSON.stringify(updated),
          id
        );
        appendAuditLog(db, {
          time: formatDateTime(),
          userId: auth.user.id,
          userLabel: getActorLabel(auth.user),
          action: `Cập nhật kết luận ${id} (${updated.status}, ${updated.progress}%)`,
          resourceType: 'conclusion',
          resourceId: id,
          ipAddress: meta.ip,
          userAgent: meta.userAgent,
          before: current,
          after: updated,
        });
        return sendJson(res, 200, { ok: true, conclusion: updated });
      }

      // 8. Bulletin Tasks
      if (method === 'GET' && pathname === '/api/tasks') {
        const auth = requireAuth(req, res);
        if (!auth) return;
        const tasks = db.prepare('SELECT data_json FROM bulletin_tasks ORDER BY rowid ASC').all().map((r) => JSON.parse(r.data_json));
        return sendJson(res, 200, { ok: true, tasks });
      }

      if (method === 'POST' && pathname === '/api/tasks') {
        const auth = requireAuth(req, res);
        if (!auth) return;
        const body = await readJsonBody(req);
        if (!body.title) return sendJson(res, 400, { ok: false, error: 'Thiếu tiêu đề đầu việc.' });
        const count = db.prepare('SELECT COUNT(*) AS cnt FROM bulletin_tasks').get().cnt;
        const id = body.id || `BT-${String(count + 1).padStart(3, '0')}`;
        const task = { ...body, id };
        db.prepare('INSERT OR REPLACE INTO bulletin_tasks (id, priority, status, deadline, data_json) VALUES (?, ?, ?, ?, ?)').run(
          task.id,
          task.priority || 'Quan trọng',
          task.status || 'Chưa xử lý',
          task.deadline || '',
          JSON.stringify(task)
        );
        appendAuditLog(db, {
          time: formatDateTime(),
          userId: auth.user.id,
          userLabel: getActorLabel(auth.user),
          action: `Giao đầu việc mới ${task.id}: ${task.title}`,
          resourceType: 'task',
          resourceId: task.id,
          ipAddress: meta.ip,
          userAgent: meta.userAgent,
          after: task,
        });
        return sendJson(res, 201, { ok: true, task });
      }

      if (method === 'PATCH' && pathname.startsWith('/api/tasks/')) {
        const auth = requireAuth(req, res);
        if (!auth) return;
        const id = decodeURIComponent(pathname.slice('/api/tasks/'.length));
        const row = db.prepare('SELECT data_json FROM bulletin_tasks WHERE id = ?').get(id);
        if (!row) return sendJson(res, 404, { ok: false, error: 'Không tìm thấy đầu việc.' });
        const current = JSON.parse(row.data_json);
        const body = await readJsonBody(req);
        const updated = { ...current, ...body, id };
        db.prepare('UPDATE bulletin_tasks SET priority = ?, status = ?, deadline = ?, data_json = ? WHERE id = ?').run(
          updated.priority,
          updated.status,
          updated.deadline,
          JSON.stringify(updated),
          id
        );
        return sendJson(res, 200, { ok: true, task: updated });
      }

      if (method === 'DELETE' && pathname.startsWith('/api/tasks/')) {
        const auth = requireAuth(req, res);
        if (!auth) return;
        const id = decodeURIComponent(pathname.slice('/api/tasks/'.length));
        const row = db.prepare('SELECT data_json FROM bulletin_tasks WHERE id = ?').get(id);
        if (!row) return sendJson(res, 404, { ok: false, error: 'Không tìm thấy đầu việc.' });
        db.prepare('DELETE FROM bulletin_tasks WHERE id = ?').run(id);
        appendAuditLog(db, {
          time: formatDateTime(),
          userId: auth.user.id,
          userLabel: getActorLabel(auth.user),
          action: `Xóa đầu việc ${id}`,
          resourceType: 'task',
          resourceId: id,
          ipAddress: meta.ip,
          userAgent: meta.userAgent,
        });
        return sendJson(res, 200, { ok: true });
      }

      // 9. Secure Document Upload (magic-bytes check), Download & OCR suggestion
      if (method === 'GET' && pathname === '/api/documents') {
        const auth = requireAuth(req, res);
        if (!auth) return;
        const docs = db.prepare('SELECT data_json FROM library_docs ORDER BY rowid DESC').all().map((r) => JSON.parse(r.data_json));
        return sendJson(res, 200, { ok: true, documents: docs });
      }

      if (method === 'POST' && pathname === '/api/documents/ocr') {
        const auth = requireAuth(req, res);
        if (!auth) return;
        const body = await readJsonBody(req, MAX_UPLOAD_BYTES);
        const buf = body.contentBase64 ? Buffer.from(String(body.contentBase64), 'base64') : null;
        const suggestion = extractDocumentMetadata({
          fileName: body.fileName || '',
          buffer: buf,
          rawText: body.rawText || '',
        });
        return sendJson(res, 200, { ok: true, suggestion });
      }

      if (method === 'POST' && pathname === '/api/documents/upload') {
        const auth = requireAuth(req, res);
        if (!auth) return;
        const body = await readJsonBody(req, MAX_UPLOAD_BYTES + 1024 * 1024);
        const buf = Buffer.from(String(body.contentBase64 || ''), 'base64');
        const check = validateUploadedFile(body.fileName, buf);
        if (!check.ok) {
          return sendJson(res, 400, { ok: false, error: check.error });
        }

        const fileId = `FILE-${crypto.randomUUID()}`;
        const storedName = `${crypto.randomUUID()}-${check.safeName}`;
        const destPath = path.join(uploadDir, storedName);
        fs.writeFileSync(destPath, buf);

        const nowStr = formatDateTime();
        db.prepare(`
          INSERT INTO uploaded_files (id, doc_id, original_name, stored_name, mime_type, file_type, size_bytes, sha256_digest, uploaded_by, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          fileId,
          body.docId || null,
          check.safeName,
          storedName,
          check.mimeType,
          check.fileType,
          buf.length,
          check.sha256Digest,
          auth.user.id,
          nowStr
        );

        const ocrSuggestion = extractDocumentMetadata({ fileName: check.safeName, buffer: buf });

        let docRecord = null;
        if (body.createLibraryEntry !== false) {
          const docId = body.docId || `LIB-${String(db.prepare('SELECT COUNT(*) AS cnt FROM library_docs').get().cnt + 1).padStart(2, '0')}`;
          docRecord = {
            id: docId,
            code: String(body.code || ocrSuggestion.suggestedCode || docId).trim(),
            category: body.category || 'forms',
            title: String(body.title || ocrSuggestion.suggestedTitle || check.safeName).trim(),
            issuer: String(body.issuer || ocrSuggestion.suggestedIssuer).trim(),
            date: String(body.date || ocrSuggestion.suggestedDate || nowStr.slice(0, 10)).trim(),
            year: String(body.year || ocrSuggestion.suggestedYear).trim(),
            summary: String(body.summary || 'Tài liệu đã được kiểm tra định dạng (magic-bytes) và lưu trữ trên máy chủ.').trim(),
            keyPoints: Array.isArray(body.keyPoints) ? body.keyPoints : [],
            tags: Array.isArray(body.tags) ? body.tags : [check.fileType, 'Server Vault'],
            fileType: check.fileType,
            fileSize: `${Math.max(1, Math.round(buf.length / 1024))} KB`,
            fileName: check.safeName,
            fileUrl: `/api/documents/${fileId}/download`,
            sha256Digest: check.sha256Digest,
          };
          db.prepare('INSERT OR REPLACE INTO library_docs (id, category, year, data_json) VALUES (?, ?, ?, ?)').run(
            docRecord.id,
            docRecord.category,
            docRecord.year,
            JSON.stringify(docRecord)
          );
        }

        appendAuditLog(db, {
          time: nowStr,
          userId: auth.user.id,
          userLabel: getActorLabel(auth.user),
          action: `Tải lên tệp an toàn "${check.safeName}" (${check.fileType}, SHA-256: ${check.sha256Digest.slice(0, 12)}…)`,
          resourceType: 'document',
          resourceId: fileId,
          ipAddress: meta.ip,
          userAgent: meta.userAgent,
        });

        return sendJson(res, 201, {
          ok: true,
          file: {
            id: fileId,
            fileName: check.safeName,
            fileType: check.fileType,
            sizeBytes: buf.length,
            sha256Digest: check.sha256Digest,
            downloadUrl: `/api/documents/${fileId}/download`,
          },
          ocrSuggestion,
          document: docRecord,
        });
      }

      if (method === 'GET' && pathname.startsWith('/api/documents/') && pathname.endsWith('/download')) {
        const auth = requireAuth(req, res);
        if (!auth) return;
        const fileId = decodeURIComponent(pathname.slice('/api/documents/'.length, -'/download'.length));
        const row = db.prepare('SELECT * FROM uploaded_files WHERE id = ?').get(fileId);
        if (!row) return sendJson(res, 404, { ok: false, error: 'Không tìm thấy tệp.' });

        const fullPath = path.join(uploadDir, row.stored_name);
        if (!fs.existsSync(fullPath)) {
          return sendJson(res, 404, { ok: false, error: 'Tệp không tồn tại trên kho lưu trữ.' });
        }

        const data = fs.readFileSync(fullPath);
        res.writeHead(200, {
          ...DEFAULT_CORS_HEADERS,
          'Content-Type': row.mime_type,
          'Content-Disposition': `attachment; filename="${encodeURIComponent(row.original_name)}"`,
          'Content-Length': String(data.length),
          'Cache-Control': 'private, no-store',
        });
        return res.end(data);
      }

      // 10. Weekly Duty Roster (Leader only for mutation!)
      if (method === 'GET' && pathname === '/api/roster') {
        const auth = requireAuth(req, res);
        if (!auth) return;
        const roster = db.prepare('SELECT data_json FROM duty_roster ORDER BY sort_order ASC').all().map((r) => JSON.parse(r.data_json));
        return sendJson(res, 200, { ok: true, roster });
      }

      if (method === 'PATCH' && pathname.startsWith('/api/roster/')) {
        const auth = requireAuth(req, res);
        if (!requireRoles(auth, res, ['leader'])) return;
        const dayId = decodeURIComponent(pathname.slice('/api/roster/'.length));
        const row = db.prepare('SELECT data_json FROM duty_roster WHERE id = ?').get(dayId);
        if (!row) return sendJson(res, 404, { ok: false, error: 'Không tìm thấy ca trực.' });
        const current = JSON.parse(row.data_json);
        const body = await readJsonBody(req);
        const updated = { ...current, ...body, id: dayId };
        db.prepare('UPDATE duty_roster SET data_json = ? WHERE id = ?').run(JSON.stringify(updated), dayId);
        appendAuditLog(db, {
          time: formatDateTime(),
          userId: auth.user.id,
          userLabel: getActorLabel(auth.user),
          action: `Cập nhật lịch trực ban ${updated.dayLabel} (${updated.date})`,
          resourceType: 'duty_roster',
          resourceId: dayId,
          ipAddress: meta.ip,
          userAgent: meta.userAgent,
          before: current,
          after: updated,
        });
        return sendJson(res, 200, { ok: true, shift: updated });
      }

      // 10b. Managed Target Units (Leader only for Add / Edit!)
      if (method === 'GET' && pathname === '/api/units') {
        const auth = requireAuth(req, res);
        if (!auth) return;
        const units = db.prepare('SELECT name FROM target_units ORDER BY sort_order ASC, rowid ASC').all().map((r) => r.name);
        return sendJson(res, 200, { ok: true, units });
      }

      if (method === 'POST' && pathname === '/api/units') {
        const auth = requireAuth(req, res);
        if (!requireRoles(auth, res, ['leader'])) return;
        const body = await readJsonBody(req);
        const name = String(body.name || '').trim();
        if (!name) return sendJson(res, 400, { ok: false, error: 'Tên đơn vị không được để trống.' });
        const exists = db.prepare('SELECT name FROM target_units WHERE lower(name) = lower(?)').get(name);
        if (exists) return sendJson(res, 409, { ok: false, error: `Đơn vị "${name}" đã tồn tại.` });

        const maxSort = db.prepare('SELECT COALESCE(MAX(sort_order), -1) AS m FROM target_units').get().m;
        db.prepare('INSERT INTO target_units (name, sort_order) VALUES (?, ?)').run(name, maxSort + 1);
        appendAuditLog(db, {
          time: formatDateTime(),
          userId: auth.user.id,
          userLabel: getActorLabel(auth.user),
          action: `Thêm đơn vị theo dõi mới "${name}"`,
          resourceType: 'unit',
          resourceId: name,
          ipAddress: meta.ip,
          userAgent: meta.userAgent,
        });
        const units = db.prepare('SELECT name FROM target_units ORDER BY sort_order ASC, rowid ASC').all().map((r) => r.name);
        return sendJson(res, 201, { ok: true, units });
      }

      if (method === 'PATCH' && pathname === '/api/units') {
        const auth = requireAuth(req, res);
        if (!requireRoles(auth, res, ['leader'])) return;
        const body = await readJsonBody(req);
        const oldName = String(body.oldName || '').trim();
        const newName = String(body.newName || '').trim();
        if (!oldName || !newName) {
          return sendJson(res, 400, { ok: false, error: 'Thiếu tên đơn vị cũ hoặc tên mới.' });
        }
        const current = db.prepare('SELECT name, sort_order FROM target_units WHERE name = ?').get(oldName);
        if (!current) return sendJson(res, 404, { ok: false, error: 'Không tìm thấy đơn vị.' });
        if (oldName.toLowerCase() !== newName.toLowerCase()) {
          const conflict = db.prepare('SELECT name FROM target_units WHERE lower(name) = lower(?)').get(newName);
          if (conflict) return sendJson(res, 409, { ok: false, error: `Đơn vị "${newName}" đã tồn tại.` });
        }

        db.prepare('UPDATE target_units SET name = ? WHERE name = ?').run(newName, oldName);
        // Cascade rename to stored plans, petitions, conclusions
        for (const table of ['plans', 'petitions', 'conclusions']) {
          const rows = db.prepare(`SELECT id, data_json FROM ${table} WHERE target_unit = ?`).all(oldName);
          const upd = db.prepare(`UPDATE ${table} SET target_unit = ?, data_json = ? WHERE id = ?`);
          for (const r of rows) {
            const parsed = JSON.parse(r.data_json);
            parsed.targetUnit = newName;
            upd.run(newName, JSON.stringify(parsed), r.id);
          }
        }
        appendAuditLog(db, {
          time: formatDateTime(),
          userId: auth.user.id,
          userLabel: getActorLabel(auth.user),
          action: `Đổi tên đơn vị "${oldName}" thành "${newName}"`,
          resourceType: 'unit',
          resourceId: newName,
          ipAddress: meta.ip,
          userAgent: meta.userAgent,
          before: { name: oldName },
          after: { name: newName },
        });
        const units = db.prepare('SELECT name FROM target_units ORDER BY sort_order ASC, rowid ASC').all().map((r) => r.name);
        return sendJson(res, 200, { ok: true, units });
      }

      // 11. Weekly Report Digital Seal (Leader only)
      if (method === 'POST' && pathname === '/api/reports/sign') {
        const auth = requireAuth(req, res);
        if (!requireRoles(auth, res, ['leader'])) return;
        const body = await readJsonBody(req);
        const period = String(body.period || 'Tuần 49 / 2026');
        const payloadString = JSON.stringify({ period, reports: body.summary || {}, signer: auth.user.id });
        const signatureDigest = sha256Hex(payloadString);
        const signedAt = formatDateTime();

        appendAuditLog(db, {
          time: signedAt,
          userId: auth.user.id,
          userLabel: getActorLabel(auth.user),
          action: `Ký phát hành điện tử "${period}" (SHA-256: ${signatureDigest.slice(0, 16)}…)`,
          resourceType: 'report_signature',
          resourceId: period,
          ipAddress: meta.ip,
          userAgent: meta.userAgent,
          after: { period, signatureDigest, signedAt },
        });
        return sendJson(res, 200, {
          ok: true,
          signature: {
            period,
            signedBy: auth.user.fullName,
            signedAt,
            digest: signatureDigest,
          },
        });
      }

      // 12. Admin Endpoints (strictly Admin role!)
      if (method === 'GET' && pathname === '/api/admin/users') {
        const auth = requireAuth(req, res);
        if (!requireRoles(auth, res, ['admin'])) return;
        const users = db.prepare('SELECT * FROM users ORDER BY rowid ASC').all().map(sanitizeUserRow);
        return sendJson(res, 200, { ok: true, users });
      }

      if (method === 'POST' && pathname === '/api/admin/users') {
        const auth = requireAuth(req, res);
        if (!requireRoles(auth, res, ['admin'])) return;
        const body = await readJsonBody(req);
        const username = String(body.username || '').trim().toLowerCase();
        const password = String(body.password || '');
        const fullName = String(body.fullName || '').trim();
        const role = String(body.role || 'inspector');
        if (!username || !fullName || password.length < 3 || !ROLES[role]) {
          return sendJson(res, 400, { ok: false, error: 'Thông tin tài khoản mới không hợp lệ.' });
        }
        if (db.prepare('SELECT id FROM users WHERE lower(username) = ?').get(username)) {
          return sendJson(res, 409, { ok: false, error: `Tên đăng nhập "${username}" đã tồn tại.` });
        }
        const count = db.prepare('SELECT COUNT(*) AS cnt FROM users').get().cnt;
        const id = `USR-${String(count + 1).padStart(2, '0')}`;
        const hash = hashPasswordScrypt(password);
        const title = String(body.title || ROLES[role].label);
        const unit = String(body.unit || 'Phòng 1 (Tổng hợp) / Thanh tra Bộ');
        db.prepare(`
          INSERT INTO users (id, username, password_hash, full_name, title, unit, role, active, is_online, current_activity, last_login)
          VALUES (?, ?, ?, ?, ?, ?, ?, 1, 0, 'Chưa đăng nhập', 'Chưa từng')
        `).run(id, username, hash, fullName, title, unit, role);

        const created = sanitizeUserRow(db.prepare('SELECT * FROM users WHERE id = ?').get(id));
        appendAuditLog(db, {
          time: formatDateTime(),
          userId: auth.user.id,
          userLabel: getActorLabel(auth.user),
          action: `Tạo tài khoản "${username}" (${ROLES[role].label})`,
          resourceType: 'user',
          resourceId: id,
          ipAddress: meta.ip,
          userAgent: meta.userAgent,
          after: created,
        });
        return sendJson(res, 201, { ok: true, user: created });
      }

      if (method === 'PATCH' && pathname.startsWith('/api/admin/users/')) {
        const auth = requireAuth(req, res);
        if (!requireRoles(auth, res, ['admin'])) return;
        const userId = decodeURIComponent(pathname.slice('/api/admin/users/'.length));
        const row = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
        if (!row) return sendJson(res, 404, { ok: false, error: 'Không tìm thấy tài khoản.' });
        const body = await readJsonBody(req);
        const nextActive = typeof body.active === 'boolean' ? (body.active ? 1 : 0) : row.active;
        const nextRole = body.role && ROLES[body.role] ? body.role : row.role;
        db.prepare('UPDATE users SET active = ?, role = ? WHERE id = ?').run(nextActive, nextRole, userId);
        const updated = sanitizeUserRow(db.prepare('SELECT * FROM users WHERE id = ?').get(userId));
        appendAuditLog(db, {
          time: formatDateTime(),
          userId: auth.user.id,
          userLabel: getActorLabel(auth.user),
          action: `Cập nhật tài khoản "${updated.username}" (trạng thái: ${updated.active ? 'Hoạt động' : 'Khóa'})`,
          resourceType: 'user',
          resourceId: userId,
          ipAddress: meta.ip,
          userAgent: meta.userAgent,
        });
        return sendJson(res, 200, { ok: true, user: updated });
      }

      if (method === 'PATCH' && pathname === '/api/admin/config') {
        const auth = requireAuth(req, res);
        if (!requireRoles(auth, res, ['admin'])) return;
        const body = await readJsonBody(req);
        const row = db.prepare("SELECT value_json FROM system_config WHERE key = 'main'").get();
        const prev = row ? JSON.parse(row.value_json) : {};
        const next = { ...prev, ...body };
        db.prepare("INSERT OR REPLACE INTO system_config (key, value_json) VALUES ('main', ?)").run(
          JSON.stringify(next)
        );
        appendAuditLog(db, {
          time: formatDateTime(),
          userId: auth.user.id,
          userLabel: getActorLabel(auth.user),
          action: `Cập nhật cấu hình hệ thống (ngưỡng rủi ro ${next.riskHighThreshold} điểm)`,
          resourceType: 'config',
          resourceId: 'main',
          ipAddress: meta.ip,
          userAgent: meta.userAgent,
          before: prev,
          after: next,
        });
        return sendJson(res, 200, { ok: true, systemConfig: next });
      }

      if (method === 'GET' && pathname === '/api/admin/audit-logs') {
        const auth = requireAuth(req, res);
        if (!requireRoles(auth, res, ['admin'])) return;
        const limit = Math.min(500, Math.max(1, Number(url.searchParams.get('limit') || 200)));
        const logs = db
          .prepare('SELECT id, time, user_label AS user, action, resource_type AS resourceType, resource_id AS resourceId, ip_address AS ip FROM audit_logs ORDER BY id DESC LIMIT ?')
          .all(limit);
        return sendJson(res, 200, { ok: true, auditLogs: logs });
      }

      if (method === 'POST' && pathname === '/api/admin/run-reminders') {
        const auth = requireAuth(req, res);
        if (!requireRoles(auth, res, ['admin', 'leader'])) return;
        const result = runDailyReminders(db, {
          actorLabel: getActorLabel(auth.user),
        });
        return sendJson(res, 200, { ok: true, result });
      }

      // 13. Static SPA serving in production container
      if (serveStatic && method === 'GET' && !pathname.startsWith('/api')) {
        const safeRel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
        const candidate = path.resolve(distDir, safeRel);
        if (candidate.startsWith(distDir) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
          const ext = path.extname(candidate).toLowerCase();
          res.writeHead(200, {
            ...DEFAULT_CORS_HEADERS,
            'Content-Type': STATIC_MIME[ext] || 'application/octet-stream',
          });
          return res.end(fs.readFileSync(candidate));
        }
        const indexHtml = path.join(distDir, 'index.html');
        if (fs.existsSync(indexHtml)) {
          res.writeHead(200, { ...DEFAULT_CORS_HEADERS, 'Content-Type': 'text/html; charset=utf-8' });
          return res.end(fs.readFileSync(indexHtml));
        }
      }

      return sendJson(res, 404, { ok: false, error: 'Endpoint không tồn tại.' });
    } catch (err) {
      const code = err?.statusCode || 500;
      const msg =
        code === 400
          ? 'Dữ liệu JSON không hợp lệ.'
          : code === 413
          ? 'Kích thước dữ liệu gửi lên vượt quá giới hạn cho phép.'
          : 'Lỗi xử lý máy chủ.';
      return sendJson(res, code, { ok: false, error: msg });
    }
  });
}
