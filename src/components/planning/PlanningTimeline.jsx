import React, { useMemo } from 'react';
import { AlertTriangle, Sparkles, CalendarRange } from 'lucide-react';
import { parseViDate, formatViDate } from '../../utils/date';
import { buildTimelineRows, findNextAvailableWindow } from '../../utils/planning';
import { Badge } from '../ui/Badge';

const DAY_MS = 86400000;

/**
 * Interactive Gantt/Timeline view visualizing internal inspection plans and external teams
 * per target unit, highlighting overlapping windows and suggesting the next free slot.
 */
export default function PlanningTimeline({
  plans = [],
  defaultUnits = [],
  onSuggestWindow,
}) {
  const rows = useMemo(
    () => buildTimelineRows(plans, undefined, defaultUnits),
    [plans, defaultUnits]
  );

  // Compute timeline window spanning Dec 2026 through Jan 2027 (or dynamically covering all bars)
  const { startMs, endMs, totalDays, ticks } = useMemo(() => {
    let minMs = parseViDate('01/12/2026').getTime();
    let maxMs = parseViDate('31/01/2027').getTime();

    rows.forEach((row) => {
      row.bars.forEach((bar) => {
        if (bar.start.getTime() < minMs) minMs = bar.start.getTime();
        if (bar.end.getTime() > maxMs) maxMs = bar.end.getTime();
      });
    });

    const days = Math.max(14, Math.ceil((maxMs - minMs) / DAY_MS) + 1);
    const labelTicks = [];
    const cursor = new Date(minMs);
    while (cursor.getTime() <= maxMs) {
      labelTicks.push({
        label: formatViDate(cursor).slice(0, 5),
        offsetPct: ((cursor.getTime() - minMs) / (days * DAY_MS)) * 100,
      });
      cursor.setDate(cursor.getDate() + 7);
    }

    return { startMs: minMs, endMs: maxMs, totalDays: days, ticks: labelTicks };
  }, [rows]);

  const todayMs = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  }, []);
  const todayInRange = todayMs >= startMs && todayMs <= endMs;
  const todayPct = ((todayMs - startMs) / (totalDays * DAY_MS)) * 100;

  return (
    <div className="p-4 sm:p-5 space-y-4">
      {/* Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-ink-secondary">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3.5 h-2.5 rounded-sm bg-brand inline-block" aria-hidden="true" />
            Kế hoạch nội bộ
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3.5 h-2.5 rounded-sm bg-obsidian-soft inline-block border border-gold-light/50" aria-hidden="true" />
            Đoàn kiểm tra ngoài
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3.5 h-2.5 rounded-sm bg-danger-strong inline-block" aria-hidden="true" />
            Trùng lịch (Chồng chéo)
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5 text-ink-muted font-mono text-[11px]">
          <CalendarRange className="w-3.5 h-3.5 text-brand-ink" aria-hidden="true" />
          {formatViDate(new Date(startMs))} → {formatViDate(new Date(endMs))}
        </span>
      </div>

      {/* Scrollable Gantt Grid */}
      <div className="overflow-x-auto border border-line rounded-xl bg-surface">
        <div className="min-w-[760px]">
          {/* Header date scale */}
          <div className="grid grid-cols-[200px_1fr] bg-surface-subtle border-b border-line text-[11px] font-semibold text-ink-muted">
            <div className="px-4 py-2.5 border-r border-line uppercase tracking-wider">
              Đơn vị mục tiêu
            </div>
            <div className="relative h-9">
              {ticks.map((t) => (
                <div
                  key={t.label}
                  style={{ left: `${t.offsetPct}%` }}
                  className="absolute top-0 bottom-0 border-l border-line-subtle pl-1.5 flex items-center font-mono"
                >
                  {t.label}
                </div>
              ))}
              {todayInRange && (
                <div
                  style={{ left: `${todayPct}%` }}
                  className="absolute top-0 bottom-0 -translate-x-1/2 flex items-start pt-0.5 pointer-events-none"
                >
                  <span className="px-1.5 py-0.5 rounded bg-brand text-white text-[9px] font-bold uppercase tracking-wide whitespace-nowrap shadow-xs">
                    Hôm nay
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Unit Rows */}
          <div className="divide-y divide-line-subtle">
            {rows.map((row) => {
              const suggestion =
                row.conflictCount > 0
                  ? findNextAvailableWindow(row.unit, 10, formatViDate(new Date(todayMs)), plans)
                  : null;

              return (
                <div key={row.unit} className="grid grid-cols-[200px_1fr] min-h-[68px]">
                  <div className="px-4 py-3 border-r border-line bg-surface flex flex-col justify-center gap-1 min-w-0">
                    <div className="text-xs font-semibold text-ink truncate" title={row.unit}>
                      {row.unit}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {row.conflictCount > 0 ? (
                        <Badge tone="danger" icon={AlertTriangle}>
                          Trùng ({row.conflictCount})
                        </Badge>
                      ) : (
                        <span className="text-[11px] text-ink-muted tabular-nums">
                          {row.bars.length} lịch
                        </span>
                      )}
                    </div>
                    {suggestion && onSuggestWindow && (
                      <button
                        type="button"
                        onClick={() => onSuggestWindow(row.unit, suggestion)}
                        className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-brand-ink hover:underline cursor-pointer w-fit mt-0.5"
                      >
                        <Sparkles className="w-3 h-3 shrink-0" aria-hidden="true" />
                        Trống: {suggestion.startDate.slice(0, 5)}–{suggestion.endDate.slice(0, 5)}
                      </button>
                    )}
                  </div>

                  {/* Track */}
                  <div className="relative py-2.5 px-1 bg-surface-subtle/35 flex flex-col justify-center gap-1.5">
                    {/* Background week lines */}
                    {ticks.map((t) => (
                      <div
                        key={`grid-${row.unit}-${t.label}`}
                        style={{ left: `${t.offsetPct}%` }}
                        className="pointer-events-none absolute top-0 bottom-0 border-l border-line-subtle/70"
                        aria-hidden="true"
                      />
                    ))}

                    {/* Today vertical line */}
                    {todayInRange && (
                      <div
                        style={{ left: `${todayPct}%` }}
                        className="pointer-events-none absolute top-0 bottom-0 border-l-2 border-dashed border-gold/80 z-10"
                        aria-hidden="true"
                      />
                    )}

                    {row.bars.length === 0 ? (
                      <div className="px-3 text-[11px] text-ink-muted italic">
                        Chưa có đoàn thanh tra trong kỳ này
                      </div>
                    ) : (
                      row.bars.map((bar) => {
                        const leftPct = Math.max(
                          0,
                          ((bar.start.getTime() - startMs) / (totalDays * DAY_MS)) * 100
                        );
                        const rawWidthPct =
                          ((bar.end.getTime() - bar.start.getTime() + DAY_MS) /
                            (totalDays * DAY_MS)) *
                          100;
                        const widthPct = Math.min(100 - leftPct, Math.max(4, rawWidthPct));

                        const barStyle = bar.hasConflict
                          ? 'bg-danger-strong text-white ring-2 ring-danger-border shadow-sm'
                          : bar.kind === 'external'
                          ? 'bg-obsidian-soft text-gold-light border border-gold-light/40'
                          : 'bg-brand text-white shadow-xs hover:bg-brand-hover';

                        return (
                          <div key={bar.id} className="relative h-7 z-20">
                            <div
                              style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                              title={`${bar.title}\n${bar.startDate} – ${bar.endDate} (${bar.status})${
                                bar.hasConflict ? `\n⚠ Trùng với: ${bar.conflictWith.join(', ')}` : ''
                              }`}
                              className={`absolute top-0 h-7 rounded-md px-2.5 flex items-center gap-1.5 text-[11px] font-semibold overflow-hidden whitespace-nowrap transition-transform hover:scale-[1.01] ${barStyle}`}
                            >
                              {bar.hasConflict && (
                                <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
                              )}
                              <span className="truncate">
                                {bar.kind === 'external' ? bar.title : bar.shortLabel}
                              </span>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
