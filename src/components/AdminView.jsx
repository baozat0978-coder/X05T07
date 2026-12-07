import React, { useState } from 'react';
import {
  Users,
  UserPlus,
  ShieldCheck,
  Lock,
  Unlock,
  Check,
  X,
  SlidersHorizontal,
} from 'lucide-react';
import { useApp } from '../context/AuthContext';
import { ROLES, PERMISSION_MATRIX } from '../data/authData';
import { Button } from './ui/Button';

export default function AdminView() {
  const {
    users,
    setUsers,
    currentUser,
    addLog,
    systemConfig,
    setSystemConfig,
  } = useApp();

  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [title, setTitle] = useState('Cán bộ Thanh tra — Phòng 1');
  const [role, setRole] = useState('inspector');
  const [formMsg, setFormMsg] = useState('');

  const handleAddUser = (e) => {
    e.preventDefault();
    const cleanUser = username.trim().toLowerCase();
    if (!cleanUser || !fullName.trim()) return;
    if (users.some((u) => u.username.toLowerCase() === cleanUser)) {
      setFormMsg('Tên đăng nhập đã tồn tại.');
      return;
    }
    const newUser = {
      id: `USR-0${users.length + 1}`,
      username: cleanUser,
      password: '123',
      fullName: fullName.trim(),
      title: title.trim() || ROLES[role].label,
      unit: 'Phòng 1 (Tổng hợp) / Thanh tra Bộ',
      role,
      active: true,
      lastLogin: 'Chưa đăng nhập',
    };
    setUsers((prev) => [...prev, newUser]);
    addLog(`Tạo tài khoản mới "${cleanUser}" với vai trò ${ROLES[role].label}`);
    setUsername('');
    setFullName('');
    setFormMsg(`Đã tạo tài khoản "${cleanUser}" (mật khẩu mặc định: 123).`);
  };

  const handleRoleChange = (userId, newRole) => {
    const target = users.find((u) => u.id === userId);
    if (!target || target.role === newRole) return;
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u))
    );
    addLog(`Đổi phân quyền của ${target.fullName} sang ${ROLES[newRole].label}`);
  };

  const handleToggleActive = (userId) => {
    const target = users.find((u) => u.id === userId);
    if (!target || target.id === currentUser?.id) return;
    const nextActive = !target.active;
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, active: nextActive } : u))
    );
    addLog(`${nextActive ? 'Mở khóa' : 'Khóa'} tài khoản "${target.username}"`);
  };

  return (
    <div className="space-y-6">
      {/* Tạo tài khoản mới */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <UserPlus className="w-5 h-5 text-[#0F2942]" />
          <h3 className="text-base font-semibold text-slate-900">
            Cấp tài khoản & Phân quyền Người dùng (Admin)
          </h3>
        </div>

        <form onSubmit={handleAddUser} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Tên đăng nhập
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="VD: canbo2"
              className="w-full px-3 py-2 text-sm border border-[#dadce0] rounded-[4px]"
            />
          </div>
          <div className="lg:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Họ tên & Cấp bậc
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="VD: Đại úy Phạm Quốc Bảo"
              className="w-full px-3 py-2 text-sm border border-[#dadce0] rounded-[4px]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Phân quyền
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#dadce0] rounded-[4px] bg-white"
            >
              <option value="inspector">Cán bộ thanh tra</option>
              <option value="leader">Lãnh đạo phòng</option>
              <option value="admin">Admin hệ thống</option>
            </select>
          </div>
          <div className="flex items-end">
            <Button type="submit" variant="primary" size="md" hasLeadingIcon className="w-full">
              <UserPlus className="w-4 h-4" />
              Thêm tài khoản
            </Button>
          </div>
        </form>

        {formMsg && (
          <div className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-[4px]">
            {formMsg}
          </div>
        )}
      </div>

      {/* Danh sách tài khoản */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-[#0F2942]" />
            <h3 className="text-base font-semibold text-slate-900">
              Danh sách Tài khoản Hệ thống ({users.length})
            </h3>
          </div>
          <span className="text-xs text-slate-500">Mật khẩu mặc định demo: 123</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
                <th className="py-3 px-4">Tài khoản</th>
                <th className="py-3 px-4">Họ tên & Chức danh</th>
                <th className="py-3 px-4">Vai trò phân quyền</th>
                <th className="py-3 px-4">Đăng nhập gần nhất</th>
                <th className="py-3 px-4 text-center">Trạng thái</th>
                <th className="py-3 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {users.map((u) => {
                const isSelf = u.id === currentUser?.id;
                const roleInfo = ROLES[u.role];
                return (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-700">
                      {u.username}
                      {isSelf && (
                        <span className="ml-1.5 px-1.5 py-0.5 rounded bg-slate-200 text-[10px] font-sans">
                          Bạn
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">{u.fullName}</div>
                      <div className="text-xs text-slate-500">{u.title}</div>
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={u.role}
                        disabled={isSelf}
                        onChange={(e) => handleRoleChange(u.id, e.target.value)}
                        className={`px-2.5 py-1 text-xs font-medium rounded-[4px] border ${roleInfo.badgeClass} disabled:opacity-70`}
                      >
                        <option value="inspector">Cán bộ thanh tra</option>
                        <option value="leader">Lãnh đạo phòng</option>
                        <option value="admin">Quản trị (Admin)</option>
                      </select>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500">{u.lastLogin}</td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                          u.active
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-red-50 text-red-800 border-red-200'
                        }`}
                      >
                        {u.active ? 'Hoạt động' : 'Đang khóa'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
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
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#0F2942]" />
            <h3 className="text-base font-semibold text-slate-900">
              Ma trận Phân quyền Chức năng (RBAC)
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 font-semibold text-slate-600 border-b border-slate-200">
                  <th className="py-2.5 px-4">Chức năng nghiệp vụ</th>
                  <th className="py-2.5 px-3 text-center">Cán bộ TT</th>
                  <th className="py-2.5 px-3 text-center">Lãnh đạo</th>
                  <th className="py-2.5 px-3 text-center">Admin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {PERMISSION_MATRIX.map((row, idx) => (
                  <tr key={idx}>
                    <td className="py-2.5 px-4 text-slate-800 font-medium">{row.feature}</td>
                    {['inspector', 'leader', 'admin'].map((k) => (
                      <td key={k} className="py-2.5 px-3 text-center">
                        {row[k] ? (
                          <Check className="w-4 h-4 text-emerald-600 mx-auto" />
                        ) : (
                          <X className="w-4 h-4 text-slate-300 mx-auto" />
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-5 h-5 text-[#0F2942]" />
            <h3 className="text-base font-semibold text-slate-900">Cấu hình Hệ thống</h3>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-medium text-slate-700 mb-1">
                Ngưỡng cảnh báo Rủi ro Cao (điểm): <strong>{systemConfig.riskHighThreshold}</strong>
              </label>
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
                className="w-full accent-[#0F2942]"
              />
            </div>

            <label className="flex items-start gap-2.5 pt-2 cursor-pointer">
              <input
                type="checkbox"
                checked={systemConfig.requireLeaderApproval}
                onChange={(e) =>
                  setSystemConfig((prev) => ({
                    ...prev,
                    requireLeaderApproval: e.target.checked,
                  }))
                }
                className="mt-0.5 accent-[#0F2942]"
              />
              <span className="text-slate-700">
                Bắt buộc <strong>Lãnh đạo phòng</strong> phê duyệt kế hoạch do Cán bộ đề xuất
              </span>
            </label>

            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={systemConfig.requireHumanVerification}
                onChange={(e) =>
                  setSystemConfig((prev) => ({
                    ...prev,
                    requireHumanVerification: e.target.checked,
                  }))
                }
                className="mt-0.5 accent-[#0F2942]"
              />
              <span className="text-slate-700">
                Bắt buộc kiểm chứng số liệu gốc trước khi Lãnh đạo ký phát hành báo cáo (NQ 32-NQ/TW)
              </span>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
