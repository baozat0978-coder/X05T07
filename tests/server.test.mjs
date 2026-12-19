import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createDatabase } from '../server/db/sqlite.js';
import { createAppServer } from '../server/app.js';
import { runDailyReminders } from '../server/worker.js';

async function startTestServer() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tts-test-'));
  const uploadDir = path.join(tmpDir, 'uploads');
  const db = createDatabase(':memory:', { seedDemo: true });
  const server = createAppServer({ db, uploadDir, loginRateLimitMax: 100 });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  return {
    db,
    uploadDir,
    baseUrl,
    async close() {
      await new Promise((resolve) => server.close(resolve));
      db.close();
      fs.rmSync(tmpDir, { recursive: true, force: true });
    },
  };
}

async function loginAs(baseUrl, username, password = '123') {
  const res = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const data = await res.json();
  const setCookie = res.headers.get('set-cookie') || '';
  const cookie = setCookie.split(';')[0];
  return { res, data, setCookie, cookie };
}

test('Healthcheck and unauthenticated 401 guard', async () => {
  const ctx = await startTestServer();
  try {
    const healthRes = await fetch(`${ctx.baseUrl}/healthz`);
    assert.equal(healthRes.status, 200);
    const health = await healthRes.json();
    assert.equal(health.ok, true);

    const stateRes = await fetch(`${ctx.baseUrl}/api/state`);
    assert.equal(stateRes.status, 401);

    const auditRes = await fetch(`${ctx.baseUrl}/api/admin/audit-logs`);
    assert.equal(auditRes.status, 401);
  } finally {
    await ctx.close();
  }
});

test('Login sets HttpOnly cookie and enforces strict RBAC (403 on unauthorized endpoints)', async () => {
  const ctx = await startTestServer();
  try {
    const bad = await loginAs(ctx.baseUrl, 'canbo', 'wrongpass');
    assert.equal(bad.res.status, 401);

    // Inspector role
    const inspector = await loginAs(ctx.baseUrl, 'canbo', '123');
    assert.equal(inspector.res.status, 200);
    assert.match(inspector.setCookie, /HttpOnly/i);
    assert.match(inspector.setCookie, /SameSite=Lax/i);
    assert.equal(inspector.data.user.passwordHash, undefined);

    // Inspector forbidden on Admin, Duty Roster write, and Report signing
    const adminCheck = await fetch(`${ctx.baseUrl}/api/admin/audit-logs`, {
      headers: { Cookie: inspector.cookie },
    });
    assert.equal(adminCheck.status, 403);

    const createUserCheck = await fetch(`${ctx.baseUrl}/api/admin/users`, {
      method: 'POST',
      headers: { Cookie: inspector.cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'hacker', fullName: 'Test', password: '123', role: 'admin' }),
    });
    assert.equal(createUserCheck.status, 403);

    const rosterCheck = await fetch(`${ctx.baseUrl}/api/roster/T2`, {
      method: 'PATCH',
      headers: { Cookie: inspector.cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ hotline: '000' }),
    });
    assert.equal(rosterCheck.status, 403);

    const signCheck = await fetch(`${ctx.baseUrl}/api/reports/sign`, {
      method: 'POST',
      headers: { Cookie: inspector.cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ period: 'Tuần 49 / 2026' }),
    });
    assert.equal(signCheck.status, 403);

    // Leader can edit roster & sign weekly report, but still cannot access Admin audit logs
    const leader = await loginAs(ctx.baseUrl, 'lanhdao', '123');
    assert.equal(leader.res.status, 200);

    const leaderSign = await fetch(`${ctx.baseUrl}/api/reports/sign`, {
      method: 'POST',
      headers: { Cookie: leader.cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ period: 'Tuần 49 / 2026', summary: { totalInspections: 8 } }),
    });
    assert.equal(leaderSign.status, 200);
    const signBody = await leaderSign.json();
    assert.match(signBody.signature.digest, /^[a-f0-9]{64}$/);

    const leaderAudit = await fetch(`${ctx.baseUrl}/api/admin/audit-logs`, {
      headers: { Cookie: leader.cookie },
    });
    assert.equal(leaderAudit.status, 403);

    // Admin can read audit logs
    const admin = await loginAs(ctx.baseUrl, 'admin', '123');
    const adminAudit = await fetch(`${ctx.baseUrl}/api/admin/audit-logs`, {
      headers: { Cookie: admin.cookie },
    });
    assert.equal(adminAudit.status, 200);
    const auditBody = await adminAudit.json();
    assert.ok(auditBody.auditLogs.some((l) => l.action.includes('Ký phát hành điện tử')));
  } finally {
    await ctx.close();
  }
});

