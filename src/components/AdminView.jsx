import React, { useState, useRef } from 'react';
import {
  UserPlus,
  Lock,
  Unlock,
  Check,
  Minus,
  AlertCircle,
  CheckCircle2,
  RotateCcw,
  Server,
  BellRing,
} from 'lucide-react';
import { useApp } from '../context/AuthContext';
import { ROLES, PERMISSION_MATRIX } from '../data/authData';
import { hashPassword } from '../utils/auth';
import { apiClient } from '../services/api';
import { Button } from './ui/Button';
import { useExecutiveEntrance } from '../utils/motion';

const inputCls =
  'w-full h-9 px-3 text-[13px] bg-surface border border-line rounded-xl text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-[#0E6E35]/15 focus:border-[#0E6E35] transition';

const DEFAULT_TITLES = {
  inspector: 'Cán bộ Thanh tra — Phòng 1',
  leader: 'Lãnh đạo — Phòng 1',
  admin: 'Quản trị viên Hệ thống',
};

export default function AdminView() {
  const pageRef = useRef(null);
  useExecutiveEntrance(pageRef, []);
  const {
    users,
    setUsers,
    currentUser,
    addLog,
    systemConfig,
    setSystemConfig,
    resetDemoData,
    apiMode,
    backendMeta,
    triggerReminderScan,
  } = useApp();

  const [reminderNotice, setReminderNotice] = useState(null);

  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('inspector');
  const [feedback, setFeedback] = useState(null); // { type: 'error' | 'success', text: string }
  const [recentUserId, setRecentUserId] = useState(null);

  const usernameRef = useRef(null);
  const fullNameRef = useRef(null);
  const passwordRef = useRef(null);

  const handleAddUser = async (e) => {
    e.preventDefault();
    const cleanUser = username.trim().toLowerCase();
    const cleanName = fullName.trim();
    const cleanPass = password.trim();

    if (!cleanUser) {
      setFeedback({ type: 'error', text: 'Vui lòng nhập Tên đăng nhập trước khi thêm tài khoản.' });
      usernameRef.current?.focus();
      return;
    }
    if (!cleanName) {
      setFeedback({ type: 'error', text: 'Vui lòng nhập Họ tên & Cấp bậc.' });
      fullNameRef.current?.focus();
      return;
    }
    if (cleanPass.length < 3) {
      setFeedback({ type: 'error', text: 'Vui lòng nhập mật khẩu (tối thiểu 3 ký tự).' });
      passwordRef.current?.focus();
      return;
    }
    if (users.some((u) => u.username.toLowerCase() === cleanUser)) {
      setFeedback({ type: 'error', text: `Tên đăng nhập "${cleanUser}" đã tồn tại.` });
      usernameRef.current?.focus();
      return;
    }

    if (apiMode === 'http') {
      const res = await apiClient.createUser({
        username: cleanUser,
        fullName: cleanName,
        password: cleanPass,
        role,
        title: DEFAULT_TITLES[role] || ROLES[role].label,
      });
      if (!res.networkError) {
        if (!res.ok) {
          setFeedback({ type: 'error', text: res.error || 'Không tạo được tài khoản trên máy chủ.' });
          return;
        }
        setUsers((prev) => [res.user, ...prev]);
        setRecentUserId(res.user.id);
        setUsername('');
        setFullName('');
        setPassword('');
        setFeedback({
          type: 'success',
          text: `Đã tạo tài khoản "${cleanUser}" trên máy chủ (băm scrypt).`,
        });
        return;
      }
    }

    const passwordHash = await hashPassword(cleanPass);
    const newId = `USR-${String(users.length + 1).padStart(2, '0')}`;
    const newUser = {
      id: newId,
      username: cleanUser,
      passwordHash,
      fullName: cleanName,
      title: DEFAULT_TITLES[role] || ROLES[role].label,
      unit: 'Phòng 1 (Tổng hợp) / Thanh tra Bộ',
      role,
      active: true,
      isOnline: false,
      currentActivity: 'Mới tạo • Chưa đăng nhập',
      lastLogin: 'Chưa đăng nhập',
    };

    setUsers((prev) => [newUser, ...prev]);
    setRecentUserId(newId);
    addLog(`Tạo tài khoản mới "${cleanUser}" với vai trò ${ROLES[role].label}`);
    setUsername('');
    setFullName('');
    setPassword('');
    setFeedback({
      type: 'success',
      text: `Đã tạo tài khoản "${cleanUser}" (${ROLES[role].label}). Mật khẩu đã được băm bảo mật.`,
    });
  };

  const handleResetDemo = () => {
    if (window.confirm('Đặt lại toàn bộ dữ liệu demo về trạng thái mặc định ban đầu?')) {
      resetDemoData();
      setRecentUserId(null);
      setFeedback({ type: 'success', text: 'Đã đặt lại dữ liệu mẫu về mặc định.' });
    }
  };

  const handleRoleChange = (userId, newRole) => {
    const target = users.find((u) => u.id === userId);
    if (!target || target.role === newRole) return;
    if (apiMode === 'http') apiClient.updateUser(userId, { role: newRole });
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u))
    );
    addLog(`Đổi phân quyền của ${target.fullName} sang ${ROLES[newRole].label}`);
  };

  const handleToggleActive = (userId) => {
    const target = users.find((u) => u.id === userId);
    if (!target || target.id === currentUser?.id) return;
    const nextActive = !target.active;
    if (apiMode === 'http') apiClient.updateUser(userId, { active: nextActive });
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, active: nextActive } : u))
    );
    addLog(`${nextActive ? 'Mở khóa' : 'Khóa'} tài khoản "${target.username}"`);
  };

  const handleRunReminders = async () => {
    const res = await triggerReminderScan();
    setReminderNotice(
      res
        ? `Đã quét ngày ${res.dispatchDate}: phát ${res.dispatchedCount} thông báo nhắc hạn.`
        : 'Đã hoàn tất quét nhắc việc.'
    );
  };

  return (
    <div ref={pageRef} className="space-y-6">
      <div data-gsap="reveal" className="space-y-1">
        <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-brand-ink">
          <span className="w-4 h-[1.5px] bg-brand" aria-hidden="true" />
          Quản trị hệ thống
        </div>
        <h1 className="text-2xl sm:text-[28px] font-bold text-ink tracking-tight leading-tight">
          Quản trị &amp; Phân quyền
        </h1>
      </div>

      {/* Tạo tài khoản mới */}
      <div className="card-elevated rounded-2xl p-4 sm:p-5 space-y-4">
        <form onSubmit={handleAddUser} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3.5">
          <div>
            <label className="block text-xs font-medium text-ink-secondary mb-1">
              Tên đăng nhập *
            </label>
            <input
              ref={usernameRef}
              type="text"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                if (feedback?.type === 'error') setFeedback(null);
              }}
              placeholder="canbo2"
              className={inputCls}
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-2">
            <label className="block text-xs font-medium text-ink-secondary mb-1">
              Họ tên &amp; Cấp bậc *
            </label>
            <input
              ref={fullNameRef}
              type="text"
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                if (feedback?.type === 'error') setFeedback(null);
              }}
              placeholder="Đại úy Phạm Quốc Bảo"
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="admin-new-password" className="block text-xs font-medium text-ink-secondary mb-1">
              Mật khẩu *
            </label>
            <input
              id="admin-new-password"
              ref={passwordRef}
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (feedback?.type === 'error') setFeedback(null);
              }}
              placeholder="Tối thiểu 3 ký tự"
              className={`${inputCls} font-mono`}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-secondary mb-1">Vai trò</label>
            <select value={role} onChange={(e) => setRole(e.target.value)} className={inputCls}>
              <option value="inspector">Cán bộ thanh tra</option>
              <option value="leader">Lãnh đạo phòng</option>
              <option value="admin">Admin hệ thống</option>
            </select>
          </div>
          <div className="flex items-end sm:col-span-2 lg:col-span-1">
            <Button type="submit" variant="primary" size="md" hasLeadingIcon className="w-full">
              <UserPlus className="w-4 h-4" />
              Thêm tài khoản
            </Button>
          </div>
        </form>

        {feedback && (
          <div
            className={`text-xs px-3.5 py-2.5 rounded-xl border font-medium flex items-center gap-2 ${
              feedback.type === 'error'
                ? 'text-danger-strong bg-danger-soft border-danger-border'
                : 'text-success-ink bg-success-soft border-success-border'
            }`}
          >
            {feedback.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-danger-strong shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-success-ink shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}
      </div>

      {/* Danh sách tài khoản */}
      <div className="card-elevated rounded-2xl overflow-hidden">
        <div className="px-4 py-3.5 sm:px-5 sm:py-4 border-b border-line-subtle flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[15px] font-bold text-ink">
            Tài khoản ({users.length})
          </h3>
          <span className="font-mono text-[11px] text-ink-muted">Mật khẩu mẫu: 123 (lưu dạng băm)</span>
        </div>

        {/* Mobile card list */}
        <div className="md:hidden divide-y divide-line-subtle">
          {users.map((u) => {
            const isSelf = u.id === currentUser?.id;
            const isRecent = u.id === recentUserId;
            const roleInfo = ROLES[u.role];
            return (
              <div
                key={u.id}
                className={`p-4 space-y-3 transition-colors ${
                  isRecent ? 'bg-brand-soft' : ''
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-ink">{u.fullName}</div>
                    <div className="text-xs text-ink-muted">{u.title}</div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 font-mono text-xs font-semibold text-ink-secondary">
                      <span>@{u.username}</span>
                      {isSelf && (
                        <span className="px-1.5 py-0.5 rounded bg-surface-muted text-ink-secondary text-[10px] font-sans">
                          Bạn
                        </span>
                      )}
                      {isRecent && !isSelf && (
                        <span className="px-1.5 py-0.5 rounded bg-[#0E6E35] text-white text-[10px] font-sans">
                          Mới
                        </span>
                      )}
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border shrink-0 ${
                      u.active
                        ? 'bg-success-soft text-success-ink border-success-border'
                        : 'bg-danger-soft text-danger-strong border-danger-border'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        u.active ? 'bg-emerald-600' : 'bg-[#B91C1C]'
                      }`}
                    />
                    {u.active ? 'Hoạt động' : 'Đang khóa'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-line-subtle">
                  <select
                    aria-label={`Vai trò của ${u.fullName}`}
                    value={u.role}
                    disabled={isSelf}
                    onChange={(e) => handleRoleChange(u.id, e.target.value)}
                    className={`h-8 px-2.5 text-xs font-medium rounded-lg border cursor-pointer ${roleInfo.badgeClass} disabled:opacity-65`}
                  >
                    <option value="inspector">Cán bộ thanh tra</option>
                    <option value="leader">Lãnh đạo phòng</option>
                    <option value="admin">Quản trị (Admin)</option>
                  </select>

                  <div className="flex items-center gap-2 ml-auto">
                    <span className="font-mono text-[11px] text-ink-muted">{u.lastLogin}</span>
                    <Button
                      variant={u.active ? 'warning-outlined' : 'success'}
                      size="sm"
                      hasLeadingIcon
                      disabled={isSelf}
                      onClick={() => handleToggleActive(u.id)}
                    >
                      {u.active ? (
                        <>
                          <Lock className="w-3.5 h-3.5" />
                          Khóa
                        </>
                      ) : (
                        <>
                          <Unlock className="w-3.5 h-3.5" />
                          Mở khóa
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-subtle text-[11px] font-semibold uppercase tracking-wider text-ink-muted border-b border-line-subtle">
                <th className="py-3 px-5">Tài khoản</th>
                <th className="py-3 px-4">Họ tên</th>
                <th className="py-3 px-4">Vai trò</th>
                <th className="py-3 px-4">Đăng nhập cuối</th>
                <th className="py-3 px-4">Trạng thái</th>
                <th className="py-3 px-5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-subtle text-[13px]">
              {users.map((u) => {
                const isSelf = u.id === currentUser?.id;
                const isRecent = u.id === recentUserId;
                const roleInfo = ROLES[u.role];
                return (
                  <tr
                    key={u.id}
                    className={`transition-colors ${
                      isRecent ? 'bg-brand-soft hover:bg-brand-soft' : 'hover:bg-surface-subtle'
                    }`}
                  >
                    <td className="py-3.5 px-5 font-mono text-xs font-semibold text-ink whitespace-nowrap">
                      {u.username}
                      {isSelf && (
                        <span className="ml-2 px-1.5 py-0.5 rounded bg-surface-muted text-ink-secondary text-[10px] font-sans">
                          Bạn
                        </span>
                      )}
                      {isRecent && !isSelf && (
                        <span className="ml-2 px-1.5 py-0.5 rounded bg-[#0E6E35] text-white text-[10px] font-sans">
                          Mới
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-ink">{u.fullName}</div>
                      <div className="text-xs text-ink-muted">{u.title}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        aria-label={`Vai trò của ${u.fullName}`}
                        value={u.role}
                        disabled={isSelf}
                        onChange={(e) => handleRoleChange(u.id, e.target.value)}
                        className={`h-8 px-2.5 text-xs font-medium rounded-lg border cursor-pointer ${roleInfo.badgeClass} disabled:opacity-65`}
                      >
                        <option value="inspector">Cán bộ thanh tra</option>
                        <option value="leader">Lãnh đạo phòng</option>
                        <option value="admin">Quản trị (Admin)</option>
                      </select>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-ink-muted whitespace-nowrap">
                      {u.lastLogin}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                          u.active
                            ? 'bg-success-soft text-success-ink border-success-border'
                            : 'bg-danger-soft text-danger-strong border-danger-border'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            u.active ? 'bg-emerald-600' : 'bg-[#B91C1C]'
                          }`}
                        />
                        {u.active ? 'Hoạt động' : 'Đang khóa'}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <Button
                        variant={u.active ? 'warning-outlined' : 'success'}
                        size="sm"
                        hasLeadingIcon
                        disabled={isSelf}
                        onClick={() => handleToggleActive(u.id)}
                      >
                        {u.active ? (
                          <>
                            <Lock className="w-3.5 h-3.5" />
                            Khóa
                          </>
                        ) : (
                          <>
                            <Unlock className="w-3.5 h-3.5" />
                            Mở khóa
                          </>
                        )}
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Ma trận phân quyền & Cấu hình */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 card-elevated rounded-2xl overflow-hidden min-w-0">
          <div className="px-4 py-3.5 sm:px-5 sm:py-4 border-b border-line-subtle">
            <h3 className="text-[15px] font-bold text-ink">Ma trận Phân quyền (RBAC)</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-surface-subtle text-[11px] font-semibold uppercase tracking-wider text-ink-muted border-b border-line-subtle">
                  <th className="py-3 px-4 sm:px-5">Nghiệp vụ</th>
                  <th className="py-3 px-2.5 sm:px-3 text-center whitespace-nowrap">Cán bộ</th>
                  <th className="py-3 px-2.5 sm:px-3 text-center whitespace-nowrap">Lãnh đạo</th>
                  <th className="py-3 px-2.5 sm:px-3 text-center whitespace-nowrap">Admin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-subtle">
                {PERMISSION_MATRIX.map((row, idx) => (
                  <tr key={idx} className="hover:bg-surface-subtle">
                    <td className="py-3 px-4 sm:px-5 text-ink font-medium">{row.feature}</td>
                    {['inspector', 'leader', 'admin'].map((k) => (
                      <td key={k} className="py-3 px-3 text-center">
                        {row[k] ? (
                          <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-success-soft text-success-ink mx-auto">
                            <Check className="w-3.5 h-3.5" />
                          </span>
                        ) : (
                          <Minus className="w-3.5 h-3.5 text-line-strong mx-auto" />
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card-elevated rounded-2xl p-5 space-y-4">
          <h3 className="text-[15px] font-bold text-ink pb-3 border-b border-line-subtle">
            Cấu hình vận hành
          </h3>

          <div className="space-y-4 text-xs">
            <div className="p-3.5 rounded-xl bg-surface-subtle border border-line space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-medium text-ink-secondary">Ngưỡng Rủi ro Cao</span>
                <span className="font-mono font-bold text-sm text-brand-ink tabular-nums">
                  {systemConfig.riskHighThreshold}
                </span>
              </div>
              <input
                type="range"
                min="60"
                max="90"
                value={systemConfig.riskHighThreshold}
                onChange={(e) =>
                  setSystemConfig((prev) => ({
                    ...prev,
                    riskHighThreshold: Number(e.target.value),
                  }))
                }
                className="w-full accent-[#0E6E35] cursor-pointer"
              />
            </div>

            <label className="flex items-start gap-3 p-3.5 rounded-xl border border-line hover:bg-surface-subtle transition cursor-pointer">
              <input
                type="checkbox"
                checked={systemConfig.requireLeaderApproval}
                onChange={(e) =>
                  setSystemConfig((prev) => ({
                    ...prev,
                    requireLeaderApproval: e.target.checked,
                  }))
                }
                className="mt-0.5 w-4 h-4 accent-[#0E6E35] cursor-pointer"
              />
              <span className="text-ink-secondary leading-relaxed">
                Bắt buộc Lãnh đạo duyệt kế hoạch
              </span>
            </label>

            <label className="flex items-start gap-3 p-3.5 rounded-xl border border-line hover:bg-surface-subtle transition cursor-pointer">
              <input
                type="checkbox"
                checked={systemConfig.requireHumanVerification}
                onChange={(e) =>
                  setSystemConfig((prev) => ({
                    ...prev,
                    requireHumanVerification: e.target.checked,
                  }))
                }
                className="mt-0.5 w-4 h-4 accent-[#0E6E35] cursor-pointer"
              />
              <span className="text-ink-secondary leading-relaxed">
                Bắt buộc kiểm chứng trước khi phát hành báo cáo
              </span>
            </label>

            <div className="pt-3 border-t border-line-subtle space-y-2.5">
              <div className="p-3 rounded-xl bg-surface-subtle border border-line space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                    <Server className="w-3.5 h-3.5 text-brand-ink" aria-hidden="true" />
                    {apiMode === 'http' ? 'API Server đang kết nối' : 'Chế độ Demo cục bộ'}
                  </span>
                  <span
                    className={`w-2 h-2 rounded-full ${
                      apiMode === 'http' ? 'bg-success-dot' : 'bg-warning-dot'
                    }`}
                    aria-hidden="true"
                  />
                </div>
                <div className="text-[11px] text-ink-muted flex flex-wrap gap-x-3 gap-y-1 font-mono">
                  <span>{apiMode === 'http' ? (backendMeta?.engine || 'SQLite WAL') : 'localStorage'}</span>
                  <span>• Audit Append-only</span>
                  <span>• Vault 25MB</span>
                </div>
                <Button
                  variant="outlined"
                  size="sm"
                  hasLeadingIcon
                  onClick={handleRunReminders}
                  className="w-full"
                >
                  <BellRing className="w-3.5 h-3.5" aria-hidden="true" />
                  Quét nhắc việc tự động (07:30)
                </Button>
                {reminderNotice && (
                  <p className="text-[11px] text-success-ink font-medium">{reminderNotice}</p>
                )}
              </div>

              <Button
                variant="outlined"
                size="sm"
                hasLeadingIcon
                onClick={handleResetDemo}
                className="w-full"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Đặt lại dữ liệu mẫu
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
