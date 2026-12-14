import React, { useState } from 'react';
import {
  Lock,
  User,
  Eye,
  EyeOff,
  AlertCircle,
  ArrowRight,
  BarChart3,
  ShieldCheck,
  Clock,
  Lightbulb,
  Info,
  KeyRound,
  Usb,
  Smartphone,
  CheckCircle2,
} from 'lucide-react';
import { useApp } from '../context/AuthContext';
import AccessibilityControls from './ui/AccessibilityControls';

const HERO_FEATURES = [
  {
    icon: BarChart3,
    title: 'Quản trị rủi ro & chống trùng',
    desc: 'Cảnh báo sớm đơn vị, tự động phát hiện trùng lịch thanh tra',
  },
  {
    icon: KeyRound,
    title: 'Bảo mật PKI Token & 2FA chuẩn ngành',
    desc: 'Mô phỏng chứng thư số Ban Cơ yếu (VGCA), xác thực 2 lớp và phân quyền RBAC',
  },
  {
    icon: Clock,
    title: 'Nhật ký kiểm toán & Xuất báo cáo chuẩn CAND',
    desc: 'Lưu dòng thời gian xử lý minh bạch, hỗ trợ xuất PDF/Excel theo thể thức hành chính',
  },
];

const DEMO_ACCOUNTS = [
  { role: 'admin', label: 'Quản trị', username: 'admin' },
  { role: 'leader', label: 'Lãnh đạo', username: 'lanhdao' },
  { role: 'inspector', label: 'Cán bộ', username: 'canbo' },
];

const PKI_CERTS = [
  {
    role: 'leader',
    holder: 'Thượng tá Trần Minh Đức — Trưởng phòng 1',
    serial: 'VGCA-X05-2026-008492',
  },
  {
    role: 'inspector',
    holder: 'Thiếu tá Nguyễn Văn An — Cán bộ Thanh tra',
    serial: 'VGCA-X05-2026-004215',
  },
  {
    role: 'admin',
    holder: 'Đại úy Lê Hoàng Nam — Quản trị hệ thống',
    serial: 'VGCA-X05-2026-001098',
  },
];

