import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { initialUsers, initialAuditLogs, ROLES } from '../data/authData';
import {
  initialPlans,
  initialConclusions,
  initialBulletinTasks,
  initialLibraryDocs,
  dutyRosterWeek,
  DEFAULT_TARGET_UNITS,
} from '../data/mockData';
import { initialPetitions } from '../data/petitionsData';
import { formatDateTime, formatViDate } from '../utils/date';
import { verifyPassword } from '../utils/auth';
import { apiClient } from '../services/api';

const STORAGE_KEY = 'thanhtraso_state_v1';
const THEME_STORAGE_KEY = 'thanhtraso_theme';

function loadInitialTheme() {
  try {
    const saved = globalThis.localStorage?.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
    if (globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches) return 'dark';
  } catch {
    // Ignore
  }
  return 'light';
}

const DEFAULT_SYSTEM_CONFIG = {
  riskHighThreshold: 75,
  requireLeaderApproval: true,
  requireHumanVerification: true,
};

function loadPersistedState() {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed;
  } catch {
    return null;
  }
}

function stripSessionBlobs(docs) {
  return docs.map((d) => (d.fileUrl?.startsWith('blob:') ? { ...d, fileUrl: null } : d));
}

function stripTaskBlobs(tasks) {
  return tasks.map((t) => ({
    ...t,
    document: {
      ...t.document,
      attachments: (t.document?.attachments || []).map((a) =>
        a.fileUrl?.startsWith('blob:') ? { ...a, fileUrl: null } : a
      ),
    },
  }));
}

const AppContext = createContext(null);

/**
 * Provides authentication, role-based permissions, localStorage persistence,
 * and shared operational state across views.
 */
