import React, { useState } from 'react';
import {
  BookOpen,
  Search,
  ShieldCheck,
  History,
  KeyRound,
  Filter,
  FileSpreadsheet,
  Clock,
  Tag,
} from 'lucide-react';
import { legalDocuments } from '../data/mockData';
import { AUDIT_CATEGORIES } from '../data/authData';
import { useApp } from '../context/AuthContext';
import { Button } from './ui/Button';
import { exportToExcelCsv } from '../utils/exportUtils';

export default function KnowledgeView() {
  const { auditLogs, addLog, currentUser } = useApp();
  const [query, setQuery] = useState('');
  const [logQuery, setLogQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');
  const [onlyPki, setOnlyPki] = useState(false);

  const filteredDocs = legalDocuments.filter(
    (d) =>
      d.code.toLowerCase().includes(query.toLowerCase()) ||
      d.title.toLowerCase().includes(query.toLowerCase()) ||
      d.summary.toLowerCase().includes(query.toLowerCase())
  );

  const filteredLogs = auditLogs.filter((log) => {
    const matchCat = categoryFilter === 'all' || log.category === categoryFilter;
    const matchRole = roleFilter === 'all' || log.role === roleFilter;
    const matchPki = !onlyPki || Boolean(log.signedByPki);
    const q = logQuery.trim().toLowerCase();
    const matchQ =
      !q ||
      log.action.toLowerCase().includes(q) ||
      log.user.toLowerCase().includes(q) ||
      (log.detail || '').toLowerCase().includes(q) ||
      (log.targetCode || '').toLowerCase().includes(q);
    return matchCat && matchRole && matchPki && matchQ;
  });

  const handleExportAuditExcel = () => {
    exportToExcelCsv({
      filename: 'nhat-ky-kiem-toan-audit-log-x05.csv',
      headers: [
        'Mã sự kiện',
        'Thời gian',
        'Người thực hiện',
        'Nhóm nghiệp vụ',
        'Mã đối tượng',
        'Hành động',
        'Chi tiết',
        'Ký số PKI',
      ],
      rows: filteredLogs.map((l) => [
        l.id || '—',
        l.time,
        l.user,
        AUDIT_CATEGORIES[l.category]?.label || 'Hệ thống',
        l.targetCode || '—',
        l.action,
        l.detail || '—',
        l.signedByPki ? `Có (${l.sigHash || 'VGCA'})` : 'Không',
      ]),
    });
    addLog(`Xuất Nhật ký Kiểm toán (Audit Log) — ${filteredLogs.length} bản ghi`, currentUser, {
      category: 'admin',
      targetCode: 'AUDIT-XLS',
    });
  };

  return (
    <div className="space-y-8">
      {/* Tra cứu văn bản thể chế */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <BookOpen className="w-5 h-5 text-[#0F2942]" />
              <h3 className="text-lg font-bold text-slate-900">
                Kho Văn bản Thể chế & Tra cứu Nghiệp vụ Phòng 1
              </h3>
            </div>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
              Phục vụ công tác tham mưu xây dựng văn bản, thẩm định quy trình và phổ biến pháp luật thanh tra.
            </p>
          </div>
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm NQ 32, NĐ 273, NĐ 42, AI..."
              className="w-full pl-10 pr-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {filteredDocs.map((doc) => (
            <div
              key={doc.id}
              className="p-5 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white transition space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="px-3 py-0.5 rounded-md bg-[#0F2942] text-white text-[0.8125rem] font-semibold">
                    {doc.code}
                  </span>
                  <span className="text-[0.8125rem] text-slate-600">
                    {doc.issuer} • Ban hành {doc.date}
                  </span>
                </div>
              </div>
              <h4 className="text-base font-semibold text-slate-900 leading-snug">{doc.title}</h4>
              <p className="text-sm text-slate-700 leading-relaxed">{doc.summary}</p>
              <div className="flex flex-wrap gap-2 pt-1">
                {doc.tags.map((t) => (
                  <span
                    key={t}
                    className="px-2.5 py-0.5 rounded bg-blue-50 text-blue-800 text-xs font-medium"
                  >
                    #{t}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Nhật ký Kiểm toán (Audit Log) dạng Dòng thời gian Timeline */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <History className="w-5 h-5 text-[#0F2942]" />
              <h3 className="text-lg font-bold text-slate-900">
                Dòng thời gian Nhật ký Kiểm toán & Truy vết (Audit Timeline)
              </h3>
            </div>
            <p className="text-sm text-slate-600 mt-1 leading-relaxed">
              Ghi nhận đầy đủ ai lập kế hoạch, ai thẩm định, ai ký số PKI phê duyệt và mốc thời gian xử lý.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <span className="inline-flex items-center gap-1.5 text-[0.8125rem] tabular-nums font-semibold text-emerald-800 bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-200">
              <ShieldCheck className="w-4 h-4" />
              {filteredLogs.length}/{auditLogs.length} bản ghi
            </span>
            <Button variant="outlined" size="sm" hasLeadingIcon onClick={handleExportAuditExcel}>
              <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
              Xuất Nhật ký (Excel)
            </Button>
          </div>
        </div>

        {/* Bộ lọc Audit Log */}
        <div className="flex flex-wrap items-center gap-3 pb-4 border-b border-slate-100">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={logQuery}
              onChange={(e) => setLogQuery(e.target.value)}
              placeholder="Tìm cán bộ, mã KH/KL, thao tác..."
              className="w-full pl-10 pr-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 text-sm">
            <Filter className="w-4 h-4 text-slate-400" />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Lọc nhóm nghiệp vụ"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="all">Tất cả nhóm nghiệp vụ</option>
              {Object.values(AUDIT_CATEGORIES).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>

            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              aria-label="Lọc theo vai trò"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="all">Tất cả vai trò</option>
              <option value="leader">Lãnh đạo phòng</option>
              <option value="inspector">Cán bộ thanh tra</option>
              <option value="admin">Quản trị viên (Admin)</option>
            </select>
          </div>

          <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 cursor-pointer">
            <input
              type="checkbox"
              checked={onlyPki}
              onChange={(e) => setOnlyPki(e.target.checked)}
              className="accent-[#0F2942] w-4 h-4"
            />
            <KeyRound className="w-4 h-4 text-emerald-700" />
            <span>Chỉ xem thao tác có ký số PKI</span>
          </label>
        </div>

        {/* Trục thời gian Audit Timeline */}
        {filteredLogs.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-600">
            Không có bản ghi kiểm toán nào khớp điều kiện lọc.
          </div>
        ) : (
          <ol className="relative border-l-2 border-slate-200 ml-3 space-y-5 py-1">
            {filteredLogs.map((log, idx) => {
              const cat = AUDIT_CATEGORIES[log.category] || AUDIT_CATEGORIES.admin;
              return (
                <li key={log.id || idx} className="ml-5 relative">
                  <span
                    className={`absolute -left-[27px] top-2 w-3.5 h-3.5 rounded-full ring-4 ring-white ${cat.dotClass}`}
                    aria-hidden="true"
                  />
                  <div className="rounded-xl border border-slate-200/90 bg-slate-50/60 hover:bg-white p-4 sm:p-5 transition space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${cat.badgeClass}`}
                        >
                          {cat.label}
                        </span>
                        {log.targetCode && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-white border border-slate-200 font-mono text-xs tabular-nums font-semibold text-slate-700">
                            <Tag className="w-3 h-3 text-slate-400" />
                            {log.targetCode}
                          </span>
                        )}
                        {log.signedByPki && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
                            <KeyRound className="w-3 h-3 text-emerald-700" />
                            Ký số PKI{log.sigHash ? ` (${log.sigHash})` : ''}
                          </span>
                        )}
                      </div>
                      <span className="inline-flex items-center gap-1.5 font-mono text-[0.8125rem] tabular-nums text-slate-600">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        {log.time}
                      </span>
                    </div>

                    <div className="text-sm sm:text-[0.9375rem] text-slate-900 leading-snug">
                      <span className="font-bold">{log.user}</span>{' '}
                      <span className="text-slate-800">— {log.action}</span>
                    </div>

                    {log.detail && (
                      <p className="text-sm text-slate-700 leading-relaxed">{log.detail}</p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </div>
  );
}
