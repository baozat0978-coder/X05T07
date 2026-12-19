import { parseViDate, formatDateTime, formatViDate } from '../src/utils/date.js';
import { appendAuditLog } from './db/sqlite.js';

const DAY_MS = 86_400_000;

function toStartOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/**
 * Automated daily reminder job (designed for 07:30 Asia/Ho_Chi_Minh cron execution).
 * Scans conclusions, urgent tasks, and petitions due in <=3 days, 1 day, or overdue,
 * deduplicating dispatches per (dispatch_date, entity_type, entity_id).
 */
export function runDailyReminders(db, { now = new Date(), actorLabel = 'Worker Nhắc việc tự động (07:30)' } = {}) {
  const today = toStartOfDay(now);
  const dispatchDate = formatViDate(now);
  const timeStamp = formatDateTime(now);

  const conclusions = db
    .prepare('SELECT data_json FROM conclusions')
    .all()
    .map((r) => JSON.parse(r.data_json));
  const tasks = db
    .prepare('SELECT data_json FROM bulletin_tasks')
    .all()
    .map((r) => JSON.parse(r.data_json));
  const petitions = db
    .prepare('SELECT data_json FROM petitions')
    .all()
    .map((r) => JSON.parse(r.data_json));

  const checkInsert = db.prepare(`
    INSERT OR IGNORE INTO notification_dispatches (dispatch_date, entity_type, entity_id, detail, created_at)
    VALUES (?, ?, ?, ?, ?)
  `);

  const dispatched = [];
  let skippedDuplicates = 0;

  const evaluateItem = (entityType, id, label, deadlineStr, isDone) => {
    if (isDone) return;
    const due = parseViDate(deadlineStr);
    if (!due) return;
    const diffDays = Math.round((toStartOfDay(due).getTime() - today.getTime()) / DAY_MS);
    if (diffDays > 3) return;

    const urgency =
      diffDays < 0
        ? `Quá hạn ${Math.abs(diffDays)} ngày`
        : diffDays === 0
        ? 'Đến hạn hôm nay'
        : diffDays === 1
        ? 'Còn 1 ngày'
        : `Sắp đến hạn (${diffDays} ngày)`;
    const detail = `[${urgency}] ${label} (Hạn ${deadlineStr})`;

    const info = checkInsert.run(dispatchDate, entityType, id, detail, timeStamp);
    if (info.changes > 0) {
      dispatched.push({ entityType, id, urgency, detail });
    } else {
      skippedDuplicates += 1;
    }
  };

  for (const c of conclusions) {
    evaluateItem('conclusion', c.id, `${c.id} (${c.targetUnit})`, c.deadline, c.status === 'Đã hoàn thành');
  }
  for (const t of tasks) {
    evaluateItem('task', t.id, `${t.id}: ${t.title}`, t.deadline, t.status === 'Hoàn thành');
  }
  for (const p of petitions) {
    evaluateItem(
      'petition',
      p.id,
      `${p.id} (${p.targetUnit})`,
      p.deadline,
      p.status === 'Đã giải quyết' || p.status === 'Trùng lặp'
    );
  }

  if (dispatched.length > 0) {
    appendAuditLog(db, {
      time: timeStamp,
      userLabel: actorLabel,
      action: `Gửi ${dispatched.length} thông báo nhắc hạn tự động (${dispatchDate})`,
      resourceType: 'worker',
      resourceId: dispatchDate,
      after: dispatched,
    });
  }

  return {
    dispatchDate,
    dispatchedCount: dispatched.length,
    skippedDuplicates,
    dispatched,
  };
}

/**
 * Schedules a recurring check triggering once per day after 07:30 local time.
 */
export function startReminderScheduler(db, { logger = console } = {}) {
  const checkAndRun = () => {
    const now = new Date();
    const minutes = now.getHours() * 60 + now.getMinutes();
    if (minutes >= 7 * 60 + 30) {
      const res = runDailyReminders(db, { now });
      if (res.dispatchedCount > 0) {
        logger.log(`[Worker 07:30] Sent ${res.dispatchedCount} reminders for ${res.dispatchDate}.`);
      }
    }
  };

  const timer = setInterval(checkAndRun, 15 * 60 * 1000);
  timer.unref?.();
  return () => clearInterval(timer);
}
