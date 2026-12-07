import React, { useState } from 'react';
import { Shield, Lock, User, Eye, EyeOff, AlertCircle, UserCheck, Crown, ShieldAlert } from 'lucide-react';
import { useApp } from '../context/AuthContext';
import { Button } from './ui/Button';

const QUICK_ACCOUNTS = [
  {
    role: 'inspector',
    label: 'Cán bộ thanh tra',
    username: 'canbo',
    pass: '123',
    icon: UserCheck,
    variant: 'outlined',
    desc: 'Tham mưu kế hoạch, tổng hợp & kiểm chứng, gửi đôn đốc',
  },
  {
    role: 'leader',
    label: 'Lãnh đạo phòng',
    username: 'lanhdao',
    pass: '123',
    icon: Crown,
    variant: 'primary',
    desc: 'Phê duyệt kế hoạch, ký phát hành báo cáo, chốt kết luận',
  },
  {
    role: 'admin',
    label: 'Quản trị (Admin)',
    username: 'admin',
    pass: '123',
    icon: ShieldAlert,
    variant: 'dark',
    desc: 'Quản lý tài khoản, phân quyền RBAC & cấu hình hệ thống',
  },
];

export default function LoginView() {
  const { login, quickLogin } = useApp();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    if (!username.trim() || !password) {
      setError('Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.');
      return;
    }
    const res = login(username, password);
    if (!res.ok) setError(res.error);
  };

  const handleQuickLogin = (role) => {
    setError('');
    const res = quickLogin(role);
    if (!res.ok) setError(res.error);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0F2942] via-[#133556] to-[#0A1C2E] flex items-center justify-center p-4">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-5 bg-white rounded-xl shadow-2xl overflow-hidden border border-white/10">
        {/* Cột giới thiệu bên trái */}
        <div className="lg:col-span-2 bg-[#0F2942] text-white p-7 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-lg bg-red-600 flex items-center justify-center shadow-md shrink-0">
                <Shield className="w-6 h-6 text-white" />
              </div>
              <div>
                <div className="font-bold text-base tracking-wide">THANH TRA SỐ</div>
                <div className="text-xs text-slate-300">Phân hệ Phòng 1 (Tổng hợp)</div>
              </div>
            </div>

            <div className="pt-2 space-y-2">
              <h1 className="text-lg font-semibold leading-snug">
                Hệ thống Tham mưu, Tổng hợp & Quản trị Rủi ro Thanh tra CAND
              </h1>
              <p className="text-xs text-slate-300 leading-relaxed">
                Phân quyền chặt chẽ theo 3 vai trò nghiệp vụ: <strong>Cán bộ thanh tra</strong>,{' '}
                <strong>Lãnh đạo phòng</strong> và <strong>Quản trị viên (Admin)</strong> theo định hướng chuyển đổi số Nghị quyết 32-NQ/TW.
              </p>
            </div>
          </div>

          <div className="mt-8 pt-4 border-t border-white/15 space-y-2 text-[11px] text-slate-300">
            <div className="font-semibold text-white">Tài khoản Demo mặc định:</div>
            <div className="grid grid-cols-1 gap-1 font-mono">
              <div>• Cán bộ: canbo / 123</div>
              <div>• Lãnh đạo: lanhdao / 123</div>
              <div>• Admin: admin / 123</div>
            </div>
          </div>
        </div>

        {/* Cột đăng nhập bên phải */}
        <div className="lg:col-span-3 p-7 sm:p-8 flex flex-col justify-between space-y-6">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Đăng nhập Hệ thống</h2>
            <p className="text-xs text-slate-500 mt-1">
              Xác thực tài khoản để truy cập phân hệ theo đúng thẩm quyền được cấp.
            </p>

            {error && (
              <div className="mt-4 p-3 rounded-[4px] bg-red-50 border border-red-200 flex items-center gap-2 text-xs text-red-800">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Tên đăng nhập
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Nhập canbo, lanhdao hoặc admin..."
                    className="w-full pl-9 pr-3 py-2 text-sm border border-[#dadce0] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/30 focus:border-[#0F2942]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Mật khẩu
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Nhập mật khẩu (mặc định: 123)"
                    className="w-full pl-9 pr-10 py-2 text-sm border border-[#dadce0] rounded-[4px] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/30 focus:border-[#0F2942]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    aria-label="Hiện/ẩn mật khẩu"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <Button type="submit" variant="primary" size="lg" className="w-full">
                Đăng nhập
              </Button>
            </form>
          </div>

          {/* Đăng nhập nhanh theo phân quyền */}
          <div className="pt-5 border-t border-slate-200">
            <div className="text-xs font-semibold text-slate-700 mb-2.5">
              Truy cập nhanh theo vai trò (Demo 1-Click):
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {QUICK_ACCOUNTS.map((acc) => {
                const Icon = acc.icon;
                return (
                  <Button
                    key={acc.role}
                    variant={acc.variant}
                    size="sm"
                    hasLeadingIcon
                    onClick={() => handleQuickLogin(acc.role)}
                    title={acc.desc}
                    className="w-full"
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    {acc.label}
                  </Button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
