import { getDeadlineMeta } from './date.js';

/**
 * Generates prioritized, actionable operational notifications from live app state.
 */
export function buildNotifications({
  conclusions = [],
  plans = [],
  bulletinTasks = [],
  petitions = [],
  referenceDate = new Date(),
}) {
  const items = [];

  conclusions.forEach((c) => {
    if (c.status === 'Quá hạn') {
      items.push({
        id: `noti-cl-od-${c.id}`,
        severity: 'danger',
        category: 'Kết luận quá hạn',
        title: `${c.id}: ${c.targetUnit} trễ ${Math.abs(c.daysLeft || 0)} ngày`,
        detail: c.recommendation,
        targetTab: 'post-inspection',
        targetId: c.id,
        meta: `Hạn ${c.deadline}`,
      });
    } else if (c.status === 'Sắp đến hạn') {
      items.push({
        id: `noti-cl-soon-${c.id}`,
        severity: 'warning',
        category: 'Kết luận sắp đến hạn',
        title: `${c.id}: ${c.targetUnit} còn ${c.daysLeft} ngày`,
        detail: c.recommendation,
        targetTab: 'post-inspection',
        targetId: c.id,
        meta: `Hạn ${c.deadline}`,
      });
    }
  });

  plans.forEach((p) => {
    if (p.overlapWith || p.status.includes('Trùng')) {
      items.push({
        id: `noti-plan-ov-${p.id}`,
        severity: 'danger',
        category: 'Cảnh báo trùng lịch',
        title: `${p.id}: Trùng lịch tại ${p.targetUnit}`,
        detail: p.overlapWith || p.title,
        targetTab: 'planning',
        targetId: p.id,
        meta: `${p.startDate} – ${p.endDate}`,
      });
    } else if (p.status.includes('Chờ')) {
      items.push({
        id: `noti-plan-wait-${p.id}`,
        severity: 'primary',
        category: 'Kế hoạch chờ duyệt',
        title: `${p.id}: ${p.targetUnit}`,
        detail: p.title,
        targetTab: 'planning',
        targetId: p.id,
        meta: `${p.startDate} – ${p.endDate}`,
      });
    }
  });

  bulletinTasks.forEach((t) => {
    const meta = getDeadlineMeta(t.deadline, t.status, referenceDate);
    if (meta.isOverdue) {
      items.push({
        id: `noti-task-od-${t.id}`,
        severity: t.priority === 'Khẩn' ? 'danger' : 'warning',
        category: 'Đầu việc quá hạn',
        title: `${t.id}: Quá hạn ${meta.daysOverdue} ngày`,
        detail: t.title,
        targetTab: 'bulletin',
        targetId: t.id,
        meta: t.assignee,
      });
    }
  });

  petitions.forEach((pt) => {
    if (pt.status === 'Đã giải quyết' || pt.status === 'Trùng lặp') return;
    const meta = getDeadlineMeta(pt.deadline, pt.status, referenceDate);
    if (meta.isOverdue) {
      items.push({
        id: `noti-pt-od-${pt.id}`,
        severity: 'danger',
        category: 'Đơn thư KNTC quá hạn',
        title: `${pt.id}: ${pt.targetUnit} trễ ${meta.daysOverdue} ngày`,
        detail: pt.summary,
        targetTab: 'petitions',
        targetId: pt.id,
        meta: pt.type,
      });
    } else if (meta.isDueSoon) {
      items.push({
        id: `noti-pt-soon-${pt.id}`,
        severity: 'warning',
        category: 'Đơn thư sắp đến hạn',
        title: `${pt.id}: ${pt.targetUnit} còn ${meta.daysLeft} ngày`,
        detail: pt.summary,
        targetTab: 'petitions',
        targetId: pt.id,
        meta: pt.type,
      });
    }
  });

  const order = { danger: 0, warning: 1, primary: 2 };
  items.sort((a, b) => (order[a.severity] ?? 9) - (order[b.severity] ?? 9));
  return items;
}
