import React from 'react';
import { Contrast, Type } from 'lucide-react';
import { useApp } from '../../context/AuthContext';

/**
 * Thanh tiện ích Hỗ trợ tiếp cận (Accessibility) theo tinh thần Nghị định 42/2022/NĐ-CP:
 * - Điều chỉnh cỡ chữ (Nhỏ / Chuẩn / Lớn)
 * - Bật/tắt chế độ tương phản cao (High Contrast)
 */
export default function AccessibilityControls({ tone = 'light' }) {
  const { accessibility, setFontScale, toggleHighContrast } = useApp();
  const isDark = tone === 'dark';

  const scales = [
    { id: 'sm', label: 'A-', title: 'Cỡ chữ nhỏ (92%)' },
    { id: 'md', label: 'A', title: 'Cỡ chữ chuẩn (100%)' },
    { id: 'lg', label: 'A+', title: 'Cỡ chữ lớn (112%)' },
  ];

  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 ${
        isDark
          ? 'bg-white/10 border-white/25 text-white backdrop-blur-md'
          : 'bg-slate-50 border-slate-200 text-slate-700'
      }`}
      role="region"
      aria-label="Tiện ích hỗ trợ tiếp cận theo Nghị định 42/2022/NĐ-CP"
      title="Hỗ trợ tiếp cận theo Nghị định 42/2022/NĐ-CP"
    >
      <Type className={`w-3.5 h-3.5 shrink-0 ${isDark ? 'text-amber-300' : 'text-slate-500'}`} />
      <div className="inline-flex items-center gap-0.5" role="group" aria-label="Điều chỉnh cỡ chữ">
        {scales.map((s) => {
          const active = accessibility.fontScale === s.id;
          return (
            <button
              key={s.id}
              type="button"
              title={s.title}
              aria-pressed={active}
              onClick={() => setFontScale(s.id)}
              className={`px-1.5 py-0.5 rounded text-xs font-bold transition cursor-pointer ${
                active
                  ? isDark
                    ? 'bg-white text-[#0F2942]'
                    : 'bg-[#0F2942] text-white'
                  : isDark
                  ? 'text-slate-200 hover:bg-white/15'
                  : 'text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              {s.label}
            </button>
          );
        })}
      </div>

      <span className={`w-px h-4 ${isDark ? 'bg-white/25' : 'bg-slate-300'}`} aria-hidden="true" />

      <button
        type="button"
        onClick={toggleHighContrast}
        aria-pressed={accessibility.highContrast}
        title="Bật/tắt chế độ tương phản cao (Nghị định 42/2022/NĐ-CP)"
        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold transition cursor-pointer ${
          accessibility.highContrast
            ? 'bg-amber-400 text-slate-950'
            : isDark
            ? 'text-slate-100 hover:bg-white/15'
            : 'text-slate-700 hover:bg-slate-200/70'
        }`}
      >
        <Contrast className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Tương phản</span>
      </button>
    </div>
  );
}
