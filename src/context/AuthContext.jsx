import React, { createContext, useContext, useState } from 'react';
import { initialUsers, initialAuditLogs, ROLES } from '../data/authData';
import { initialPlans, initialConclusions } from '../data/mockData';

const AppContext = createContext(null);

function formatNow() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()} ${pad(
    now.getHours()
  )}:${pad(now.getMinutes())}`;
}

/**
 * Provides authentication, role-based permissions, and shared operational state across views.
 */
export function AppProvider({ children }) {
  const [users, setUsers] = useState(initialUsers);
  const [currentUser, setCurrentUser] = useState(null);
  const [plans, setPlans] = useState(initialPlans);
  const [conclusions, setConclusions] = useState(initialConclusions);
  const [auditLogs, setAuditLogs] = useState(initialAuditLogs);
  const [systemConfig, setSystemConfig] = useState({
    riskHighThreshold: 75,
    requireLeaderApproval: true,
    requireHumanVerification: true,
  });

  const addLog = (action, actor = currentUser) => {
    const roleLabel = actor ? ROLES[actor.role]?.shortLabel : 'Hệ thống';
    const userLabel = actor ? `${actor.fullName} (${roleLabel})` : 'Hệ thống';
    setAuditLogs((prev) => [{ time: formatNow(), user: userLabel, action }, ...prev]);
  };

  const login = (username, password) => {
    const found = users.find(
      (u) => u.username.toLowerCase() === username.trim().toLowerCase() && u.password === password
    );
    if (!found) {
      return { ok: false, error: 'Tên đăng nhập hoặc mật khẩu không chính xác.' };
    }
    if (!found.active) {
      return { ok: false, error: 'Tài khoản này đang bị tạm khóa bởi Quản trị viên.' };
    }
    const updatedUser = { ...found, lastLogin: formatNow() };
    setUsers((prev) => prev.map((u) => (u.id === found.id ? updatedUser : u)));
    setCurrentUser(updatedUser);
    addLog(`Đăng nhập hệ thống (${ROLES[found.role].label})`, updatedUser);
    return { ok: true };
  };

  const quickLogin = (role) => {
    const found = users.find((u) => u.role === role && u.active);
    if (!found) {
      return { ok: false, error: `Không có tài khoản ${ROLES[role]?.label} đang hoạt động.` };
    }
    const updatedUser = { ...found, lastLogin: formatNow() };
    setUsers((prev) => prev.map((u) => (u.id === found.id ? updatedUser : u)));
    setCurrentUser(updatedUser);
    addLog(`Đăng nhập nhanh (${ROLES[found.role].label})`, updatedUser);
    return { ok: true };
  };

  const logout = () => {
    if (currentUser) {
      addLog('Đăng xuất khỏi hệ thống', currentUser);
    }
    setCurrentUser(null);
  };

  const role = currentUser?.role ?? null;
  const permissions = {
    canApprovePlan: role === 'leader',
    canPublishReport: role === 'leader',
    canCompleteConclusion: role === 'leader',
    canSendReminder: role === 'inspector' || role === 'leader',
    canProposePlan: role === 'inspector' || role === 'leader' || role === 'admin',
    canVerifyReport: role === 'inspector' || role === 'leader' || role === 'admin',
    canManageSystem: role === 'admin',
  };

  return (
    <AppContext.Provider
      value={{
        users,
        setUsers,
        currentUser,
        login,
        quickLogin,
        logout,
        permissions,
        plans,
        setPlans,
        conclusions,
        setConclusions,
        auditLogs,
        addLog,
        systemConfig,
        setSystemConfig,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