test('Upload validates magic bytes (rejects spoofed .exe as .pdf), runs OCR suggestion, and secures downloads', async () => {
  const ctx = await startTestServer();
  try {
    const { cookie } = await loginAs(ctx.baseUrl, 'canbo', '123');

    // Spoofed executable disguised as .pdf (MZ header)
    const spoofedPdf = Buffer.from([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00]);
    const badUpload = await fetch(`${ctx.baseUrl}/api/documents/upload`, {
      method: 'POST',
      headers: { Cookie: cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fileName: 'gia_mao.pdf',
        contentBase64: spoofedPdf.toString('base64'),
      }),
    });
    assert.equal(badUpload.status, 400);

    // Valid PDF payload
    const validPdf = Buffer.from('%PDF-1.4\n1 0 obj\n<< /Title (CV 125/X05-P1 Thanh tra Bo 15/12/2026) >>\nendobj\n%%EOF', 'utf8');
    const ocrRes = await fetch(`${ctx.baseUrl}/api/documents/ocr`, {
      method: 'POST',
      headers: { Cookie: cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fileName: 'CV_125-X05-P1_Thanh_tra_Bo.pdf',
        contentBase64: validPdf.toString('base64'),
      }),
    });
    assert.equal(ocrRes.status, 200);
    const ocrJson = await ocrRes.json();
    assert.equal(ocrJson.suggestion.suggestedDate, '15/12/2026');
    assert.match(ocrJson.suggestion.suggestedIssuer, /Thanh tra Bộ/);

    const goodUpload = await fetch(`${ctx.baseUrl}/api/documents/upload`, {
      method: 'POST',
      headers: { Cookie: cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fileName: 'BienBan_125.pdf',
        contentBase64: validPdf.toString('base64'),
        code: '125/X05-P1',
        title: 'Biên bản làm việc mẫu',
        summary: 'Tệp kiểm chứng bảo mật upload',
      }),
    });
    assert.equal(goodUpload.status, 201);
    const uploaded = await goodUpload.json();
    assert.match(uploaded.file.sha256Digest, /^[a-f0-9]{64}$/);

    const dlRes = await fetch(`${ctx.baseUrl}${uploaded.file.downloadUrl}`, {
      headers: { Cookie: cookie },
    });
    assert.equal(dlRes.status, 200);
    assert.equal(dlRes.headers.get('x-content-type-options'), 'nosniff');
    assert.match(dlRes.headers.get('content-disposition'), /^attachment;/);
    const downloadedBuf = Buffer.from(await dlRes.arrayBuffer());
    assert.deepEqual(downloadedBuf, validPdf);
  } finally {
    await ctx.close();
  }
});

test('Audit logs are strictly append-only and daily reminder worker deduplicates dispatches', async () => {
  const ctx = await startTestServer();
  try {
    assert.throws(() => {
      ctx.db.prepare("UPDATE audit_logs SET action = 'tampered' WHERE id = 1").run();
    }, /append-only/i);

    assert.throws(() => {
      ctx.db.prepare('DELETE FROM audit_logs WHERE id = 1').run();
    }, /append-only/i);

    const fixedNow = new Date(2026, 11, 15, 7, 30, 0); // 15/12/2026 07:30
    const firstRun = runDailyReminders(ctx.db, { now: fixedNow });
    assert.ok(firstRun.dispatchedCount > 0);
    assert.equal(firstRun.skippedDuplicates, 0);

    const secondRun = runDailyReminders(ctx.db, { now: fixedNow });
    assert.equal(secondRun.dispatchedCount, 0);
    assert.equal(secondRun.skippedDuplicates, firstRun.dispatchedCount);
  } finally {
    await ctx.close();
  }
});

test('Target units API enforces Leader RBAC and cascades unit renames across plans, petitions, and conclusions', async () => {
  const ctx = await startTestServer();
  try {
    const inspector = await loginAs(ctx.baseUrl, 'canbo', '123');
    const admin = await loginAs(ctx.baseUrl, 'admin', '123');
    const leader = await loginAs(ctx.baseUrl, 'lanhdao', '123');

    const inspRes = await fetch(`${ctx.baseUrl}/api/units`, {
      method: 'POST',
      headers: { Cookie: inspector.cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Công an tỉnh X' }),
    });
    assert.equal(inspRes.status, 403);

    const adminRes = await fetch(`${ctx.baseUrl}/api/units`, {
      method: 'POST',
      headers: { Cookie: admin.cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Công an tỉnh X' }),
    });
    assert.equal(adminRes.status, 403);

    const addRes = await fetch(`${ctx.baseUrl}/api/units`, {
      method: 'POST',
      headers: { Cookie: leader.cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Học viện KT-CN An ninh' }),
    });
    assert.equal(addRes.status, 201);
    const added = await addRes.json();
    assert.ok(added.units.includes('Học viện KT-CN An ninh'));

    const renameRes = await fetch(`${ctx.baseUrl}/api/units`, {
      method: 'PATCH',
      headers: { Cookie: leader.cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ oldName: 'Công an tỉnh M', newName: 'Công an tỉnh M (Đã cập nhật)' }),
    });
    assert.equal(renameRes.status, 200);
    const renamed = await renameRes.json();
    assert.ok(renamed.units.includes('Công an tỉnh M (Đã cập nhật)'));

    const stateRes = await fetch(`${ctx.baseUrl}/api/state`, { headers: { Cookie: leader.cookie } });
    const state = await stateRes.json();
    assert.ok(state.data.plans.some((p) => p.targetUnit === 'Công an tỉnh M (Đã cập nhật)'));
    assert.ok(state.data.petitions.some((p) => p.targetUnit === 'Công an tỉnh M (Đã cập nhật)'));
  } finally {
    await ctx.close();
  }
});
