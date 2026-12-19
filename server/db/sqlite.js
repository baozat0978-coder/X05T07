import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { initialUsers, initialAuditLogs } from '../../src/data/authData.js';
import {
  initialPlans,
  initialConclusions,
  initialBulletinTasks,
  initialLibraryDocs,
  dutyRosterWeek,
  DEFAULT_TARGET_UNITS,
} from '../../src/data/mockData.js';
import { initialPetitions } from '../../src/data/petitionsData.js';
import { hashPasswordScrypt } from '../security.js';

const DEFAULT_CONFIG = {
  riskHighThreshold: 75,
  requireLeaderApproval: true,
  requireHumanVerification: true,
};

export function createDatabase(dbPath = ':memory:', { seedDemo = true } = {}) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      title TEXT NOT NULL,
      unit TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('inspector', 'leader', 'admin')),
      active INTEGER NOT NULL DEFAULT 1,
      is_online INTEGER NOT NULL DEFAULT 0,
      current_activity TEXT NOT NULL DEFAULT '',
      failed_attempts INTEGER NOT NULL DEFAULT 0,
      locked_until INTEGER,
      last_login TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL UNIQUE,
      ip_address TEXT,
      user_agent TEXT,
      expires_at INTEGER NOT NULL,
      revoked_at INTEGER,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS plans (
      id TEXT PRIMARY KEY,
      target_unit TEXT NOT NULL,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      status TEXT NOT NULL,
      data_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS petitions (
      id TEXT PRIMARY KEY,
      target_unit TEXT NOT NULL,
      status TEXT NOT NULL,
      deadline TEXT NOT NULL,
      data_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS conclusions (
      id TEXT PRIMARY KEY,
      target_unit TEXT NOT NULL,
      status TEXT NOT NULL,
      deadline TEXT NOT NULL,
      data_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS bulletin_tasks (
      id TEXT PRIMARY KEY,
      priority TEXT NOT NULL,
      status TEXT NOT NULL,
      deadline TEXT NOT NULL,
      data_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS library_docs (
      id TEXT PRIMARY KEY,
      category TEXT NOT NULL,
      year TEXT NOT NULL,
      data_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS uploaded_files (
      id TEXT PRIMARY KEY,
      doc_id TEXT,
      original_name TEXT NOT NULL,
      stored_name TEXT NOT NULL UNIQUE,
      mime_type TEXT NOT NULL,
      file_type TEXT NOT NULL,
      size_bytes INTEGER NOT NULL,
      sha256_digest TEXT NOT NULL,
      uploaded_by TEXT REFERENCES users(id),
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS duty_roster (
      id TEXT PRIMARY KEY,
      duty_date TEXT NOT NULL UNIQUE,
      sort_order INTEGER NOT NULL DEFAULT 0,
      data_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS system_config (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS target_units (
      name TEXT PRIMARY KEY,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      time TEXT NOT NULL,
      user_id TEXT,
      user_label TEXT NOT NULL,
      action TEXT NOT NULL,
      resource_type TEXT,
      resource_id TEXT,
      ip_address TEXT,
      user_agent TEXT,
      before_json TEXT,
      after_json TEXT,
      created_at INTEGER NOT NULL
    );

    CREATE TRIGGER IF NOT EXISTS trg_audit_no_update
    BEFORE UPDATE ON audit_logs
    BEGIN
      SELECT RAISE(ABORT, 'audit_logs is strictly append-only (UPDATE forbidden)');
    END;

    CREATE TRIGGER IF NOT EXISTS trg_audit_no_delete
    BEFORE DELETE ON audit_logs
    BEGIN
      SELECT RAISE(ABORT, 'audit_logs is strictly append-only (DELETE forbidden)');
    END;

    CREATE TABLE IF NOT EXISTS notification_dispatches (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      dispatch_date TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      detail TEXT NOT NULL,
      created_at TEXT NOT NULL,
      UNIQUE (dispatch_date, entity_type, entity_id)
    );
  `);

  if (seedDemo) {
    seedInitialData(db);
  }

  return db;
}

function seedInitialData(db) {
  const userCount = db.prepare('SELECT COUNT(*) AS cnt FROM users').get().cnt;
  if (userCount === 0) {
    const insertUser = db.prepare(`
      INSERT INTO users (id, username, password_hash, full_name, title, unit, role, active, is_online, current_activity, last_login)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    // In production DB seed, all initial demo accounts receive individual scrypt hashes of "123".
    for (const u of initialUsers) {
      insertUser.run(
        u.id,
        u.username,
        hashPasswordScrypt('123'),
        u.fullName,
        u.title,
        u.unit,
        u.role,
        u.active ? 1 : 0,
        u.isOnline ? 1 : 0,
        u.currentActivity || '',
        u.lastLogin || ''
      );
    }
  }

  if (db.prepare('SELECT COUNT(*) AS cnt FROM plans').get().cnt === 0) {
    const stmt = db.prepare('INSERT INTO plans (id, target_unit, start_date, end_date, status, data_json) VALUES (?, ?, ?, ?, ?, ?)');
    for (const p of initialPlans) {
      stmt.run(p.id, p.targetUnit, p.startDate, p.endDate, p.status, JSON.stringify(p));
    }
  }

  if (db.prepare('SELECT COUNT(*) AS cnt FROM petitions').get().cnt === 0) {
    const stmt = db.prepare('INSERT INTO petitions (id, target_unit, status, deadline, data_json) VALUES (?, ?, ?, ?, ?)');
    for (const pt of initialPetitions) {
      stmt.run(pt.id, pt.targetUnit, pt.status, pt.deadline, JSON.stringify(pt));
    }
  }

  if (db.prepare('SELECT COUNT(*) AS cnt FROM conclusions').get().cnt === 0) {
    const stmt = db.prepare('INSERT INTO conclusions (id, target_unit, status, deadline, data_json) VALUES (?, ?, ?, ?, ?)');
    for (const c of initialConclusions) {
      stmt.run(c.id, c.targetUnit, c.status, c.deadline, JSON.stringify(c));
    }
  }

  if (db.prepare('SELECT COUNT(*) AS cnt FROM bulletin_tasks').get().cnt === 0) {
    const stmt = db.prepare('INSERT INTO bulletin_tasks (id, priority, status, deadline, data_json) VALUES (?, ?, ?, ?, ?)');
    for (const t of initialBulletinTasks) {
      stmt.run(t.id, t.priority, t.status, t.deadline, JSON.stringify(t));
    }
  }

  if (db.prepare('SELECT COUNT(*) AS cnt FROM library_docs').get().cnt === 0) {
    const stmt = db.prepare('INSERT INTO library_docs (id, category, year, data_json) VALUES (?, ?, ?, ?)');
    for (const d of initialLibraryDocs) {
      stmt.run(d.id, d.category, d.year, JSON.stringify(d));
    }
  }

  if (db.prepare('SELECT COUNT(*) AS cnt FROM duty_roster').get().cnt === 0) {
    const stmt = db.prepare('INSERT INTO duty_roster (id, duty_date, sort_order, data_json) VALUES (?, ?, ?, ?)');
    dutyRosterWeek.forEach((r, idx) => {
      stmt.run(r.id, r.date, idx, JSON.stringify(r));
    });
  }

  if (db.prepare('SELECT COUNT(*) AS cnt FROM system_config').get().cnt === 0) {
    db.prepare('INSERT INTO system_config (key, value_json) VALUES (?, ?)').run(
      'main',
      JSON.stringify(DEFAULT_CONFIG)
    );
  }

  if (db.prepare('SELECT COUNT(*) AS cnt FROM target_units').get().cnt === 0) {
    const unitStmt = db.prepare('INSERT INTO target_units (name, sort_order) VALUES (?, ?)');
    DEFAULT_TARGET_UNITS.forEach((u, idx) => unitStmt.run(u, idx));
  }

  if (db.prepare('SELECT COUNT(*) AS cnt FROM audit_logs').get().cnt === 0) {
    const stmt = db.prepare(`
      INSERT INTO audit_logs (time, user_label, action, resource_type, created_at)
      VALUES (?, ?, ?, 'system', ?)
    `);
    const now = Date.now();
    // Insert oldest-first so DESC id order mirrors UI newest-first
    [...initialAuditLogs].reverse().forEach((log, idx) => {
      stmt.run(log.time, log.user, log.action, now + idx);
    });
  }
}

export function sanitizeUserRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    username: row.username,
    fullName: row.full_name,
    title: row.title,
    unit: row.unit,
    role: row.role,
    active: Boolean(row.active),
    isOnline: Boolean(row.is_online),
    currentActivity: row.current_activity || '',
    lastLogin: row.last_login || '',
  };
}

export function appendAuditLog(db, { time, userId = null, userLabel, action, resourceType = null, resourceId = null, ipAddress = null, userAgent = null, before = null, after = null }) {
  db.prepare(`
    INSERT INTO audit_logs (time, user_id, user_label, action, resource_type, resource_id, ip_address, user_agent, before_json, after_json, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    time,
    userId,
    userLabel,
    action,
    resourceType,
    resourceId,
    ipAddress,
    userAgent,
    before ? JSON.stringify(before) : null,
    after ? JSON.stringify(after) : null,
    Date.now()
  );
}

export function readHydratedState(db) {
  const users = db.prepare('SELECT * FROM users ORDER BY rowid ASC').all().map(sanitizeUserRow);
  const plans = db.prepare('SELECT data_json FROM plans ORDER BY rowid ASC').all().map((r) => JSON.parse(r.data_json));
  const petitions = db.prepare('SELECT data_json FROM petitions ORDER BY rowid DESC').all().map((r) => JSON.parse(r.data_json));
  const conclusions = db.prepare('SELECT data_json FROM conclusions ORDER BY rowid ASC').all().map((r) => JSON.parse(r.data_json));
  const bulletinTasks = db.prepare('SELECT data_json FROM bulletin_tasks ORDER BY rowid ASC').all().map((r) => JSON.parse(r.data_json));
  const libraryDocs = db.prepare('SELECT data_json FROM library_docs ORDER BY rowid DESC').all().map((r) => JSON.parse(r.data_json));
  const dutyRoster = db.prepare('SELECT data_json FROM duty_roster ORDER BY sort_order ASC').all().map((r) => JSON.parse(r.data_json));
  const configRow = db.prepare("SELECT value_json FROM system_config WHERE key = 'main'").get();
  const systemConfig = configRow ? JSON.parse(configRow.value_json) : DEFAULT_CONFIG;
  const targetUnits = db.prepare('SELECT name FROM target_units ORDER BY sort_order ASC, rowid ASC').all().map((r) => r.name);
  const auditLogs = db
    .prepare('SELECT id, time, user_label AS user, action, resource_type AS resourceType, resource_id AS resourceId FROM audit_logs ORDER BY id DESC LIMIT 200')
    .all();

  const lastDispatch = db
    .prepare('SELECT created_at FROM notification_dispatches ORDER BY id DESC LIMIT 1')
    .get();

  return {
    users,
    plans,
    petitions,
    conclusions,
    bulletinTasks,
    libraryDocs,
    dutyRoster,
    targetUnits,
    systemConfig,
    auditLogs,
    backendMeta: {
      engine: 'Node HTTP + SQLite (WAL, Append-only Audit)',
      uploadedFilesCount: db.prepare('SELECT COUNT(*) AS cnt FROM uploaded_files').get().cnt,
      auditCount: db.prepare('SELECT COUNT(*) AS cnt FROM audit_logs').get().cnt,
      dispatchesTodayCount: db.prepare('SELECT COUNT(*) AS cnt FROM notification_dispatches').get().cnt,
      lastReminderRun: lastDispatch?.created_at || null,
    },
  };
}
