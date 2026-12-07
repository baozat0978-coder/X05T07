export const ROLES = {
  inspector: {
    id: 'inspector',
    label: 'Cán bộ thanh tra',
    shortLabel: 'Cán bộ TT',
    badgeClass: 'bg-blue-50 text-blue-800 border-blue-200',
    description: 'Tham mưu kế hoạch, tổng hợp số liệu, kiểm chứng báo cáo và gửi đôn đốc.',
  },
  leader: {
    id: 'leader',
    label: 'Lãnh đạo phòng',
    shortLabel: 'Lãnh đạo',
    badgeClass: 'bg-amber-50 text-amber-900 border-amber-300',
    description: 'Phê duyệt kế hoạch thanh tra, ký phát hành báo cáo và xác nhận hoàn thành kết luận.',
  },
  admin: {
    id: 'admin',
    label: 'Quản trị hệ thống (Admin)',
    shortLabel: 'Admin',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    description: 'Quản lý tài khoản, phân quyền truy cập (RBAC), cấu hình cảnh báo và giám sát nhật ký.',
  },
};

export const initialUsers = [
  {
    id: 'USR-01',
    username: 'canbo',
    password: '123',
    fullName: 'Thiếu tá Nguyễn Văn An',
    title: 'Cán bộ Thanh tra — Phòng 1',
    unit: 'Phòng 1 (Tổng hợp) / Thanh tra Bộ',
    role: 'inspector',
    active: true,
    lastLogin: '05/12/2026 17:10',
  },
  {
    id: 'USR-02',
    username: 'lanhdao',
    password: '123',
    fullName: 'Thượng tá Trần Minh Đức',
    title: 'Trưởng phòng 1',
    unit: 'Phòng 1 (Tổng hợp) / Thanh tra Bộ',
    role: 'leader',
    active: true,
    lastLogin: '05/12/2026 16:45',
  },
  {
    id: 'USR-03',
    username: 'admin',
    password: '123',
    fullName: 'Đại úy Lê Hoàng Nam',
    title: 'Quản trị viên Hệ thống',
    unit: 'Tổ CNTT & Chuyển đổi số',
    role: 'admin',
    active: true,
    lastLogin: '05/12/2026 17:25',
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
    feature: 'Quản lý tài khoản, phân quyền & cấu hình hệ thống',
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