export default function LoginView() {
  const { login, loginWithPki, quickLogin } = useApp();
  const [authMode, setAuthMode] = useState('password'); // 'password' | 'pki'
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);

  // Xác thực 2 lớp 2FA (OTP)
  const [enable2FA, setEnable2FA] = useState(false);
  const [otpStep, setOtpStep] = useState(false);
  const [otpCode, setOtpCode] = useState('');

  // Đăng nhập bằng PKI Token (Ban Cơ yếu)
  const [pkiRole, setPkiRole] = useState('leader');
  const [pkiPin, setPkiPin] = useState('');

  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const handleModeSwitch = (mode) => {
    setAuthMode(mode);
    setError('');
    setNotice('');
    setOtpStep(false);
    setOtpCode('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    setNotice('');

    if (authMode === 'pki') {
      if (!pkiPin.trim()) {
        setError('Vui lòng nhập mã PIN thiết bị PKI Token (mẫu: 123456).');
        return;
      }
      const res = loginWithPki(pkiRole, pkiPin);
      if (!res.ok) setError(res.error);
      return;
    }

    if (!username.trim() || !password) {
      setError('Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.');
      return;
    }

    if (enable2FA && !otpStep) {
      setOtpStep(true);
      setNotice('Hệ thống đã gửi mã xác thực 2 lớp (OTP 6 số) về thiết bị định danh. Mã demo: 686868.');
      return;
    }

    if (enable2FA && otpStep) {
      if (otpCode.trim() !== '686868') {
        setError('Mã OTP xác thực 2 lớp không đúng (mã demo: 686868).');
        return;
      }
    }

    const res = login(username, password, { use2FA: enable2FA });
    if (!res.ok) {
      setOtpStep(false);
      setError(res.error);
    }
  };

  const handleQuickLogin = (role) => {
    setError('');
    setNotice('');
    const res = quickLogin(role);
    if (!res.ok) setError(res.error);
  };

  const handleForgotPassword = () => {
    setError('');
    setNotice(
      'Vui lòng liên hệ Quản trị viên Phòng 1 (X05) để cấp lại mật khẩu, hoặc đăng nhập bằng PKI Token / tài khoản mẫu bên dưới.'
    );
  };

  const selectedCert = PKI_CERTS.find((c) => c.role === pkiRole) || PKI_CERTS[0];

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#0A1E36] flex flex-col">
      {/* Ảnh nền trụ sở Bộ Công an full-screen */}
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat scale-[1.01]"
        style={{ backgroundImage: "url('/login-bg.jpg')" }}
        aria-hidden="true"
      />

      {/* Lớp phủ gradient xanh navy đậm bên trái sang trong suốt nhẹ bên phải */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(100deg, rgba(7, 24, 48, 0.92) 0%, rgba(12, 38, 70, 0.78) 38%, rgba(15, 41, 66, 0.30) 68%, rgba(15, 41, 66, 0.16) 100%)',
        }}
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 bg-gradient-to-b from-[#071830]/40 via-transparent to-[#071830]/55"
        aria-hidden="true"
      />

      {/* Thanh hỗ trợ tiếp cận góc trên bên phải (Nghị định 42/2022/NĐ-CP) */}
      <div className="relative z-20 w-full max-w-[1360px] mx-auto px-6 sm:px-10 lg:px-14 pt-4 flex justify-end">
        <AccessibilityControls tone="dark" />
      </div>

      {/* Nội dung chính 2 cột */}
      <div className="relative z-10 flex-1 w-full max-w-[1360px] mx-auto px-6 sm:px-10 lg:px-14 py-5 sm:py-8 flex flex-col lg:flex-row items-center lg:items-stretch justify-between gap-10 lg:gap-12">
        {/* Cột trái: Logo, thông điệp & tính năng nổi bật */}
        <div className="w-full lg:max-w-[540px] flex flex-col justify-between text-white py-1">
          {/* Góc trên bên trái: Logo Bộ Công an + Thương hiệu */}
          <div className="flex items-center gap-3.5">
            <img
              src="/logo-bca.png"
              alt="Logo Bộ Công an"
              className="w-12 h-12 object-contain shrink-0 drop-shadow-[0_2px_8px_rgba(0,0,0,0.45)]"
            />
            <div>
              <div className="text-xl sm:text-[1.375rem] font-bold tracking-normal leading-none drop-shadow-sm">
                Thanh Tra Số<span className="text-amber-400">.</span>
              </div>
              <div className="text-xs font-medium text-slate-200/85 tracking-wide mt-1">
                BỘ CÔNG AN • PHÂN HỆ PHÒNG 1 (X05)
              </div>
            </div>
          </div>

          {/* Khối tiêu đề & danh sách tính năng */}
          <div className="my-8 lg:my-auto py-4 space-y-6">
            <div className="space-y-4">
              <h1 className="text-3xl sm:text-4xl xl:text-[2.625rem] font-bold leading-[1.18] tracking-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.35)]">
                Minh bạch kỷ cương,
                <br />
                vững bước chuyển đổi số.
              </h1>
              <p className="text-sm sm:text-[0.9375rem] text-slate-100/90 leading-relaxed max-w-md drop-shadow-[0_1px_4px_rgba(0,0,0,0.4)]">
                Tham mưu kế hoạch, tự động cảnh báo rủi ro, chống trùng lắp và theo dõi
                đôn đốc kết luận thanh tra toàn lực lượng theo Nghị quyết 32-NQ/TW.
              </p>
            </div>

            <div className="space-y-4 pt-1">
              {HERO_FEATURES.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-white/12 border border-white/20 backdrop-blur-md flex items-center justify-center shrink-0 shadow-sm">
                      <Icon className="w-5 h-5 text-white" />
                    </div>
                    <div className="pt-0.5">
                      <div className="text-sm font-bold text-white leading-snug drop-shadow-sm">
                        {item.title}
                      </div>
                      <div className="text-xs text-slate-200/85 mt-0.5 leading-relaxed">
                        {item.desc}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Góc dưới bên trái: Bản quyền */}
          <div className="text-xs text-slate-200/80 drop-shadow-sm">
            © 2026 Thanh tra Bộ Công an (X05) — Phân hệ Phòng 1 (Tổng hợp) • Chuẩn NĐ 42/2022/NĐ-CP
          </div>
        </div>

        {/* Cột phải: Thẻ đăng nhập màu trắng bo góc lớn */}
        <div className="w-full max-w-[450px] lg:self-center shrink-0">
          <div className="bg-white rounded-[26px] shadow-[0_24px_64px_rgba(5,16,34,0.45)] border border-white/80 p-7 sm:p-8">
            {/* Đầu thẻ */}
            <div className="pb-1 text-center">
              <h2 className="text-xl sm:text-2xl font-bold uppercase text-[#0F2942] tracking-tight leading-snug">
                Cổng Thanh Tra Số
              </h2>
              <p className="text-[0.8125rem] font-medium text-slate-500 mt-1">
                Phân hệ Phòng 1 (Tổng hợp) — Đăng nhập hệ thống
              </p>
            </div>

            {/* Chuyển phương thức đăng nhập: Tài khoản/2FA vs PKI Token Ban Cơ yếu */}
            <div className="mt-5 grid grid-cols-2 p-1 rounded-xl bg-slate-100 border border-slate-200/80 text-xs font-semibold">
              <button
                type="button"
                onClick={() => handleModeSwitch('password')}
                className={`py-2 px-2.5 rounded-lg flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  authMode === 'password'
                    ? 'bg-white text-[#0F2942] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Tài khoản / 2FA</span>
              </button>
              <button
                type="button"
                onClick={() => handleModeSwitch('pki')}
                className={`py-2 px-2.5 rounded-lg flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  authMode === 'pki'
                    ? 'bg-[#0F2942] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                <span>PKI Token (VGCA)</span>
              </button>
            </div>

            {/* Thông báo lỗi */}
            {error && (
              <div className="mt-4 px-3.5 py-2.5 rounded-xl bg-red-50 border border-red-200/90 flex items-center gap-2.5 text-xs font-medium text-red-700">
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Thông báo hỗ trợ */}
            {notice && (
              <div className="mt-4 px-3.5 py-2.5 rounded-xl bg-sky-50 border border-sky-200/90 flex items-start gap-2.5 text-xs text-[#0F2942]">
                <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                <span>{notice}</span>
              </div>
            )}

            {/* Biểu mẫu đăng nhập */}
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {authMode === 'password' ? (
                <>
                  <div>
                    <label
                      htmlFor="login-username"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Tên đăng nhập
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="login-username"
                        type="text"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="Nhập tên đăng nhập của bạn"
                        autoComplete="username"
                        className="w-full pl-10 pr-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#122B4A]/20 focus:border-[#122B4A] transition"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label
                        htmlFor="login-password"
                        className="block text-xs font-semibold text-slate-700"
                      >
                        Mật khẩu
                      </label>
                      <button
                        type="button"
                        onClick={handleForgotPassword}
                        className="text-xs font-semibold text-[#1D4ED8] hover:text-[#0F2942] transition cursor-pointer"
                      >
                        Quên mật khẩu?
                      </button>
                    </div>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="login-password"
                        type={showPass ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Nhập mật khẩu"
                        autoComplete="current-password"
                        className="w-full pl-10 pr-10 py-2.5 text-sm border border-slate-200 rounded-xl bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#122B4A]/20 focus:border-[#122B4A] transition"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPass(!showPass)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition cursor-pointer p-0.5"
                        aria-label="Hiện/ẩn mật khẩu"
                      >
                        {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Tùy chọn xác thực 2 lớp (2FA / OTP) */}
                  <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-3 py-2.5 space-y-2">
                    <label className="flex items-center justify-between gap-2 cursor-pointer">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
                        <Smartphone className="w-3.5 h-3.5 text-[#0F2942]" />
                        Xác thực 2 lớp (OTP / 2FA nội bộ)
                      </span>
                      <input
                        type="checkbox"
                        checked={enable2FA}
                        onChange={(e) => {
                          setEnable2FA(e.target.checked);
                          setOtpStep(false);
                          setOtpCode('');
                          setError('');
                        }}
                        className="accent-[#0F2942] w-4 h-4 cursor-pointer"
                      />
                    </label>

                    {enable2FA && otpStep && (
                      <div className="pt-1 border-t border-slate-200/80 space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-700">Nhập mã OTP 6 chữ số</span>
                          <button
                            type="button"
                            onClick={() => setOtpCode('686868')}
                            className="text-[#1D4ED8] font-semibold hover:underline cursor-pointer"
                          >
                            Điền mã mẫu (686868)
                          </button>
                        </div>
                        <input
                          type="text"
                          value={otpCode}
                          onChange={(e) => setOtpCode(e.target.value)}
                          placeholder="686868"
                          maxLength={6}
                          className="w-full px-3 py-2 text-sm font-mono tabular-nums tracking-widest border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#122B4A]/20"
                        />
                      </div>
                    )}
                  </div>
                </>
              ) : (
                /* Tab đăng nhập bằng PKI Token Ban Cơ yếu Chính phủ */
                <div className="space-y-3.5">
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 flex items-start gap-2.5">
                    <Usb className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                    <div className="text-xs text-emerald-900">
                      <div className="font-semibold flex items-center gap-1.5">
                        <span>Đã nhận diện USB PKI Token (VGCA)</span>
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      </div>
                      <div className="text-xs text-emerald-700 mt-0.5 font-mono tabular-nums">
                        Serial: {selectedCert.serial}
                      </div>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="pki-cert-select"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Chứng thư số trên thiết bị
                    </label>
                    <select
                      id="pki-cert-select"
                      value={pkiRole}
                      onChange={(e) => setPkiRole(e.target.value)}
                      className="w-full px-3 py-2.5 text-xs font-medium border border-slate-200 rounded-xl bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#122B4A]/20"
                    >
                      {PKI_CERTS.map((c) => (
                        <option key={c.role} value={c.role}>
                          {c.holder}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label
                        htmlFor="pki-pin-login"
                        className="block text-xs font-semibold text-slate-700"
                      >
                        Mã PIN PKI Token
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setPkiPin('123456');
                          setError('');
                        }}
                        className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                      >
                        Điền nhanh PIN mẫu (123456)
                      </button>
                    </div>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="pki-pin-login"
                        type="password"
                        value={pkiPin}
                        onChange={(e) => setPkiPin(e.target.value)}
                        placeholder="Nhập mã PIN thiết bị (mẫu: 123456)"
                        className="w-full pl-10 pr-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#122B4A]/20"
                      />
                    </div>
                  </div>
                </div>
              )}

              <button
                type="submit"
                className="w-full mt-2 py-3 px-4 rounded-xl bg-[#102A4C] hover:bg-[#0A1E38] active:scale-[0.99] text-white text-sm font-semibold shadow-[0_8px_20px_rgba(16,42,76,0.28)] flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <span>
                  {authMode === 'pki'
                    ? 'Đăng nhập bằng PKI Token'
                    : enable2FA && !otpStep
                    ? 'Tiếp tục xác thực OTP (2FA)'
                    : 'Đăng nhập'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {/* Hộp tài khoản mẫu (bấm để đăng nhập nhanh 1-click) */}
            <div className="mt-5 rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-2">
              <div className="flex items-center gap-1.5 text-xs text-slate-600">
                <Lightbulb className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span className="font-semibold text-slate-700">Tài khoản mẫu</span>
                <span className="text-slate-500">(mật khẩu</span>
                <code className="px-1.5 py-0.5 rounded-md bg-white border border-slate-200 font-mono text-xs font-semibold text-slate-700">
                  123
                </code>
                <span className="text-slate-500">)</span>
              </div>

              <div className="flex flex-wrap items-center gap-x-2 gap-y-2 text-xs text-slate-500">
                {DEMO_ACCOUNTS.map((acc, index) => (
                  <React.Fragment key={acc.role}>
                    <span className="inline-flex items-center gap-1">
                      <span>{acc.label}:</span>
                      <button
                        type="button"
                        onClick={() => handleQuickLogin(acc.role)}
                        title={`Đăng nhập nhanh vai trò ${acc.label}`}
                        className="px-2 py-0.5 rounded-md bg-white border border-slate-200 hover:border-[#102A4C] hover:bg-[#102A4C] hover:text-white font-mono text-xs font-semibold text-slate-700 transition cursor-pointer"
                      >
                        {acc.username}
                      </button>
                    </span>
                    {index < DEMO_ACCOUNTS.length - 1 && (
                      <span className="text-slate-300" aria-hidden="true">
                        •
                      </span>
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>

            {/* Chân thẻ */}
            <div className="mt-4 flex items-center justify-center gap-1.5 text-xs text-slate-400">
              <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
              <span>Hỗ trợ PKI Token Ban Cơ yếu & Phân quyền RBAC</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
