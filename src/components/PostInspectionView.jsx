import React, { useState } from 'react';
import { Clock, BellRing, CheckCircle2, FileText, Lock } from 'lucide-react';
import { useApp } from '../context/AuthContext';
import { Button, SegmentedButtons } from './ui/Button';

export default function PostInspectionView() {
  const { conclusions: items, setConclusions: setItems, permissions, addLog } = useApp();
  const [statusFilter, setStatusFilter] = useState('Tất cả');
  const [notifiedId, setNotifiedId] = useState(null);

  const filtered =
    statusFilter === 'Tất cả'
      ? items
      : items.filter((item) => item.status === statusFilter);

  const handleMarkDone = (id) => {
    if (!permissions.canCompleteConclusion) return;
    const target = items.find((i) => i.id === id);
    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, status: 'Đã hoàn thành', progress: 100, daysLeft: 0 }
          : item
      )
    );
    addLog(`Xác nhận hoàn thành kết luận ${id} (${target?.targetUnit})`);
  };

  const handleSendReminder = (id) => {
    if (!permissions.canSendReminder) return;
    const target = items.find((i) => i.id === id);
    setNotifiedId(id);
    addLog(`Gửi văn bản đôn đốc ${id} tới ${target?.targetUnit}`);
    setTimeout(() => setNotifiedId(null), 2500);
  };

  const getStatusBadge = (status) => {
    if (status === 'Quá hạn') return 'bg-red-100 text-red-800 border-red-200';
    if (status === 'Sắp đến hạn') return 'bg-amber-100 text-amber-800 border-amber-200';
    return 'bg-emerald-100 text-emerald-800 border-emerald-200';
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-[#0F2942]" />
            <h3 className="text-base font-semibold text-slate-900">
              Theo dõi & Đôn đốc Thực hiện Kết luận Thanh tra (Hậu thanh tra)
            </h3>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Số hóa từng kiến nghị kèm chủ thể, thời hạn và minh chứng — lấy kết quả thực hiện làm căn cứ đánh giá đơn vị.
          </p>
        </div>

        <SegmentedButtons
          options={['Tất cả', 'Quá hạn', 'Sắp đến hạn', 'Đã hoàn thành']}
          value={statusFilter}
          onChange={setStatusFilter}
        />
      </div>

      <div className="space-y-3">
        {filtered.map((item) => (
          <div
            key={item.id}
            className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs hover:shadow-sm transition flex flex-col lg:flex-row lg:items-center justify-between gap-4"
          >
            <div className="space-y-1.5 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-semibold text-slate-500">
                  {item.docNo}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getStatusBadge(
                    item.status
                  )}`}
                >
                  {item.status}
                  {item.daysLeft < 0 && ` (${Math.abs(item.daysLeft)} ngày)`}
                  {item.daysLeft > 0 && ` (còn ${item.daysLeft} ngày)`}
                </span>
                <span className="text-xs text-slate-500">• Hạn chót: {item.deadline}</span>
              </div>

              <h4 className="text-sm font-semibold text-slate-900">
                {item.recommendation}
              </h4>

              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
                <span>
                  Đơn vị thực hiện: <strong className="text-slate-800">{item.targetUnit}</strong>
                </span>
                <span className="flex items-center gap-1">
                  <FileText className="w-3.5 h-3.5 text-slate-400" />
                  Minh chứng: {item.evidence}
                </span>
              </div>

              {/* Thanh tiến độ */}
              <div className="pt-1 max-w-md">
                <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                  <span>Tiến độ khắc phục</span>
                  <span className="font-semibold text-slate-700">{item.progress}%</span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      item.progress === 100
                        ? 'bg-emerald-500'
                        : item.status === 'Quá hạn'
                        ? 'bg-red-500'
                        : 'bg-amber-500'
                    }`}
                    style={{ width: `${item.progress}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Nút hành động theo phân quyền */}
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {item.status !== 'Đã hoàn thành' && (
                <>
                  {permissions.canSendReminder && (
                    <Button
                      variant="warning-outlined"
                      size="sm"
                      hasLeadingIcon
                      onClick={() => handleSendReminder(item.id)}
                    >
                      <BellRing className="w-3.5 h-3.5" />
                      {notifiedId === item.id ? 'Đã gửi văn bản đôn đốc!' : 'Gửi đôn đốc'}
                    </Button>
                  )}
                  {permissions.canCompleteConclusion ? (
                    <Button
                      variant="success"
                      size="sm"
                      hasLeadingIcon
                      onClick={() => handleMarkDone(item.id)}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Xác nhận hoàn thành
                    </Button>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[4px] bg-slate-100 text-[11px] font-medium text-slate-500">
                      <Lock className="w-3 h-3" />
                      Chốt hoàn thành: Lãnh đạo phòng
                    </span>
                  )}
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
