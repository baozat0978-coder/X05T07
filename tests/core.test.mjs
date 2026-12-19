import test from 'node:test';
import assert from 'node:assert/strict';

import {
  parseViDate,
  formatViDate,
  getIsoWeekInfo,
  rangesOverlap,
  getDeadlineMeta,
} from '../src/utils/date.js';
import { getInitials, escapeHtml, csvEscape } from '../src/utils/format.js';
import {
  buildUnitReportBody,
  buildOfficialHeaderHtml,
  buildOfficialFooterHtml,
  wrapWordDocument,
  buildUnitCsv,
} from '../src/utils/reportExport.js';
import {
  findPlanOverlap,
  findNextAvailableWindow,
  buildTimelineRows,
} from '../src/utils/planning.js';
import { computeLiveRiskUnits } from '../src/utils/riskEngine.js';
import { findDuplicatePetition } from '../src/utils/petitions.js';
import { buildNotifications } from '../src/utils/notifications.js';
import { hashPassword, verifyPassword } from '../src/utils/auth.js';

test('parseViDate accepts valid dates and rejects rolled-over calendar dates', () => {
  const valid = parseViDate('19/12/2026');
  assert.ok(valid instanceof Date);
  assert.equal(formatViDate(valid), '19/12/2026');

  assert.equal(parseViDate('32/13/2026'), null);
  assert.equal(parseViDate('30/02/2026'), null);
  assert.equal(parseViDate('2026-12-19'), null);
  assert.equal(parseViDate(''), null);
});

test('getIsoWeekInfo computes accurate ISO week number', () => {
  assert.deepEqual(getIsoWeekInfo(new Date(2026, 11, 19)), { week: 51, year: 2026 });
  assert.deepEqual(getIsoWeekInfo(new Date(2026, 11, 10)), { week: 50, year: 2026 });
});

test('rangesOverlap detects inclusive intersections and disjoint windows', () => {
  const a1 = parseViDate('10/12/2026');
  const a2 = parseViDate('15/12/2026');
  assert.equal(rangesOverlap(a1, a2, parseViDate('15/12/2026'), parseViDate('20/12/2026')), true);
  assert.equal(rangesOverlap(a1, a2, parseViDate('16/12/2026'), parseViDate('20/12/2026')), false);
  assert.equal(rangesOverlap(a1, a2, parseViDate('01/01/2027'), parseViDate('05/01/2027')), false);
});

test('getDeadlineMeta handles completed, overdue, due-soon, and normal tasks', () => {
  const today = new Date(2026, 11, 19);
  assert.equal(getDeadlineMeta('10/12/2026', 'Hoàn thành', today).isOverdue, false);

  const overdue = getDeadlineMeta('16/12/2026', 'Đang thực hiện', today);
  assert.equal(overdue.isOverdue, true);
  assert.equal(overdue.daysOverdue, 3);

  const dueToday = getDeadlineMeta('19/12/2026', 'Chưa xử lý', today);
  assert.equal(dueToday.isDueSoon, true);
  assert.equal(dueToday.daysLeft, 0);

  const later = getDeadlineMeta('28/12/2026', 'Chưa xử lý', today);
  assert.equal(later.isOverdue, false);
  assert.equal(later.isDueSoon, false);
});

test('escapeHtml escapes all five HTML metacharacters including quotes', () => {
  assert.equal(
    escapeHtml(`<script a="1" b='2'>&</script>`),
    '&lt;script a=&quot;1&quot; b=&#39;2&#39;&gt;&amp;&lt;/script&gt;'
  );
});

test('csvEscape neutralizes formula injection and doubles quotes', () => {
  assert.equal(csvEscape('=SUM(A1:A2)'), `"'=SUM(A1:A2)"`);
  assert.equal(csvEscape('+123'), `"'+123"`);
  assert.equal(csvEscape('-cmd'), `"'-cmd"`);
  assert.equal(csvEscape('@evil'), `"'@evil"`);
  assert.equal(csvEscape('Đơn "A"'), `"Đơn ""A"""`);
});

test('getInitials handles Vietnamese names, single names, and blanks', () => {
  assert.equal(getInitials('Thiếu tá Nguyễn Văn An'), 'VA');
  assert.equal(getInitials('Admin'), 'AD');
  assert.equal(getInitials(''), 'CB');
});

