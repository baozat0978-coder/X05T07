import React, { createContext, useContext, useState, useEffect } from 'react';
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

function inferCategory(actionText = '') {
  const t = actionText.toLowerCase();
  if (t.includes('kế hoạch') || t.includes('kh-')) return 'planning';
  if (t.includes('báo cáo') || t.includes('kiểm chứng') || t.includes('xuất')) return 'reporting';
  if (t.includes('kết luận') || t.includes('đôn đốc') || t.includes('kl-')) return 'conclusion';
  if (t.includes('đăng nhập') || t.includes('đăng xuất') || t.includes('pki') || t.includes('2fa')) return 'auth';
  return 'admin';
}

const FONT_SIZE_MAP = {
  sm: '14.5px',
  md: '16px',
  lg: '18px',
};

function loadSavedAccessibility() {
  try {
    const raw = localStorage.getItem('x05-accessibility');
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        fontScale: FONT_SIZE_MAP[parsed.fontScale] ? parsed.fontScale : 'md',
        highContrast: Boolean(parsed.highContrast),
      };
    }
  } catch {
    // ignore storage errors
  }
  return { fontScale: 'md', highContrast: false };
}

/**
 * Provides authentication, PKI/2FA simulation, role-based permissions, accessibility settings,
 * and shared operational state across views.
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
    requirePkiSign: true,
  });
  const [accessibility, setAccessibility] = useState(loadSavedAccessibility);

  useEffect(() => {
    const root = document.documentElement;
    root.style.fontSize = FONT_SIZE_MAP[accessibility.fontScale] || '16px';
    root.classList.toggle('high-contrast', accessibility.highContrast);
    try {
      localStorage.setItem('x05-accessibility', JSON.stringify(accessibility));
    } catch {
      // ignore storage errors
    }
  }, [accessibility]);

  const setFontScale = (scale) => {
    if (!FONT_SIZE_MAP[scale]) return;
    setAccessibility((prev) => ({ ...prev, fontScale: scale }));
  };

  const toggleHighContrast = () => {
    setAccessibility((prev) => ({ ...prev, highContrast: !prev.highContrast }));
  };

  const addLog = (action, actor = currentUser, meta = {}) => {
    const roleId = actor?.role || 'system';
    const roleLabel = actor ? ROLES[actor.role]?.shortLabel : 'Hệ thống';
    const userLabel = actor ? `${actor.fullName} (${roleLabel})` : 'Hệ thống';
    const entry = {
      id: `LOG-${String(Date.now()).slice(-6)}`,
      time: formatNow(),
      user: userLabel,
      role: roleId,
      category: meta.category || inferCategory(action),
      targetCode: meta.targetCode || '',
      action,
      detail: meta.detail || '',
      signedByPki: Boolean(meta.signedByPki),
      sigHash: meta.sigHash || '',
    };
    setAuditLogs((prev) => [entry, ...prev]);
  };

  const login = (username, password, options = {}) => {
    const found = users.find(
      (u) => u.username.toLowerCase() === username.trim().toLowerCase() && u.password === password
    );
    if (!found) {
      return { ok: false, error: 'Tên đăng nhập hoặc mật khẩu không chính xác.' };
    }
    if (!found.active) {
      return { ok: false, error: 'Tài khoản này đang bị tạm khóa bởi Quản trị viên.' };
    }
    const authMethod = options.use2FA ? 'Tài khoản + OTP 2FA' : 'Tài khoản nội bộ';
    const updatedUser = { ...found, lastLogin: formatNow(), authMethod };
    setUsers((prev) => prev.map((u) => (u.id === found.id ? updatedUser : u)));
    setCurrentUser(updatedUser);
    addLog(`Đăng nhập hệ thống (${ROLES[found.role].label})`, updatedUser, {
      category: 'auth',
      targetCode: found.username.toUpperCase(),
      detail: `Phương thức xác thực: ${authMethod}.`,
    });
    return { ok: true };
  };

  const loginWithPki = (role, pin) => {
    if (pin.trim() !== '123456') {
      return { ok: false, error: 'Mã PIN PKI Token không chính xác (mã PIN demo: 123456).' };
    }
    const found = users.find((u) => u.role === role && u.active);
    if (!found) {
      return { ok: false, error: `Không tìm thấy chứng thư số hoạt động cho vai trò ${ROLES[role]?.label}.` };
    }
    const updatedUser = {
      ...found,
      lastLogin: formatNow(),
      authMethod: 'PKI Token (VGCA)',
    };
    setUsers((prev) => prev.map((u) => (u.id === found.id ? updatedUser : u)));
    setCurrentUser(updatedUser);
    addLog(`Đăng nhập bằng PKI Token Ban Cơ yếu (${ROLES[found.role].label})`, updatedUser, {
      category: 'auth',
      targetCode: found.pkiSerial || 'VGCA-X05',
      detail: `Chứng thư số ${found.pkiSerial || 'VGCA-X05'} đã xác thực hợp lệ qua cổng USB PKI Token.`,
      signedByPki: true,
      sigHash: 'VGCA-AUTH-OK',
    });
    return { ok: true };
  };

  const quickLogin = (role) => {
    const found = users.find((u) => u.role === role && u.active);
    if (!found) {
      return { ok: false, error: `Không có tài khoản ${ROLES[role]?.label} đang hoạt động.` };
    }
    const updatedUser = { ...found, lastLogin: formatNow(), authMethod: 'Đăng nhập nhanh (Demo)' };
    setUsers((prev) => prev.map((u) => (u.id === found.id ? updatedUser : u)));
    setCurrentUser(updatedUser);
    addLog(`Đăng nhập nhanh (${ROLES[found.role].label})`, updatedUser, {
      category: 'auth',
      targetCode: found.username.toUpperCase(),
      detail: 'Phiên đăng nhập nhanh chế độ trình diễn hệ thống.',
    });
    return { ok: true };
  };

  const logout = () => {
    if (currentUser) {
      addLog('Đăng xuất khỏi hệ thống', currentUser, {
        category: 'auth',
        targetCode: currentUser.username.toUpperCase(),
        detail: `Kết thúc phiên làm việc (${currentUser.authMethod || 'Tài khoản nội bộ'}).`,
      });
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
        loginWithPki,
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
        accessibility,
        setFontScale,
        toggleHighContrast,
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
