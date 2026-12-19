import { escapeHtml, csvEscape } from './format.js';

/**
 * Renders the HTML fragment for one unit's report (safe to compose into a consolidated document).
 */
export function buildUnitReportBody(report) {
  const rows = (report.ongoingTasks || [])
    .map(
      (t, i) => `
      <tr>
        <td style="border:1px solid #333;padding:6px;text-align:center;">${i + 1}</td>
        <td style="border:1px solid #333;padding:6px;">${escapeHtml(t.code)}</td>
        <td style="border:1px solid #333;padding:6px;">${escapeHtml(t.title)}</td>
        <td style="border:1px solid #333;padding:6px;">${escapeHtml(t.officer)} (${escapeHtml(
          t.position
        )})</td>
        <td style="border:1px solid #333;padding:6px;text-align:center;">${escapeHtml(
          t.deadline
        )}</td>
        <td style="border:1px solid #333;padding:6px;text-align:center;">${escapeHtml(
          t.progress
        )}%</td>
        <td style="border:1px solid #333;padding:6px;text-align:center;">${escapeHtml(
          t.status
        )}</td>
      </tr>`
    )
    .join('');

  return `
    <section style="margin-bottom:20px;page-break-inside:avoid;">
      <h2 style="margin:14px 0 6px;font-size:13pt;">${escapeHtml(report.unit)} — ${escapeHtml(report.period)}</h2>
      <p style="margin:2px 0;"><strong>Lãnh đạo phụ trách:</strong> ${escapeHtml(
        report.leaderInCharge || 'Lãnh đạo Phòng 1'
      )} &nbsp;|&nbsp; <strong>Trạng thái nộp:</strong> ${escapeHtml(
        report.status
      )} (${escapeHtml(report.submittedAt)})</p>
      <p style="margin:6px 0;"><strong>Tóm tắt nổi bật:</strong> ${escapeHtml(
        report.highlight
      )}</p>
      <p style="margin:6px 0;">
        <strong>Số cuộc thanh tra:</strong> ${escapeHtml(report.inspections)} &nbsp;|&nbsp;
        <strong>Đơn thư đã xử lý:</strong> ${escapeHtml(report.petitionsHandled)} &nbsp;|&nbsp;
        <strong>Tỷ lệ đúng hạn:</strong> ${escapeHtml(report.onTimeRate)}
      </p>
      <table style="border-collapse:collapse;width:100%;font-size:10.5pt;margin-top:8px;">
        <thead>
          <tr style="background:#eef5f2;">
            <th style="border:1px solid #333;padding:6px;">STT</th>
            <th style="border:1px solid #333;padding:6px;">Mã CV</th>
            <th style="border:1px solid #333;padding:6px;">Nội dung đầu việc</th>
            <th style="border:1px solid #333;padding:6px;">Cán bộ &amp; Chức vụ</th>
            <th style="border:1px solid #333;padding:6px;">Hạn</th>
            <th style="border:1px solid #333;padding:6px;">Tiến độ</th>
            <th style="border:1px solid #333;padding:6px;">Trạng thái</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </section>`;
}

/**
 * Builds standard Vietnamese official document letterhead (Decree 30/2020/ND-CP style).
 */
export function buildOfficialHeaderHtml({
  agencyParent = 'BỘ CÔNG AN',
  agencyName = 'THANH TRA BỘ — PHÒNG 1',
  docNumber = 'Số: …/BC-X05-P1',
  location = 'Hà Nội',
  dateLabel = 'ngày 19 tháng 12 năm 2026',
  title = 'BÁO CÁO TÌNH HÌNH CÔNG TÁC TUẦN',
  subtitle = '',
}) {
  return `
    <table style="width:100%;border-collapse:collapse;margin-bottom:18px;font-size:11.5pt;">
      <tr>
        <td style="width:45%;text-align:center;vertical-align:top;padding:0;">
          <div>${escapeHtml(agencyParent)}</div>
          <div style="font-weight:bold;text-transform:uppercase;">${escapeHtml(agencyName)}</div>
          <div style="width:90px;border-top:1px solid #000;margin:4px auto 6px;"></div>
          <div style="font-size:11pt;">${escapeHtml(docNumber)}</div>
        </td>
        <td style="width:55%;text-align:center;vertical-align:top;padding:0;">
          <div style="font-weight:bold;">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div>
          <div style="font-weight:bold;">Độc lập - Tự do - Hạnh phúc</div>
          <div style="width:140px;border-top:1px solid #000;margin:4px auto 6px;"></div>
          <div style="font-style:italic;font-size:11pt;">${escapeHtml(location)}, ${escapeHtml(dateLabel)}</div>
        </td>
      </tr>
    </table>
    <div style="text-align:center;margin:16px 0 18px;">
      <h1 style="margin:0;font-size:15pt;text-transform:uppercase;">${escapeHtml(title)}</h1>
      ${subtitle ? `<div style="font-style:italic;font-size:12pt;margin-top:4px;">${escapeHtml(subtitle)}</div>` : ''}
    </div>`;
}

/**
 * Builds standard Vietnamese official signature footer block.
 */
export function buildOfficialFooterHtml({
  recipients = ['Như trên;', 'Chánh Thanh tra Bộ (để b/c);', 'Lưu: VT, P1.'],
  signerRole = 'TRƯỞNG PHÒNG 1',
  signerName = 'Thượng tá Trần Minh Đức',
}) {
  const recipientItems = recipients.map((r) => `<div>- ${escapeHtml(r)}</div>`).join('');
  return `
    <table style="width:100%;border-collapse:collapse;margin-top:28px;font-size:11.5pt;">
      <tr>
        <td style="width:50%;vertical-align:top;padding:0;font-size:10.5pt;">
          <div style="font-weight:bold;font-style:italic;">Nơi nhận:</div>
          ${recipientItems}
        </td>
        <td style="width:50%;text-align:center;vertical-align:top;padding:0;">
          <div style="font-weight:bold;text-transform:uppercase;">${escapeHtml(signerRole)}</div>
          <div style="font-style:italic;font-size:10.5pt;margin-top:2px;">(Ký, ghi rõ họ tên và đóng dấu số)</div>
          <div style="height:64px;"></div>
          <div style="font-weight:bold;">${escapeHtml(signerName)}</div>
        </td>
      </tr>
    </table>`;
}

/**
 * Wraps one or more HTML fragments in a single valid Word-compatible A4 HTML document.
 */
export function wrapWordDocument(title, bodyHtml) {
  return `<!doctype html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word">
  <head>
    <meta charset="utf-8">
    <title>${escapeHtml(title)}</title>
    <style>
      @page { size: A4 portrait; margin: 2cm 1.8cm 2cm 2.5cm; }
      body { font-family: 'Times New Roman', Georgia, serif; font-size: 12.5pt; line-height: 1.45; color: #111; }
    </style>
  </head>
  <body>
    ${bodyHtml}
  </body>
</html>`;
}

export function buildUnitCsv(report) {
  const header = ['STT', 'Mã CV', 'Đầu công việc', 'Cán bộ', 'Chức vụ', 'Hạn', 'Tiến độ', 'Trạng thái'];
  const lines = [header.map(csvEscape).join(',')];
  (report.ongoingTasks || []).forEach((t, idx) => {
    lines.push(
      [idx + 1, t.code, t.title, t.officer, t.position, t.deadline, `${t.progress}%`, t.status]
        .map(csvEscape)
        .join(',')
    );
  });
  return lines.join('\r\n');
}