test('wrapWordDocument creates exactly one html/body wrapper around multiple unit fragments', () => {
  const sampleReport = {
    id: 'BC-01',
    period: 'Tuần 49',
    unit: 'Phòng 1',
    status: 'Đã nộp',
    submittedAt: '05/12/2026',
    highlight: 'Ổn định',
    inspections: 2,
    petitionsHandled: 4,
    onTimeRate: '100%',
    ongoingTasks: [
      {
        code: 'CV-01',
        title: '=SUM(1,2) "Kiểm tra"',
        officer: 'Nguyễn Văn A',
        position: 'Cán bộ',
        deadline: '20/12/2026',
        progress: 80,
        status: 'Đang thực hiện',
      },
    ],
  };

  const combined = wrapWordDocument(
    'Báo cáo tổng hợp',
    [buildUnitReportBody(sampleReport), buildUnitReportBody(sampleReport)].join('<hr/>')
  );

  assert.equal((combined.match(/<html\b/gi) || []).length, 1);
  assert.equal((combined.match(/<body\b/gi) || []).length, 1);
  assert.ok(combined.includes('&quot;Kiểm tra&quot;'));

  const csv = buildUnitCsv(sampleReport);
  assert.ok(csv.includes(`"'=SUM(1,2) ""Kiểm tra"""`));
});

test('findPlanOverlap checks date windows against both external schedules and existing plans', () => {
  const existingPlans = [
    {
      id: 'KH-2026-09',
      title: 'Kiểm tra nội bộ',
      targetUnit: 'Cục Nghiệp vụ C',
      startDate: '05/01/2027',
      endDate: '10/01/2027',
    },
  ];

  // Different year on Công an tỉnh M should NOT overlap external 12/12-20/12/2026 schedule
  assert.equal(findPlanOverlap('Công an tỉnh M', '12/12/2028', '20/12/2028', existingPlans), null);

  // Overlapping external schedule
  const extHit = findPlanOverlap('Công an tỉnh M', '15/12/2026', '25/12/2026', existingPlans);
  assert.ok(extHit && extHit.includes('Đoàn Kiểm toán tài chính nội bộ'));

  // Overlapping dynamic plan in state
  const planHit = findPlanOverlap('Cục Nghiệp vụ C', '08/01/2027', '15/01/2027', existingPlans);
  assert.ok(planHit && planHit.includes('KH-2026-09'));

  // Reversed range returns null
  assert.equal(findPlanOverlap('Công an tỉnh M', '25/12/2026', '15/12/2026', existingPlans), null);
});

test('hashPassword and verifyPassword match salted SHA-256 demo hash', async () => {
  const hash = await hashPassword('123');
  assert.equal(hash, 'sha256_44c72174e87753a4bda68351a70bb5744baae540f3dc99b7b4ec8d57ee462ba2');
  assert.equal(await verifyPassword('123', hash), true);
  assert.equal(await verifyPassword('wrong', hash), false);
});

test('buildTimelineRows marks overlapping bars and findNextAvailableWindow skips busy dates', () => {
  const plans = [
    {
      id: 'KH-1',
      title: 'Đoàn nội bộ',
      leadUnit: 'Phòng 2',
      targetUnit: 'Công an tỉnh M',
      startDate: '15/12/2026',
      endDate: '25/12/2026',
      status: 'Đang tiến hành',
    },
  ];
  const rows = buildTimelineRows(plans, undefined, ['Công an tỉnh M', 'Cục Nghiệp vụ C']);
  const mRow = rows.find((r) => r.unit === 'Công an tỉnh M');
  assert.ok(mRow);
  assert.equal(mRow.conflictCount, 1);

  const slot = findNextAvailableWindow('Công an tỉnh M', 5, '12/12/2026', plans);
  assert.ok(slot);
  assert.equal(findPlanOverlap('Công an tỉnh M', slot.startDate, slot.endDate, plans), null);
});

