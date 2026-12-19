export const ROLES = {
  inspector: {
    id: 'inspector',
    label: 'Cán bộ thanh tra',
    shortLabel: 'Cán bộ TT',
    badgeClass: 'bg-brand-soft text-brand-ink border-brand-border',
    description: 'Tham mưu kế hoạch, tổng hợp số liệu, kiểm chứng báo cáo và gửi đôn đốc.',
  },
  leader: {
    id: 'leader',
    label: 'Lãnh đạo phòng',
    shortLabel: 'Lãnh đạo',
    badgeClass: 'bg-warning-soft text-warning-ink border-warning-border',
    description: 'Phê duyệt kế hoạch thanh tra, ký phát hành báo cáo và xác nhận hoàn thành kết luận.',
  },
  admin: {
    id: 'admin',
    label: 'Quản trị hệ thống (Admin)',
    shortLabel: 'Admin',
    badgeClass: 'bg-success-soft text-success-ink border-success-border',
    description: 'Quản lý tài khoản, phân quyền truy cập (RBAC), cấu hình cảnh báo và giám sát nhật ký.',
  },
};

// Precomputed salted SHA-256 hash for the local demo accounts (not plaintext).
// shortcut: replace with backend auth API before production deployment.
const DEMO_PASSWORD_HASH =
  'sha256_44c72174e87753a4bda68351a70bb5744baae540f3dc99b7b4ec8d57ee462ba2';

export const initialUsers = [
  {
    id: 'USR-01',
    username: 'canbo',
    passwordHash: DEMO_PASSWORD_HASH,
    fullName: 'Thiếu tá Nguyễn Văn An',
    title: 'Cán bộ tổng hợp — Phòng 1',
    unit: 'Phòng 1 (Tổng hợp) / Thanh tra Bộ',
    role: 'inspector',
    active: true,
    isOnline: true,
    currentActivity: 'Đang rà soát đôn đốc KL-101',
    lastLogin: '17/12/2026 08:15',
  },
  {
    id: 'USR-02',
    username: 'lanhdao',
    passwordHash: DEMO_PASSWORD_HASH,
    fullName: 'Thượng tá Trần Minh Đức',
    title: 'Trưởng phòng 1',
    unit: 'Phòng 1 (Tổng hợp) / Thanh tra Bộ',
    role: 'leader',
    active: true,
    isOnline: true,
    currentActivity: 'Đang duyệt kế hoạch & báo cáo tuần',
    lastLogin: '17/12/2026 08:05',
  },
  {
    id: 'USR-03',
    username: 'admin',
    passwordHash: DEMO_PASSWORD_HASH,
    fullName: 'Đại úy Lê Hoàng Nam',
    title: 'Quản trị viên Hệ thống',
    unit: 'Tổ CNTT & Chuyển đổi số',
    role: 'admin',
    active: true,
    isOnline: true,
    currentActivity: 'Giám sát hệ thống & phân quyền',
    lastLogin: '17/12/2026 07:50',
  },
  {
    id: 'USR-04',
    username: 'phophong',
    passwordHash: DEMO_PASSWORD_HASH,
    fullName: 'Thượng tá Hoàng Văn Hải',
    title: 'Phó Trưởng phòng 1',
    unit: 'Phòng 1 (Tổng hợp) / Thanh tra Bộ',
    role: 'leader',
    active: true,
    isOnline: true,
    currentActivity: 'Chỉ đạo điều phối lịch kiểm tra',
    lastLogin: '17/12/2026 08:30',
  },
  {
    id: 'USR-05',
    username: 'thuky',
    passwordHash: DEMO_PASSWORD_HASH,
    fullName: 'Đại úy Phạm Thu Hà',
    title: 'Cán bộ Tổ Thư ký — Phòng 1',
    unit: 'Tổ Thư ký / Phòng 1',
    role: 'inspector',
    active: true,
    isOnline: false,
    currentActivity: 'Ngoại tuyến • Ca trực trước',
    lastLogin: '16/12/2026 17:40',
  },
];

export const PERMISSION_MATRIX = [
  {
    feature: 'Xem Điều hành & Cảnh báo rủi ro (Risk Radar)',
    inspector: true,
    leader: true,
    admin: true,
  },
  {
    feature: 'Đề xuất / Lập kế hoạch thanh tra & kiểm tra chồng chéo',
    inspector: true,
    leader: true,
    admin: true,
  },
  {
    feature: 'Phê duyệt / Yêu cầu chỉnh sửa kế hoạch thanh tra',
    inspector: false,
    leader: true,
    admin: false,
  },
  {
    feature: 'Tổng hợp báo cáo & Kiểm chứng số liệu gốc',
    inspector: true,
    leader: true,
    admin: true,
  },
  {
    feature: 'Ký duyệt phát hành Báo cáo Tuần',
    inspector: false,
    leader: true,
    admin: false,
  },
  {
    feature: 'Gửi văn bản đôn đốc đơn vị thực hiện kết luận',
    inspector: true,
    leader: true,
    admin: false,
  },
  {
    feature: 'Xác nhận hoàn thành 100% kiến nghị hậu thanh tra',
    inspector: false,
    leader: true,
    admin: false,
  },
  {
    feature: 'Phân công & điều chỉnh lịch trực ban tuần',
    inspector: false,
    leader: true,
    admin: false,
  },
  {
    feature: 'Thêm / sửa danh mục đơn vị theo dõi',
    inspector: false,
    leader: true,
    admin: false,
  },
  {
    feature: 'Quản lý tài khoản, phân quyền & cấu hình hệ thống',
    inspector: false,
    leader: false,
    admin: true,
  },
  {
    feature: 'Giám sát Nhật ký hệ thống (Audit Log)',
    inspector: false,
    leader: false,
    admin: true,
  },
];

export const initialAuditLogs = [
  {
    time: '05/12/2026 16:45',
    user: 'Thiếu tá Nguyễn Văn An (Cán bộ TT)',
    action: 'Kiểm tra chồng chéo kế hoạch KH-2026-02',
  },
  {
    time: '05/12/2026 15:10',
    user: 'Thượng tá Trần Minh Đức (Lãnh đạo)',
    action: 'Phê duyệt tổng hợp báo cáo Tuần 49/2026',
  },
  {
    time: '05/12/2026 11:20',
    user: 'Thiếu tá Nguyễn Văn An (Cán bộ TT)',
    action: 'Gửi thông báo đôn đốc KL-101 tới Công an tỉnh M',
  },
  {
    time: '05/12/2026 09:00',
    user: 'Đại úy Lê Hoàng Nam (Admin)',
    action: 'Cập nhật ma trận phân quyền RBAC cho Phòng 1',
  },
];
