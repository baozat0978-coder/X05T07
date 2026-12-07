import React, { useState } from 'react';
import { BookOpen, Search, ShieldCheck, History } from 'lucide-react';
import { legalDocuments } from '../data/mockData';
import { useApp } from '../context/AuthContext';

export default function KnowledgeView() {
  const { auditLogs } = useApp();
  const [query, setQuery] = useState('');

  const filteredDocs = legalDocuments.filter(
    (d) =>
      d.code.toLowerCase().includes(query.toLowerCase()) ||
      d.title.toLowerCase().includes(query.toLowerCase()) ||
      d.summary.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Tra cứu văn bản thể chế */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-[#0F2942]" />
              <h3 className="text-base font-semibold text-slate-900">
                Kho Văn bản Thể chế & Tra cứu Nghiệp vụ Phòng 1
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Phục vụ công tác tham mưu xây dựng văn bản, thẩm định quy trình và phổ biến pháp luật thanh tra.
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm NQ 32, NĐ 273, AI, rủi ro..."
              className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3">
          {filteredDocs.map((doc) => (
            <div
              key={doc.id}
              className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white transition space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-md bg-[#0F2942] text-white text-xs font-semibold">
                    {doc.code}
                  </span>
                  <span className="text-xs text-slate-500">
                    {doc.issuer} • Ban hành {doc.date}
                  </span>
                </div>
              </div>
              <h4 className="text-sm font-semibold text-slate-900">{doc.title}</h4>
              <p className="text-xs text-slate-600 leading-relaxed">{doc.summary}</p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {doc.tags.map((t) => (
                  <span
                    key={t}
                    className="px-2 py-0.5 rounded bg-blue-50 text-blue-800 text-[11px] font-medium"
                  >
                    #{t}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Nhật ký bảo mật & Audit Log */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-[#0F2942]" />
            <h3 className="text-sm font-semibold text-slate-900">
              Nhật ký Hệ thống & Kiểm soát Truy cập (Audit Log)
            </h3>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
            <ShieldCheck className="w-3.5 h-3.5" />
            Môi trường Demo Giả lập (Không chứa bí mật NN)
          </span>
        </div>

        <div className="divide-y divide-slate-100 text-xs">
          {auditLogs.map((log, idx) => (
            <div key={idx} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <div>
                <span className="font-semibold text-slate-800">{log.user}</span>{' '}
                <span className="text-slate-600">— {log.action}</span>
              </div>
              <span className="font-mono text-slate-400">{log.time}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
