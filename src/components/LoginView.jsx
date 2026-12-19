import React, { useState } from 'react';
import {
  Eye,
  EyeOff,
  AlertCircle,
  UserCheck,
  Crown,
  ShieldAlert,
  ArrowRight,
} from 'lucide-react';
import { useApp } from '../context/AuthContext';
import { ThanhTraEmblemLogo } from './ui/NavIcons';
import paradeLoginBg from '../assets/parade-login-bg.jpg';

const QUICK_ACCOUNTS = [
  {
    role: 'inspector',
    label: 'Cán bộ',
    username: 'canbo',
    icon: UserCheck,
  },
  {
    role: 'leader',
    label: 'Lãnh đạo',
    username: 'lanhdao',
    icon: Crown,
  },
  {
    role: 'admin',
    label: 'Quản trị',
    username: 'admin',
    icon: ShieldAlert,
  },
];

export default function LoginView() {
  const { login, quickLogin, apiMode } = useApp();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!username.trim() || !password) {
      setError('Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await login(username, password);
      if (!res.ok) setError(res.error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickLogin = (role) => {
    setError('');
    const res = quickLogin(role);
    if (!res.ok) setError(res.error);
  };

  return (
    <div className="min-h-screen min-h-[100dvh] flex flex-col lg:flex-row bg-white overflow-x-clip">
      {/* Cột trái: Không gian kiến trúc & Nhận diện Thanh tra Bộ Công an */}
      <div className="lg:w-[56%] relative overflow-hidden bg-[#041A0D] text-white p-6 sm:p-10 md:p-14 lg:p-16 flex flex-col justify-between select-none">
        {/* High-res (2000x1333) ceremonial parade hero backdrop */}
        <img
          src={paradeLoginBg}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full object-cover object-[62%_center]"
        />
        {/* Subtle top & bottom gradient scrims leaving the central officers' faces 100% bright and clear */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#041A0D]/48 via-[#041A0D]/10 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#041A0D]/62 via-transparent via-45% to-[#041A0D]/78"
        />

        {/* Hairline sovereign frame */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-3 sm:inset-6 border border-white/25"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-3 sm:top-6 left-3 sm:left-6 right-3 sm:right-6 h-[1.5px] gold-hairline"
        />

        {/* Cụm trên: Đầu trang + Khẩu hiệu (đẩy lên vùng cao, tránh che mặt khối sĩ quan ở giữa) */}
        <div className="relative z-10 space-y-6 sm:space-y-8">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-14 rounded-xl bg-[#041A0D]/45 ring-1 ring-[#C8F2C0]/50 flex items-center justify-center p-1 shrink-0">
              <ThanhTraEmblemLogo className="w-10 h-12" />
            </div>
            <div className="[text-shadow:0_2px_14px_rgba(0,0,0,0.95),0_1px_3px_rgba(0,0,0,1),0_0_20px_rgba(4,26,13,0.9)]">
              <div className="font-bold text-[13px] tracking-[0.16em] text-white">
                THANH TRA SỐ
              </div>
              <div className="text-xs text-[#E4FFE0] font-semibold">
                Phòng 1 • Thanh tra Bộ Công an
              </div>
            </div>
          </div>

          <div className="space-y-4 max-w-xl [text-shadow:0_2px_16px_rgba(0,0,0,0.95),0_1px_4px_rgba(0,0,0,1),0_0_24px_rgba(4,26,13,0.92)]">
            <h1 className="text-[26px] sm:text-4xl xl:text-[42px] font-semibold leading-[1.15] tracking-tight text-white">
              Kỷ cương từ sự minh bạch,
              <br />
              <span className="text-[#D8FCD4] italic">Chủ động trước mọi rủi ro.</span>
            </h1>

            <div className="w-16 h-[2px] gold-hairline-left" aria-hidden="true" />
          </div>
        </div>

        {/* Khoảng trống trung tâm giữ nguyên khuôn mặt khối sĩ quan ANND và quân kỳ */}
        <div className="min-h-[180px] sm:min-h-[220px] lg:flex-1" aria-hidden="true" />

        {/* Cụm dưới: 3 trụ cột phân bố đều Trái – Giữa – Phải + Chân trang */}
        <div className="relative z-10 space-y-4">
          <div className="grid grid-cols-3 items-center w-full text-[11.5px] sm:text-[14px] font-display font-semibold uppercase tracking-[0.18em] text-white [text-shadow:0_2px_14px_rgba(0,0,0,0.95),0_1px_3px_rgba(0,0,0,1)]">
            <span className="text-left">Tổng hợp</span>
            <span className="text-center">Tham mưu</span>
            <span className="text-right">Điều hành</span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-4 sm:pt-5 border-t border-white/25 [text-shadow:0_1px_8px_rgba(0,0,0,0.95)]">
            <span className="inline-flex items-center gap-2 text-white font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" aria-hidden="true" />
              {apiMode === 'http' ? 'Backend API trực tuyến • 24/24' : 'Hệ thống trực tuyến • 24/24'}
            </span>
            <span className="font-mono text-[11px] text-[#E4FFE0] font-semibold">Nghị quyết 32-NQ/TW</span>
          </div>
        </div>
      </div>

      {/* Cột phải: Cổng xác thực chuẩn WCAG */}
      <div className="lg:w-[44%] flex items-center justify-center px-5 py-10 sm:px-10 md:px-14 lg:px-16 bg-[#FBFBFB] border-t lg:border-t-0 lg:border-l border-[#DFE4E2]">
        <div className="w-full max-w-[390px] space-y-8">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#0E6E35]">
              <span className="w-4 h-[1.5px] bg-brand" aria-hidden="true" />
              Cổng xác thực nội bộ
            </div>
            <h2 className="text-2xl sm:text-[28px] font-semibold text-[#121716]">
              Đăng nhập hệ thống
            </h2>
          </div>

          {error && (
            <div
              id="login-error"
              role="alert"
              className="p-3.5 rounded-xl bg-[#FDF2F2] border border-[#F1CACA] flex items-start gap-2.5 text-xs text-[#A61B1B] font-medium"
            >
              <AlertCircle className="w-4 h-4 text-[#A61B1B] shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {/* Form chính */}
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label
                htmlFor="login-username"
                className="block text-xs font-semibold text-[#3E4845] mb-1.5"
              >
                Tên đăng nhập
              </label>
              <input
                id="login-username"
                name="username"
                type="text"
                autoComplete="username"
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'login-error' : undefined}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="canbo, lanhdao hoặc admin"
                className="w-full h-11 px-3.5 text-sm bg-white border border-[#C7CECB] rounded-lg text-[#121716] placeholder:text-[#74807C] focus:outline-none focus:ring-2 focus:ring-[#0E6E35]/25 focus:border-[#0E6E35] transition"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-semibold text-[#3E4845] mb-1.5"
              >
                Mật khẩu
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  name="password"
                  type={showPass ? 'text' : 'password'}
                  autoComplete="current-password"
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? 'login-error' : undefined}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Nhập mật khẩu"
                  className="w-full h-11 pl-3.5 pr-11 text-sm bg-white border border-[#C7CECB] rounded-lg text-[#121716] placeholder:text-[#74807C] focus:outline-none focus:ring-2 focus:ring-[#0E6E35]/25 focus:border-[#0E6E35] transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  aria-label={showPass ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-md flex items-center justify-center text-[#596360] hover:text-[#121716] hover:bg-[#F3F5F4] transition cursor-pointer"
                >
                  {showPass ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-curtain group w-full h-11 rounded-lg px-5 flex items-center justify-between text-sm font-semibold tracking-wide cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E6E35]/45 focus-visible:ring-offset-2"
            >
              <span className="relative z-10">{submitting ? 'Đang xác thực...' : 'Đăng nhập'}</span>
              <ArrowRight
                className="relative z-10 w-4 h-4 text-[#C8F2C0] transition-transform duration-300 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </button>
          </form>

          {/* Truy cập nhanh 3 vai trò */}
          <div className="pt-6 border-t border-[#DFE4E2] space-y-3">
            <div className="flex items-center justify-between text-xs text-[#596360]">
              <span className="font-medium">Truy cập nhanh (môi trường mẫu)</span>
              <span className="font-mono text-[11px]">Mật khẩu: 123</span>
            </div>

            <div className="grid grid-cols-1 min-[360px]:grid-cols-3 gap-2.5">
              {QUICK_ACCOUNTS.map((acc) => {
                const Icon = acc.icon;
                return (
                  <button
                    key={acc.role}
                    type="button"
                    onClick={() => handleQuickLogin(acc.role)}
                    className="group min-h-[72px] rounded-xl border border-[#DFE4E2] bg-white hover:bg-[#EEF6F4] hover:border-[#0E6E35] px-2.5 py-3 text-center transition cursor-pointer flex flex-col items-center justify-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E6E35]/40"
                  >
                    <Icon
                      className="w-4 h-4 text-[#596360] group-hover:text-[#0E6E35] transition-colors"
                      aria-hidden="true"
                    />
                    <span className="text-xs font-semibold text-[#121716] group-hover:text-[#0E6E35] transition-colors">
                      {acc.label}
                    </span>
                    <span className="font-mono text-[10.5px] text-[#596360]">
                      {acc.username}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
