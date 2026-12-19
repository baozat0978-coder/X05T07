import React, { useState } from 'react';
import { Save, CheckCircle2 } from 'lucide-react';
import { useApp } from '../../context/AuthContext';
import { Button } from '../ui/Button';

/**
 * Editable weekly duty roster form — restricted to Department Leaders (`permissions.canManageRoster`).
 * Mounted inside the Dashboard weekly roster modal so editing lives right beside the schedule.
 */
export default function DutyRosterEditor() {
  const { dutyRoster, updateDutyShift, addLog } = useApp();
  const [selectedId, setSelectedId] = useState(dutyRoster[0]?.id || '');
  const activeDay = dutyRoster.find((d) => d.id === selectedId) || dutyRoster[0];

  const cleanLabel = (str = '') =>
    String(str).replace(' (Mô phỏng)', '').replace(' (Giả lập)', '').trim();

  const [commanderName, setCommanderName] = useState(cleanLabel(activeDay?.commander?.name));
  const [dutyName, setDutyName] = useState(cleanLabel(activeDay?.dutyOfficer?.name));
  const [phone, setPhone] = useState(cleanLabel(activeDay?.phone));
  const [note, setNote] = useState(activeDay?.handoverNote || '');
  const [savedMsg, setSavedMsg] = useState('');

  const handleSelectDay = (day) => {
    setSelectedId(day.id);
    setCommanderName(cleanLabel(day.commander?.name));
    setDutyName(cleanLabel(day.dutyOfficer?.name));
    setPhone(cleanLabel(day.phone));
    setNote(day.handoverNote || '');
    setSavedMsg('');
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!activeDay) return;
    updateDutyShift(activeDay.id, {
      commander: { name: commanderName.trim() || activeDay.commander.name },
      dutyOfficer: { name: dutyName.trim() || activeDay.dutyOfficer.name },
      phone: phone.trim() || activeDay.phone,
      handoverNote: note.trim(),
    });
    addLog(`Cập nhật phân công ca trực ${activeDay.dayLabel} (${activeDay.date})`);
    setSavedMsg(`Đã lưu phân công ${activeDay.dayLabel} (${activeDay.date}).`);
    setTimeout(() => setSavedMsg(''), 3000);
  };

  if (!activeDay) return null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {dutyRoster.map((day) => {
            const active = day.id === activeDay.id;
            return (
              <button
                key={day.id}
                type="button"
                aria-pressed={active}
                onClick={() => handleSelectDay(day)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer ${
                  active
                    ? 'bg-brand text-white border-brand font-semibold'
                    : 'bg-surface border-line text-ink-secondary hover:border-line-strong'
                }`}
              >
                {day.dayLabel} ({day.date.slice(0, 5)})
              </button>
            );
          })}
        </div>

        {savedMsg && (
          <span role="status" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-ink">
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            {savedMsg}
          </span>
        )}
      </div>

      <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <div>
          <label htmlFor="roster-commander" className="block text-xs font-medium text-ink-secondary mb-1">
            Trực chỉ huy
          </label>
          <input
            id="roster-commander"
            type="text"
            value={commanderName}
            onChange={(e) => setCommanderName(e.target.value)}
            className="w-full h-9.5 px-3 text-xs bg-surface border border-line-strong rounded-lg text-ink focus:outline-none focus:ring-2 focus:ring-brand/25"
          />
        </div>
        <div>
          <label htmlFor="roster-officer" className="block text-xs font-medium text-ink-secondary mb-1">
            Trực ban Phòng 1
          </label>
          <input
            id="roster-officer"
            type="text"
            value={dutyName}
            onChange={(e) => setDutyName(e.target.value)}
            className="w-full h-9.5 px-3 text-xs bg-surface border border-line-strong rounded-lg text-ink focus:outline-none focus:ring-2 focus:ring-brand/25"
          />
        </div>
        <div className="md:col-span-2">
          <label htmlFor="roster-phone" className="block text-xs font-medium text-ink-secondary mb-1">
            Số điện thoại / Máy lẻ trực ban
          </label>
          <input
            id="roster-phone"
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full h-9.5 px-3 text-xs font-mono bg-surface border border-line-strong rounded-lg text-ink focus:outline-none focus:ring-2 focus:ring-brand/25"
          />
        </div>
        <div className="md:col-span-2">
          <label htmlFor="roster-note" className="block text-xs font-medium text-ink-secondary mb-1">
            Nội dung bàn giao ca
          </label>
          <textarea
            id="roster-note"
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-surface border border-line-strong rounded-lg text-ink focus:outline-none focus:ring-2 focus:ring-brand/25"
          />
        </div>
        <div className="md:col-span-2 flex justify-end">
          <Button type="submit" variant="primary" size="sm" hasLeadingIcon>
            <Save className="w-3.5 h-3.5" aria-hidden="true" />
            Lưu ca trực
          </Button>
        </div>
      </form>
    </div>
  );
}
