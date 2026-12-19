import React, { useState } from 'react';
import {
  Phone,
  CalendarDays,
  X,
  ArrowUpRight,
  Radio,
  ShieldCheck,
  UserCheck,
  Pencil,
  Lock,
} from 'lucide-react';
import { useApp } from '../context/AuthContext';
import { formatViDate } from '../utils/date';
import { Button, IconButton } from './ui/Button';
import { OverlayPortal } from './ui/OverlayPortal';
import DutyRosterEditor from './admin/DutyRosterEditor';
import { BannerRibbonLayer } from './ui/NavIcons';

/**
 * Executive live command duty banner for today's shift + weekly roster modal.
 * Leaders can switch into inline edit mode right inside the modal.
 */
export default function DutyRosterBar() {
  const { dutyRoster: dutyRosterWeek, permissions } = useApp();
  const [showWeekModal, setShowWeekModal] = useState(false);
  const [editMode, setEditMode] = useState(false);

  const realTodayStr = formatViDate(new Date());
  const exactTodayDuty = dutyRosterWeek.find((item) => item.date === realTodayStr);
  const todayDuty = exactTodayDuty || dutyRosterWeek.find((item) => item.isToday) || dutyRosterWeek[0];
  const isSampleDate = !exactTodayDuty;

  return (
    <>
      <section
        aria-label="Lịch trực ban và Lãnh đạo trực chỉ huy hôm nay"
        className="relative overflow-hidden rounded-2xl command-surface text-white shadow-[0_18px_40px_-16px_rgba(8,18,16,0.52)] border border-[#C8F2C0]/20"
      >
        {/* Layered silk signal ribbons matching the left command sidebar */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 text-[#C8F2C0]/25"
        >
          <BannerRibbonLayer className="w-full h-full" />
        </div>
        {/* Sovereign gold top hairline */}
        <div className="absolute inset-x-0 top-0 h-[2px] gold-hairline" aria-hidden="true" />

        <div className="relative z-10 p-4 sm:p-6 space-y-5">
          {/* Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 text-[11px] font-semibold tracking-wide">
                <Radio className="w-3 h-3 animate-pulse" aria-hidden="true" />
                TRỰC 24/24H
              </span>
              <span className="text-xs font-medium text-[#D2DFDB]">
                {todayDuty.dayLabel}, {todayDuty.date}
                {isSampleDate && (
                  <span className="ml-2 px-1.5 py-0.5 rounded bg-white/[0.1] text-[#C8F2C0] text-[10px] font-semibold">
                    Ca trực mẫu
                  </span>
                )}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/[0.08] border border-white/15 font-mono text-[11.5px] sm:text-xs text-[#C8F2C0] tabular-nums">
                <Phone className="w-3 h-3 text-[#C8F2C0] shrink-0" aria-hidden="true" />
                {todayDuty.phone.replace(' (Giả lập)', '')}
              </span>
              <Button
                variant="banner-outlined"
                size="sm"
                hasLeadingIcon
                onClick={() => setShowWeekModal(true)}
              >
                <CalendarDays className="w-3.5 h-3.5 text-[#C8F2C0]" aria-hidden="true" />
                Lịch cả tuần
                <ArrowUpRight className="w-3.5 h-3.5 opacity-80" aria-hidden="true" />
              </Button>
            </div>
          </div>

          {/* Focal Spotlight: Commander & Duty Officer */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-0.5">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.12em] text-[#C8F2C0] font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                Trực chỉ huy
              </div>
              <div className="font-display text-xl sm:text-[22px] font-semibold text-white tracking-tight">
                {todayDuty.commander.name.replace(' (Mô phỏng)', '')}
              </div>
              <div className="text-xs text-[#C7D7D3]">{todayDuty.commander.title}</div>
            </div>

            <div className="space-y-1 md:border-l md:border-[#C8F2C0]/20 md:pl-6">
              <div className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.12em] text-[#A7F3D0] font-semibold">
                <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                Trực ban Phòng 1
              </div>
              <div className="font-display text-xl sm:text-[22px] font-semibold text-white tracking-tight">
                {todayDuty.dutyOfficer.name}
              </div>
              <div className="text-xs text-[#C7D7D3]">{todayDuty.dutyOfficer.title}</div>
            </div>
          </div>

          {/* Concise Handover Line */}
          <div className="pt-3.5 border-t border-white/[0.12] text-xs text-[#D2DFDB] leading-relaxed flex flex-col sm:flex-row sm:items-start gap-1 sm:gap-2">
            <span className="text-[#C8F2C0] font-semibold shrink-0 uppercase tracking-wider text-[11px] sm:mt-0.5">
              Bàn giao ca:
            </span>
            <span>{todayDuty.handoverNote}</span>
          </div>
        </div>
      </section>

      {/* Modal Lịch trực ban cả tuần */}
      <OverlayPortal
        open={showWeekModal}
        onClose={() => {
          setShowWeekModal(false);
          setEditMode(false);
        }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="weekly-roster-title"
          className="bg-surface rounded-2xl border border-line shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden animate-modal"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="px-4 py-3.5 sm:px-6 sm:py-4 border-b border-line-subtle flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h3 id="weekly-roster-title" className="text-sm sm:text-base font-bold text-ink">
                Lịch Trực ban Tuần 50 (07/12 – 13/12/2026)
              </h3>
              <p className="text-xs text-ink-muted mt-0.5">Phòng 1 (Tổng hợp)</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {permissions.canManageRoster ? (
                <Button
                  variant={editMode ? 'outlined' : 'primary'}
                  size="sm"
                  hasLeadingIcon
                  onClick={() => setEditMode((prev) => !prev)}
                >
                  <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                  {editMode ? 'Xem bảng lịch' : 'Phân công / Sửa'}
                </Button>
              ) : (
                <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface-subtle border border-line text-[11px] font-medium text-ink-muted">
                  <Lock className="w-3 h-3" aria-hidden="true" />
                  Lãnh đạo phân công
                </span>
              )}
              <IconButton
                onClick={() => {
                  setShowWeekModal(false);
                  setEditMode(false);
                }}
                aria-label="Đóng lịch trực tuần"
                className="text-ink-muted hover:text-ink shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </IconButton>
            </div>
          </div>

          <div className="p-4 sm:p-5 overflow-y-auto flex-1">
            {editMode && permissions.canManageRoster ? (
              <DutyRosterEditor />
            ) : (
            <>
            {/* Mobile card layout */}
            <div className="md:hidden space-y-3">
              {dutyRosterWeek.map((day) => (
                <div
                  key={day.id}
                  className={`rounded-xl border p-3.5 space-y-2.5 text-xs ${
                    day.isToday
                      ? 'bg-brand-soft border-[#0E6E35]/35'
                      : 'bg-surface border-line'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-line-subtle">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-ink">{day.dayLabel}</span>
                      <span className="font-mono text-[11px] text-ink-muted">{day.date}</span>
                      {day.isToday && (
                        <span className="px-1.5 py-0.5 rounded bg-[#0E6E35] text-white text-[10px] font-semibold">
                          Hôm nay
                        </span>
                      )}
                    </div>
                    <span className="font-mono font-semibold text-brand-ink">
                      {day.phone.replace(' (Giả lập)', '')}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <div className="text-[10.5px] uppercase tracking-wider text-ink-muted font-semibold">
                        Trực chỉ huy
                      </div>
                      <div className="font-semibold text-ink mt-0.5">
                        {day.commander.name.replace(' (Mô phỏng)', '')}
                      </div>
                      <div className="text-ink-muted">{day.commander.title}</div>
                    </div>
                    <div>
                      <div className="text-[10.5px] uppercase tracking-wider text-ink-muted font-semibold">
                        Trực ban
                      </div>
                      <div className="font-semibold text-ink mt-0.5">
                        {day.dutyOfficer.name.replace(' (Mô phỏng)', '')}
                      </div>
                      <div className="text-ink-muted">{day.dutyOfficer.title}</div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-line-subtle text-ink-secondary leading-relaxed">
                    <span className="font-semibold text-ink">Bàn giao: </span>
                    {day.handoverNote}
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop table layout */}
            <div className="hidden md:block overflow-x-auto border border-line rounded-xl">
              <table className="w-full text-left border-collapse">
                <caption className="sr-only">
                  Bảng phân công trực chỉ huy và trực ban tuần 50 của Phòng 1
                </caption>
                <thead>
                  <tr className="bg-surface-subtle text-[11px] font-semibold uppercase tracking-wider text-ink-muted border-b border-line">
                    <th scope="col" className="py-3 px-4 whitespace-nowrap">Ngày</th>
                    <th scope="col" className="py-3 px-4">Trực chỉ huy</th>
                    <th scope="col" className="py-3 px-4">Trực ban</th>
                    <th scope="col" className="py-3 px-4">Liên hệ</th>
                    <th scope="col" className="py-3 px-4">Bàn giao</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-subtle text-xs">
                  {dutyRosterWeek.map((day) => (
                    <tr
                      key={day.id}
                      className={day.isToday ? 'bg-brand-soft' : 'hover:bg-surface-subtle'}
                    >
                      <td className="py-3.5 px-4 align-top whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-ink">{day.dayLabel}</span>
                          {day.isToday && (
                            <span className="px-1.5 py-0.5 rounded bg-[#0E6E35] text-white text-[10px] font-semibold">
                              Hôm nay
                            </span>
                          )}
                        </div>
                        <div className="font-mono text-[11px] text-ink-muted mt-0.5">{day.date}</div>
                      </td>
                      <td className="py-3.5 px-4 align-top">
                        <div className="font-semibold text-ink">
                          {day.commander.name.replace(' (Mô phỏng)', '')}
                        </div>
                        <div className="text-ink-muted mt-0.5">{day.commander.title}</div>
                      </td>
                      <td className="py-3.5 px-4 align-top">
                        <div className="font-semibold text-ink">
                          {day.dutyOfficer.name.replace(' (Mô phỏng)', '')}
                        </div>
                        <div className="text-ink-muted mt-0.5">{day.dutyOfficer.title}</div>
                      </td>
                      <td className="py-3.5 px-4 align-top font-mono font-semibold text-brand-ink whitespace-nowrap">
                        {day.phone.replace(' (Giả lập)', '')}
                      </td>
                      <td className="py-3.5 px-4 align-top text-ink-secondary max-w-xs leading-relaxed">
                        {day.handoverNote}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </>
            )}
          </div>

          <div className="px-4 py-3 sm:px-6 sm:py-3.5 bg-surface-subtle border-t border-line-subtle flex justify-end">
            <Button
              variant="outlined"
              size="md"
              onClick={() => {
                setShowWeekModal(false);
                setEditMode(false);
              }}
            >
              Đóng
            </Button>
          </div>
        </div>
      </OverlayPortal>
    </>
  );
}