export function AppProvider({ children }) {
  const initialRef = useRef(null);
  if (initialRef.current === null) {
    initialRef.current = loadPersistedState();
  }
  const saved = initialRef.current;

  const [users, setUsers] = useState(() =>
    Array.isArray(saved?.users) && saved.users.length > 0 ? saved.users : initialUsers
  );
  const [currentUser, setCurrentUser] = useState(null);
  const [plans, setPlans] = useState(() =>
    Array.isArray(saved?.plans) ? saved.plans : initialPlans
  );
  const [conclusions, setConclusions] = useState(() =>
    Array.isArray(saved?.conclusions) ? saved.conclusions : initialConclusions
  );
  const [bulletinTasks, setBulletinTasks] = useState(() =>
    Array.isArray(saved?.bulletinTasks) ? saved.bulletinTasks : initialBulletinTasks
  );
  const [libraryDocs, setLibraryDocs] = useState(() =>
    Array.isArray(saved?.libraryDocs) ? saved.libraryDocs : initialLibraryDocs
  );
  const [auditLogs, setAuditLogs] = useState(() =>
    Array.isArray(saved?.auditLogs) ? saved.auditLogs : initialAuditLogs
  );
  const [dutyRoster, setDutyRoster] = useState(() =>
    Array.isArray(saved?.dutyRoster) && saved.dutyRoster.length > 0 ? saved.dutyRoster : dutyRosterWeek
  );
  const [targetUnits, setTargetUnits] = useState(() =>
    Array.isArray(saved?.targetUnits) && saved.targetUnits.length > 0
      ? saved.targetUnits
      : DEFAULT_TARGET_UNITS
  );
  const [petitions, setPetitions] = useState(() =>
    Array.isArray(saved?.petitions) ? saved.petitions : initialPetitions
  );
  const [systemConfig, setSystemConfig] = useState(() =>
    saved?.systemConfig ? { ...DEFAULT_SYSTEM_CONFIG, ...saved.systemConfig } : DEFAULT_SYSTEM_CONFIG
  );
  const [theme, setTheme] = useState(loadInitialTheme);
  const [scopeMode, setScopeMode] = useState('all'); // 'all' | 'mine'
  const [apiMode, setApiMode] = useState('local'); // 'http' | 'local'
  const [backendMeta, setBackendMeta] = useState(null);

  const hydrateFromServerState = useCallback((snapshot) => {
    if (!snapshot) return;
    if (Array.isArray(snapshot.users) && snapshot.users.length > 0) setUsers(snapshot.users);
    if (Array.isArray(snapshot.plans)) setPlans(snapshot.plans);
    if (Array.isArray(snapshot.petitions)) setPetitions(snapshot.petitions);
    if (Array.isArray(snapshot.conclusions)) setConclusions(snapshot.conclusions);
    if (Array.isArray(snapshot.bulletinTasks)) setBulletinTasks(snapshot.bulletinTasks);
    if (Array.isArray(snapshot.libraryDocs)) setLibraryDocs(snapshot.libraryDocs);
    if (Array.isArray(snapshot.dutyRoster) && snapshot.dutyRoster.length > 0) setDutyRoster(snapshot.dutyRoster);
    if (Array.isArray(snapshot.targetUnits) && snapshot.targetUnits.length > 0) {
      setTargetUnits(snapshot.targetUnits);
    }
    if (Array.isArray(snapshot.auditLogs)) setAuditLogs(snapshot.auditLogs);
    if (snapshot.systemConfig) setSystemConfig({ ...DEFAULT_SYSTEM_CONFIG, ...snapshot.systemConfig });
    if (snapshot.backendMeta) setBackendMeta(snapshot.backendMeta);
  }, []);

  // Probe live Mức 3 Backend API on mount and restore HttpOnly cookie session if present
  useEffect(() => {
    let active = true;
    (async () => {
      const health = await apiClient.checkHealth();
      if (!active || !health.ok) return;
      setApiMode('http');
      setBackendMeta({
        engine: health.storage || 'sqlite-wal',
        auditCount: health.auditCount || 0,
      });
      const stateRes = await apiClient.fetchState();
      if (!active || !stateRes.ok || !stateRes.user) return;
      setCurrentUser(stateRes.user);
      hydrateFromServerState(stateRes.data);
    })();
    return () => {
      active = false;
    };
  }, [hydrateFromServerState]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      globalThis.localStorage?.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  // Track uploaded object URLs so they can be revoked cleanly on reset or tab close.
  const blobUrlsRef = useRef(new Set());

  const registerBlobUrl = useCallback((url) => {
    if (url && typeof url === 'string' && url.startsWith('blob:')) {
      blobUrlsRef.current.add(url);
    }
  }, []);

  const revokeAllBlobUrls = useCallback(() => {
    blobUrlsRef.current.forEach((url) => {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // Ignore already-revoked URLs
      }
    });
    blobUrlsRef.current.clear();
  }, []);

  useEffect(() => {
    window.addEventListener('beforeunload', revokeAllBlobUrls);
    return () => {
      window.removeEventListener('beforeunload', revokeAllBlobUrls);
    };
  }, [revokeAllBlobUrls]);

  // Persist operational state to localStorage so F5 does not lose changes.
  // shortcut: local demo persistence only — swap with backend API before production use.
  useEffect(() => {
    try {
      const payload = {
        users: users.map(({ password: _unused, ...safeUser }) => safeUser),
        plans,
        conclusions,
        bulletinTasks: stripTaskBlobs(bulletinTasks),
        libraryDocs: stripSessionBlobs(libraryDocs),
        auditLogs: auditLogs.slice(0, 200),
        dutyRoster,
        targetUnits,
        petitions,
        systemConfig,
      };
      globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota or private-browsing storage errors.
    }
  }, [users, plans, conclusions, bulletinTasks, libraryDocs, auditLogs, dutyRoster, targetUnits, petitions, systemConfig]);

  const addLog = useCallback(
    (action, actor = currentUser) => {
      const roleLabel = actor ? ROLES[actor.role]?.shortLabel : 'Hệ thống';
      const userLabel = actor ? `${actor.fullName} (${roleLabel})` : 'Hệ thống';
      setAuditLogs((prev) => [{ time: formatDateTime(), user: userLabel, action }, ...prev]);
    },
    [currentUser]
  );

  const login = async (username, password) => {
    const cleanName = username.trim().toLowerCase();

    if (apiMode === 'http') {
      const res = await apiClient.login(cleanName, password);
      if (!res.networkError) {
        if (!res.ok) {
          return { ok: false, error: res.error || 'Đăng nhập thất bại.' };
        }
        setCurrentUser(res.user);
        const stateRes = await apiClient.fetchState();
        if (stateRes.ok && stateRes.data) {
          hydrateFromServerState(stateRes.data);
        }
        return { ok: true };
      }
      setApiMode('local');
    }

    const found = users.find((u) => u.username.toLowerCase() === cleanName);
    if (!found || !(await verifyPassword(password, found.passwordHash))) {
      return { ok: false, error: 'Tên đăng nhập hoặc mật khẩu không chính xác.' };
    }
    if (!found.active) {
      return { ok: false, error: 'Tài khoản này đang bị tạm khóa bởi Quản trị viên.' };
    }
    const updatedUser = {
      ...found,
      isOnline: true,
      currentActivity: found.currentActivity || 'Đang trực tuyến làm việc',
      lastLogin: formatDateTime(),
    };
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
    if (apiMode === 'http') {
      // Authenticate real demo session with server so HttpOnly cookie & RBAC are active
      apiClient.login(found.username, '123').then(async (res) => {
        if (res.networkError) {
          setApiMode('local');
          return;
        }
        if (res.ok && res.user) {
          setCurrentUser(res.user);
          const stateRes = await apiClient.fetchState();
          if (stateRes.ok && stateRes.data) hydrateFromServerState(stateRes.data);
        }
      });
    }
    const updatedUser = {
      ...found,
      isOnline: true,
      currentActivity: found.currentActivity || 'Đang trực tuyến làm việc',
      lastLogin: formatDateTime(),
    };
    setUsers((prev) => prev.map((u) => (u.id === found.id ? updatedUser : u)));
    setCurrentUser(updatedUser);
    addLog(`Đăng nhập nhanh (${ROLES[found.role].label})`, updatedUser);
    return { ok: true };
  };

  const logout = () => {
    if (apiMode === 'http') {
      apiClient.logout();
    }
    if (currentUser) {
      setUsers((prev) =>
        prev.map((u) =>
          u.id === currentUser.id
            ? { ...u, isOnline: false, currentActivity: 'Đã đăng xuất' }
            : u
        )
      );
      addLog('Đăng xuất khỏi hệ thống', currentUser);
    }
    setCurrentUser(null);
    setScopeMode('all');
  };

  const resetDemoData = () => {
    revokeAllBlobUrls();
    try {
      globalThis.localStorage?.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    setUsers(initialUsers);
    setPlans(initialPlans);
    setConclusions(initialConclusions);
    setBulletinTasks(initialBulletinTasks);
    setLibraryDocs(initialLibraryDocs);
    setDutyRoster(dutyRosterWeek);
    setTargetUnits(DEFAULT_TARGET_UNITS);
    setPetitions(initialPetitions);
    setSystemConfig(DEFAULT_SYSTEM_CONFIG);
    setAuditLogs([
      {
        time: formatDateTime(),
        user: currentUser
          ? `${currentUser.fullName} (${ROLES[currentUser.role]?.shortLabel})`
          : 'Hệ thống',
        action: 'Đặt lại toàn bộ dữ liệu mẫu về mặc định',
      },
      ...initialAuditLogs,
    ]);
  };

  const updateDutyShift = useCallback(
    (dayId, patch) => {
      if (apiMode === 'http') {
        apiClient.updateRosterShift(dayId, patch);
      }
      setDutyRoster((prev) =>
        prev.map((d) =>
          d.id === dayId
            ? {
                ...d,
                ...patch,
                commander: patch.commander ? { ...d.commander, ...patch.commander } : d.commander,
                dutyOfficer: patch.dutyOfficer ? { ...d.dutyOfficer, ...patch.dutyOfficer } : d.dutyOfficer,
              }
            : d
        )
      );
    },
    [apiMode]
  );

  const triggerReminderScan = useCallback(async () => {
    if (apiMode === 'http') {
      const res = await apiClient.runReminders();
      if (res.ok) {
        const stateRes = await apiClient.fetchState();
        if (stateRes.ok && stateRes.data) hydrateFromServerState(stateRes.data);
        return res.result;
      }
    }
    const overdueCount = conclusions.filter((c) => c.status === 'Quá hạn').length;
    const dueSoonCount = conclusions.filter((c) => c.status === 'Sắp đến hạn').length;
    const today = formatViDate(new Date());
    const dispatchedCount = overdueCount + dueSoonCount;
    addLog(`Quét nhắc việc tự động (${today}): ${dispatchedCount} hồ sơ cần đôn đốc`);
    return { dispatchDate: today, dispatchedCount, skippedDuplicates: 0 };
  }, [apiMode, conclusions, addLog, hydrateFromServerState]);

  const signWeeklyReport = useCallback(
    async (period, summary) => {
      if (apiMode === 'http') {
        const res = await apiClient.signReport(period, summary);
        if (res.ok) {
          const stateRes = await apiClient.fetchState();
          if (stateRes.ok && stateRes.data) hydrateFromServerState(stateRes.data);
          return res.signature;
        }
      }
      const signedAt = formatDateTime();
      addLog(`Ký phát hành điện tử "${period}"`);
      return {
        period,
        signedBy: currentUser?.fullName || 'Lãnh đạo Phòng 1',
        signedAt,
        digest: 'local-preview-' + Date.now().toString(16),
      };
    },
    [apiMode, currentUser, addLog, hydrateFromServerState]
  );

  const handoffPlanToConclusion = useCallback(
    (plan) => {
      if (!plan || plan.handedOffToPostInspection) return;
      const due = new Date();
      due.setDate(due.getDate() + 30);
      const nextId = `KL-${101 + conclusions.length}`;
      const newConclusion = {
        id: nextId,
        docNo: `KL-${plan.id}`,
        targetUnit: plan.targetUnit,
        recommendation: `Thực hiện kiến nghị sau kết luận cuộc thanh tra "${plan.title}" (${plan.id}).`,
        deadline: formatViDate(due),
        daysLeft: 30,
        status: 'Sắp đến hạn',
        progress: 10,
        evidence: 'Chờ đơn vị gửi kế hoạch khắc phục bước đầu',
        history: [
          {
            id: `EV-${Date.now()}`,
            time: formatDateTime(),
            actor: currentUser?.fullName || 'Lãnh đạo Phòng 1',
            action: `Chuyển hồ sơ đoàn ${plan.id} sang theo dõi hậu kiểm.`,
          },
        ],
      };
      setConclusions((prev) => [newConclusion, ...prev]);
      setPlans((prev) =>
        prev.map((p) =>
          p.id === plan.id
            ? { ...p, stageIndex: 6, handedOffToPostInspection: nextId }
            : p
        )
      );
      addLog(`Chuyển giao hồ sơ đoàn ${plan.id} sang Đôn đốc kết luận (${nextId})`);
    },
    [conclusions.length, currentUser, addLog]
  );

  const addTargetUnit = useCallback(
    async (rawName) => {
      if (currentUser?.role !== 'leader') {
        return { ok: false, error: 'Chỉ Lãnh đạo phòng mới có quyền thêm đơn vị.' };
      }
      const clean = String(rawName || '').trim();
      if (!clean) {
        return { ok: false, error: 'Vui lòng nhập tên đơn vị.' };
      }
      if (targetUnits.some((u) => u.toLowerCase() === clean.toLowerCase())) {
        return { ok: false, error: `Đơn vị "${clean}" đã tồn tại.` };
      }
      if (apiMode === 'http') {
        const res = await apiClient.addUnit(clean);
        if (!res.networkError && !res.ok) {
          return { ok: false, error: res.error || 'Không thêm được đơn vị.' };
        }
        if (res.ok && Array.isArray(res.units)) {
          setTargetUnits(res.units);
          return { ok: true };
        }
      }
      setTargetUnits((prev) => [...prev, clean]);
      addLog(`Thêm đơn vị theo dõi "${clean}"`);
      return { ok: true };
    },
    [currentUser, targetUnits, apiMode, addLog]
  );

  const renameTargetUnit = useCallback(
    async (oldName, rawNewName) => {
      if (currentUser?.role !== 'leader') {
        return { ok: false, error: 'Chỉ Lãnh đạo phòng mới có quyền sửa đơn vị.' };
      }
      const cleanNew = String(rawNewName || '').trim();
      if (!cleanNew) {
        return { ok: false, error: 'Tên đơn vị mới không được để trống.' };
      }
      if (oldName === cleanNew) {
        return { ok: true };
      }
      if (
        oldName.toLowerCase() !== cleanNew.toLowerCase() &&
        targetUnits.some((u) => u.toLowerCase() === cleanNew.toLowerCase())
      ) {
        return { ok: false, error: `Đơn vị "${cleanNew}" đã tồn tại.` };
      }

      if (apiMode === 'http') {
        const res = await apiClient.renameUnit(oldName, cleanNew);
        if (!res.networkError && !res.ok) {
          return { ok: false, error: res.error || 'Không đổi được tên đơn vị.' };
        }
      }

      setTargetUnits((prev) => prev.map((u) => (u === oldName ? cleanNew : u)));
      setPlans((prev) =>
        prev.map((p) => (p.targetUnit === oldName ? { ...p, targetUnit: cleanNew } : p))
      );
      setPetitions((prev) =>
        prev.map((p) => (p.targetUnit === oldName ? { ...p, targetUnit: cleanNew } : p))
      );
      setConclusions((prev) =>
        prev.map((c) => (c.targetUnit === oldName ? { ...c, targetUnit: cleanNew } : c))
      );
      addLog(`Đổi tên đơn vị "${oldName}" thành "${cleanNew}"`);
      return { ok: true };
    },
    [currentUser, targetUnits, apiMode, addLog]
  );

  const role = currentUser?.role ?? null;
  const permissions = {
    canApprovePlan: role === 'leader',
    canPublishReport: role === 'leader',
    canCompleteConclusion: role === 'leader',
    canManageRoster: role === 'leader',
    canManageUnits: role === 'leader',
    canSendReminder: role === 'inspector' || role === 'leader',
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
        bulletinTasks,
        setBulletinTasks,
        libraryDocs,
        setLibraryDocs,
        auditLogs,
        addLog,
        dutyRoster,
        updateDutyShift,
        targetUnits,
        addTargetUnit,
        renameTargetUnit,
        petitions,
        setPetitions,
        handoffPlanToConclusion,
        theme,
        toggleTheme,
        scopeMode,
        setScopeMode,
        systemConfig,
        setSystemConfig,
        apiMode,
        backendMeta,
        triggerReminderScan,
        signWeeklyReport,
        resetDemoData,
        registerBlobUrl,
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
