// Tiện ích xuất báo cáo Excel (CSV UTF-8 BOM) và in/xuất PDF chuẩn thể thức văn bản hành chính CAND

function escapeCsvCell(value) {
  const str = String(value ?? '').replace(/\r?\n/g, ' ');
  if (str.includes(',') || str.includes('"') || str.includes(';')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Xuất mảng dữ liệu thành file CSV có UTF-8 BOM để mở trực tiếp trên Excel không lỗi font tiếng Việt.
 */
export function exportToExcelCsv({ filename, headers, rows }) {
  const csvLines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  const blob = new Blob(['\uFEFF' + csvLines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Mở bản in / xuất PDF theo chuẩn thể thức văn bản hành chính Công an nhân dân.
 */
export function exportOfficialPdf({
  docCode = 'Số: .../BC-X05-P1',
  title = 'BÁO CÁO TỔNG HỢP CÔNG TÁC THANH TRA',
  subtitle = '',
  summaryItems = [],
  paragraphs = [],
  tableHeaders = [],
  tableRows = [],
  signerName = 'Thượng tá Trần Minh Đức',
  signerTitle = 'TRƯỞNG PHÒNG 1 (TỔNG HỢP)',
  pkiSignature = null,
}) {
  const now = new Date();
  const day = String(now.getDate()).padStart(2, '0');
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const year = now.getFullYear();

  const summaryHtml = summaryItems.length
    ? `<div class="summary-grid">
        ${summaryItems
          .map(
            (s) => `
          <div class="summary-box">
            <div class="summary-label">${escapeHtml(s.label)}</div>
            <div class="summary-value">${escapeHtml(s.value)}</div>
            ${s.note ? `<div class="summary-note">${escapeHtml(s.note)}</div>` : ''}
          </div>`
          )
          .join('')}
      </div>`
    : '';

  const paragraphsHtml = paragraphs.length
    ? `<div class="prose">
        ${paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
      </div>`
    : '';

  const tableHtml = tableHeaders.length
    ? `<table>
        <thead>
          <tr>
            ${tableHeaders.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${tableRows
            .map(
              (r) => `<tr>${r.map((cell) => `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`
            )
            .join('')}
        </tbody>
      </table>`
    : '';

  const pkiBoxHtml = pkiSignature
    ? `<div class="pki-stamp">
        <div class="pki-stamp-title">ĐÃ KÝ SỐ — BAN CƠ YẾU CHÍNH PHỦ (VGCA)</div>
        <div>Người ký: <strong>${escapeHtml(pkiSignature.signer)}</strong></div>
        <div>Chứng thư: ${escapeHtml(pkiSignature.serial)}</div>
        <div>Thời gian: ${escapeHtml(pkiSignature.signedAt)}</div>
        <div>Mã kiểm chứng: <code>${escapeHtml(pkiSignature.hash)}</code></div>
      </div>`
    : `<div class="sign-space">(Ký, ghi rõ họ tên và đóng dấu)</div>`;

  const html = `<!doctype html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    @page { size: A4; margin: 18mm 18mm 18mm 22mm; }
    * { box-sizing: border-box; }
    body {
      font-family: "Times New Roman", Times, serif;
      color: #111827;
      font-size: 13pt;
      line-height: 1.45;
      margin: 0;
      padding: 20px;
      background: #fff;
    }
    .header-grid {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
      margin-bottom: 18px;
    }
    .header-left, .header-right {
      text-align: center;
      width: 48%;
    }
    .agency-top { font-size: 12pt; font-weight: 400; text-transform: uppercase; }
    .agency-sub { font-size: 12pt; font-weight: 700; text-transform: uppercase; }
    .rule-short { width: 110px; height: 1px; background: #111827; margin: 4px auto 6px; }
    .doc-code { font-size: 12.5pt; margin-top: 6px; }
    .motto-top { font-size: 12pt; font-weight: 700; text-transform: uppercase; }
    .motto-sub { font-size: 13pt; font-weight: 700; }
    .date-line { font-style: italic; font-size: 12.5pt; margin-top: 6px; }
    .doc-title {
      text-align: center;
      font-size: 14pt;
      font-weight: 700;
      text-transform: uppercase;
      margin: 14px 0 4px;
    }
    .doc-subtitle {
      text-align: center;
      font-size: 12.5pt;
      font-style: italic;
      margin: 0 0 16px;
    }
    .summary-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
      margin-bottom: 16px;
    }
    .summary-box {
      border: 1px solid #cbd5e1;
      padding: 8px 10px;
      border-radius: 4px;
    }
    .summary-label { font-size: 10pt; color: #475569; }
    .summary-value { font-size: 14pt; font-weight: 700; margin-top: 2px; }
    .summary-note { font-size: 9.5pt; color: #64748b; }
    .prose p { margin: 0 0 8px; text-align: justify; }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 14px 0 18px;
      font-size: 11pt;
    }
    th, td {
      border: 1px solid #334155;
      padding: 6px 8px;
      vertical-align: top;
      text-align: left;
    }
    th {
      background: #f1f5f9;
      font-weight: 700;
      text-align: center;
    }
    .footer-sign {
      display: flex;
      justify-content: space-between;
      margin-top: 22px;
      page-break-inside: avoid;
    }
    .recipients {
      width: 48%;
      font-size: 10.5pt;
    }
    .recipients-title { font-weight: 700; font-style: italic; margin-bottom: 4px; }
    .signer-block {
      width: 48%;
      text-align: center;
    }
    .signer-role { font-weight: 700; font-size: 12pt; text-transform: uppercase; }
    .sign-space { height: 70px; display: flex; align-items: center; justify-content: center; font-style: italic; font-size: 10.5pt; color: #64748b; }
    .signer-name { font-weight: 700; margin-top: 8px; }
    .pki-stamp {
      margin: 10px auto 6px;
      border: 1.5px solid #b91c1c;
      color: #991b1b;
      padding: 6px 10px;
      font-family: Arial, sans-serif;
      font-size: 8.5pt;
      text-align: left;
      max-width: 260px;
      background: #fef2f2;
    }
    .pki-stamp-title { font-weight: 700; font-size: 8.5pt; margin-bottom: 3px; }
    .no-print {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      margin-bottom: 14px;
      padding-bottom: 10px;
      border-bottom: 1px dashed #cbd5e1;
      font-family: Arial, sans-serif;
    }
    .print-btn {
      background: #0F2942;
      color: #fff;
      border: none;
      padding: 8px 16px;
      border-radius: 6px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
    }
    @media print {
      body { padding: 0; }
      .no-print { display: none; }
    }
  </style>
</head>
<body>
  <div class="no-print">
    <button class="print-btn" onclick="window.print()">In / Lưu PDF chuẩn CAND</button>
  </div>

  <div class="header-grid">
    <div class="header-left">
      <div class="agency-top">BỘ CÔNG AN</div>
      <div class="agency-sub">THANH TRA BỘ (X05) — PHÒNG 1</div>
      <div class="rule-short"></div>
      <div class="doc-code">${escapeHtml(docCode)}</div>
    </div>
    <div class="header-right">
      <div class="motto-top">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div>
      <div class="motto-sub">Độc lập - Tự do - Hạnh phúc</div>
      <div class="rule-short"></div>
      <div class="date-line">Hà Nội, ngày ${day} tháng ${month} năm ${year}</div>
    </div>
  </div>

  <div class="doc-title">${escapeHtml(title)}</div>
  ${subtitle ? `<div class="doc-subtitle">${escapeHtml(subtitle)}</div>` : ''}

  ${summaryHtml}
  ${paragraphsHtml}
  ${tableHtml}

  <div class="footer-sign">
    <div class="recipients">
      <div class="recipients-title">Nơi nhận:</div>
      <div>- Lãnh đạo Thanh tra Bộ (để b/c);</div>
      <div>- Các phòng nghiệp vụ X05 & PX05;</div>
      <div>- Lưu: VT, Phòng 1 (Tổng hợp).</div>
    </div>
    <div class="signer-block">
      <div class="signer-role">${escapeHtml(signerTitle)}</div>
      ${pkiBoxHtml}
      <div class="signer-name">${escapeHtml(signerName)}</div>
    </div>
  </div>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=920,height=760');
  if (win) {
    win.document.open();
    win.document.write(html);
    win.document.close();
  } else {
    window.print();
  }
}