test('buildNotifications sorts danger items first across conclusions, plans, and overdue tasks', () => {
  const list = buildNotifications({
    conclusions: [
      { id: 'KL-1', targetUnit: 'Đơn vị A', status: 'Sắp đến hạn', daysLeft: 2, deadline: '21/12/2026', recommendation: 'A' },
      { id: 'KL-2', targetUnit: 'Đơn vị B', status: 'Quá hạn', daysLeft: -4, deadline: '15/12/2026', recommendation: 'B' },
    ],
    plans: [
      { id: 'KH-1', targetUnit: 'Đơn vị C', status: 'Chờ duyệt', title: 'Test', startDate: '22/12/2026', endDate: '28/12/2026' },
    ],
    bulletinTasks: [
      { id: 'BT-1', priority: 'Khẩn', status: 'Chưa xử lý', deadline: '14/12/2026', title: 'Khẩn cấp', assignee: 'An' },
    ],
    referenceDate: new Date(2026, 11, 19),
  });
  assert.equal(list.length, 4);
  assert.equal(list[0].severity, 'danger');
  assert.equal(list[list.length - 1].severity, 'primary');
});

test('buildOfficialHeaderHtml and buildOfficialFooterHtml escape untrusted inputs and include Decree 30 blocks', () => {
  const header = buildOfficialHeaderHtml({ title: 'Báo cáo "Tuần 49" <script>' });
  assert.ok(header.includes('CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM'));
  assert.ok(header.includes('&lt;script&gt;'));
  assert.ok(header.includes('&quot;Tuần 49&quot;'));
  const footer = buildOfficialFooterHtml({ signerName: 'Thượng tá A' });
  assert.ok(footer.includes('Nơi nhận:'));
  assert.ok(footer.includes('Thượng tá A'));
});

test('findDuplicatePetition catches Vietnamese-normalized duplicates and ignores distinct cases', () => {
  const existing = [
    {
      id: 'DT-01',
      sender: 'Nguyễn Minh Tâm',
      isAnonymous: false,
      targetUnit: 'Công an tỉnh M',
      summary: 'Khiếu nại về việc chậm giải quyết thủ tục điều chỉnh thông tin cư trú',
      status: 'Đang xác minh',
    },
  ];
  const hit = findDuplicatePetition(
    {
      sender: 'nguyen minh tam',
      isAnonymous: false,
      targetUnit: 'Công an tỉnh M',
      summary: 'Gửi lại khiếu nại chậm giải quyết thủ tục cư trú',
    },
    existing
  );
  assert.ok(hit);
  assert.equal(hit.petition.id, 'DT-01');

  const miss = findDuplicatePetition(
    {
      sender: 'Lê Văn B',
      isAnonymous: false,
      targetUnit: 'Cục Nghiệp vụ C',
      summary: 'Đề xuất bổ sung hướng dẫn tra cứu trực tuyến',
    },
    existing
  );
  assert.equal(miss, null);
});

test('computeLiveRiskUnits produces capped explainable scores matching breakdown totals', () => {
  const units = computeLiveRiskUnits({
    baseUnits: [
      { id: 'RU-1', unit: 'Công an tỉnh M (Khối địa phương)', domain: 'Test' },
      { id: 'RU-2', unit: 'Cục Nghiệp vụ C', domain: 'Test' },
    ],
    conclusions: [
      { id: 'KL-1', targetUnit: 'Công an tỉnh M', status: 'Quá hạn' },
      { id: 'KL-2', targetUnit: 'Công an tỉnh M', status: 'Sắp đến hạn' },
    ],
    plans: [
      { id: 'KH-1', targetUnit: 'Công an tỉnh M', status: 'Chờ điều phối (Trùng lịch)', overlapWith: 'Đoàn ngoài' },
    ],
    petitions: [
      { id: 'DT-1', targetUnit: 'Công an tỉnh M', status: 'Đang xác minh' },
      { id: 'DT-2', targetUnit: 'Công an tỉnh M', status: 'Trùng lặp' }, // ignored
    ],
    reports: [
      { id: 'BC-1', unit: 'Công an tỉnh M', status: 'Chưa nộp' },
    ],
    highThreshold: 60,
  });

  const high = units.find((u) => u.id === 'RU-1');
  const low = units.find((u) => u.id === 'RU-2');
  assert.ok(high && low);
  assert.equal(
    high.riskScore,
    Math.min(100, high.baseline + high.breakdown.reduce((s, b) => s + b.points, 0))
  );
  assert.equal(high.level, 'Cao');
  assert.equal(high.openPetitionCount, 1); // duplicate ignored
  assert.equal(low.level, 'Thấp');
  assert.equal(units[0].id, 'RU-1'); // sorted highest first
});
