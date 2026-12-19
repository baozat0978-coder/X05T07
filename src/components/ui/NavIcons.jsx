import React, { useId } from 'react';
import {
  LayoutGrid,
  Megaphone,
  Scale,
  CalendarRange,
  PieChart,
  ShieldCheck,
  BookOpen,
  UserCog,
  History,
} from 'lucide-react';
import logoThanhTra from '../../assets/logo-thanhtra.png';

/**
 * Distinct, high-contrast navigation icons using unique outer silhouettes
 * so every module on the sidebar is immediately recognizable at 20px.
 */

/**
 * Official Vietnam Ministry of Public Security Inspectorate emblem (Biểu trưng Thanh tra Bộ Công an).
 */
export function ThanhTraEmblemLogo({ className = 'w-8 h-10' }) {
  return (
    <img
      src={logoThanhTra}
      alt="Biểu trưng Thanh tra Bộ Công an"
      draggable={false}
      className={`${className} object-contain select-none drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)]`}
    />
  );
}

/* 1. Điều hành — 4-tile command dashboard grid */
export function CommandRadarIcon({ className = 'w-5 h-5', active = false }) {
  return <LayoutGrid className={className} strokeWidth={active ? 2.1 : 1.75} aria-hidden="true" />;
}

/* 2. Bảng tin Phòng 1 — Announcement dispatch megaphone */
export function BulletinDispatchIcon({ className = 'w-5 h-5', active = false }) {
  return <Megaphone className={className} strokeWidth={active ? 2.1 : 1.75} aria-hidden="true" />;
}

/* 3. Đơn thư KNTC — Balance scales of justice */
export function PetitionsIcon({ className = 'w-5 h-5', active = false }) {
  return <Scale className={className} strokeWidth={active ? 2.1 : 1.75} aria-hidden="true" />;
}

/* 4. Kế hoạch — Inspection schedule calendar range */
export function ScheduleGridIcon({ className = 'w-5 h-5', active = false }) {
  return <CalendarRange className={className} strokeWidth={active ? 2.1 : 1.75} aria-hidden="true" />;
}

/* 5. Báo cáo tuần — Split analytics pie chart */
export function ReportLedgerIcon({ className = 'w-5 h-5', active = false }) {
  return <PieChart className={className} strokeWidth={active ? 2.1 : 1.75} aria-hidden="true" />;
}

/* 6. Đôn đốc kết luận — Shield verification seal */
export function SealVerifyIcon({ className = 'w-5 h-5', active = false }) {
  return <ShieldCheck className={className} strokeWidth={active ? 2.1 : 1.75} aria-hidden="true" />;
}

/* 7. Thư viện số — Open two-page library volume */
export function ArchiveVaultIcon({ className = 'w-5 h-5', active = false }) {
  return <BookOpen className={className} strokeWidth={active ? 2.1 : 1.75} aria-hidden="true" />;
}

/* 8. Quản trị — Officer role & access gear */
export function AccessMatrixIcon({ className = 'w-5 h-5', active = false }) {
  return <UserCog className={className} strokeWidth={active ? 2.1 : 1.75} aria-hidden="true" />;
}

/* 9. Nhật ký hệ thống — Append-only timeline history */
export function AuditLogIcon({ className = 'w-5 h-5', active = false }) {
  return <History className={className} strokeWidth={active ? 2.1 : 1.75} aria-hidden="true" />;
}

/* Bespoke Duotone KPI Card Icons for DashboardView */
export function KpiConclusionSealIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 2.5L14.5 4.4L17.6 4.5L18.7 7.4L21 9.5L20.1 12.5L21 15.5L18.7 17.6L17.6 20.5L14.5 20.6L12 22.5L9.5 20.6L6.4 20.5L5.3 17.6L3 15.5L3.9 12.5L3 9.5L5.3 7.4L6.4 4.5L9.5 4.4L12 2.5Z"
        fill="currentColor"
        fillOpacity="0.2"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinejoin="round"
      />
      <path
        d="M8.6 12.6L11 15L15.8 9.8"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function KpiRecoveryPulseIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M3.5 18.5H20.5"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
      />
      <path
        d="M4.5 15.5L9.5 10.5L13 13.5L19.5 6.5V15.5H4.5Z"
        fill="currentColor"
        fillOpacity="0.2"
      />
      <path
        d="M4.5 15.5L9.5 10.5L13 13.5L19.5 6.5M19.5 6.5H15.25M19.5 6.5V10.75"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function KpiTeamsDeployIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect
        x="3"
        y="7.5"
        width="18"
        height="13"
        rx="2.75"
        fill="currentColor"
        fillOpacity="0.18"
        stroke="currentColor"
        strokeWidth="1.65"
      />
      <path
        d="M8.5 7.5V5.25C8.5 4.28 9.28 3.5 10.25 3.5H13.75C14.72 3.5 15.5 4.28 15.5 5.25V7.5"
        stroke="currentColor"
        strokeWidth="1.65"
      />
      <path
        d="M3 12.75H9.5M14.5 12.75H21"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeOpacity="0.7"
      />
      <rect x="9.5" y="11" width="5" height="3.5" rx="1" fill="currentColor" />
    </svg>
  );
}

export function KpiAlertBeaconIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 3.25L21 19.25H3L12 3.25Z"
        fill="currentColor"
        fillOpacity="0.2"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="M12 9.5V13.75"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="12" cy="16.75" r="1.15" fill="currentColor" />
    </svg>
  );
}

/**
 * Embossed/watermarked shield, sword, and five-point star motif inspired by
 * the Vietnam Ministry of Public Security Inspectorate emblem.
 */
export function InspectorateWatermark({ className = 'w-56 h-72' }) {
  return (
    <svg viewBox="0 0 200 248" fill="none" className={className} aria-hidden="true">
      {/* Outer pointed shield */}
      <path
        d="M100 10L184 42C182 128 155 198 100 236C45 198 18 128 16 42L100 10Z"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinejoin="round"
        fill="currentColor"
        fillOpacity="0.06"
      />
      {/* Inner shield rim */}
      <path
        d="M100 24L170 51C168 125 145 186 100 220C55 186 32 125 30 51L100 24Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
        strokeOpacity="0.7"
      />
      {/* Subtle stylized laurel arcs */}
      <path
        d="M42 92C40 144 62 184 92 204"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeOpacity="0.45"
        strokeDasharray="6 7"
      />
      <path
        d="M158 92C160 144 138 184 108 204"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeOpacity="0.45"
        strokeDasharray="6 7"
      />
      {/* Centered upright sword blade */}
      <path
        d="M100 32L108 54L106 164H94L92 54L100 32Z"
        fill="currentColor"
        fillOpacity="0.22"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M100 36V162" stroke="currentColor" strokeWidth="1.4" strokeOpacity="0.65" />
      {/* Sword crossguard */}
      <path
        d="M72 164H128L122 174H78L72 164Z"
        fill="currentColor"
        fillOpacity="0.28"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Sword hilt & pommel */}
      <rect
        x="95"
        y="174"
        width="10"
        height="26"
        rx="2"
        fill="currentColor"
        fillOpacity="0.24"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path
        d="M95 181H105M95 188H105M95 195H105"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeOpacity="0.7"
      />
      <circle cx="100" cy="206" r="6" fill="currentColor" fillOpacity="0.28" stroke="currentColor" strokeWidth="1.8" />
      {/* Five-point star centered on the sword */}
      <path
        d="M100 66L107.6 89.4H132.2L112.3 103.8L119.9 127.2L100 112.8L80.1 127.2L87.7 103.8L67.8 89.4H92.4L100 66Z"
        fill="currentColor"
        fillOpacity="0.34"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Full-height topographic contour background layer for the command sidebar.
 * Creates layered territorial depth without grid lines or visual clutter.
 */
export function SidebarTopographyLayer({ className = 'w-full h-full' }) {
  const uid = useId().replace(/:/g, '');
  const maskId = `topo-fade-${uid}`;

  return (
    <svg
      viewBox="0 0 260 800"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={maskId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="white" stopOpacity="0.18" />
          <stop offset="32%" stopColor="white" stopOpacity="0.52" />
          <stop offset="72%" stopColor="white" stopOpacity="1" />
          <stop offset="100%" stopColor="white" stopOpacity="0.45" />
        </linearGradient>
        <mask id={`${maskId}-m`}>
          <rect width="260" height="800" fill={`url(#${maskId})`} />
        </mask>
      </defs>

      <g mask={`url(#${maskId}-m)`}>
        {/* Gentle upper-left territorial contours */}
        <path
          d="M-30 90C35 125 62 195 145 215C210 230 250 185 285 150"
          stroke="currentColor"
          strokeWidth="1"
          strokeOpacity="0.45"
        />
        <path
          d="M-30 140C45 170 72 248 165 262C232 272 260 235 285 205"
          stroke="currentColor"
          strokeWidth="1"
          strokeOpacity="0.38"
        />
        <path
          d="M-30 205C50 235 90 315 190 312C248 310 268 282 290 258"
          stroke="currentColor"
          strokeWidth="1"
          strokeOpacity="0.32"
        />

        {/* Primary lower-right command elevation ridge with soft layered plateaus */}
        <path
          d="M-20 445C42 405 98 370 168 386C228 400 268 446 290 505V810H-20V445Z"
          fill="currentColor"
          fillOpacity="0.06"
        />
        <path
          d="M-20 445C42 405 98 370 168 386C228 400 268 446 290 505"
          stroke="currentColor"
          strokeWidth="1.15"
          strokeOpacity="0.55"
        />
        <path
          d="M-20 505C45 462 108 422 178 440C234 454 265 505 285 568"
          stroke="currentColor"
          strokeWidth="1.1"
          strokeOpacity="0.65"
        />
        <path
          d="M12 566C68 518 122 478 186 496C236 510 258 564 262 618C266 672 224 725 162 734C102 742 35 712 4 662C-18 625 -18 592 12 566Z"
          fill="currentColor"
          fillOpacity="0.075"
          stroke="currentColor"
          strokeWidth="1.15"
          strokeOpacity="0.72"
        />
        <path
          d="M52 578C96 540 142 512 188 528C228 542 242 584 240 626C238 666 202 700 156 704C108 708 60 678 44 638C34 612 36 592 52 578Z"
          fill="currentColor"
          fillOpacity="0.08"
          stroke="currentColor"
          strokeWidth="1.15"
          strokeOpacity="0.8"
        />
        <path
          d="M92 590C122 564 156 546 190 560C218 572 224 602 218 630C212 658 184 676 150 674C116 672 86 648 80 620C76 606 82 598 92 590Z"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeOpacity="0.9"
        />
        <path
          d="M128 604C146 590 168 584 186 594C200 602 200 622 190 636C180 648 160 652 142 646C124 640 116 616 128 604Z"
          fill="currentColor"
          fillOpacity="0.14"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeOpacity="0.95"
        />

        {/* Secondary subtle bottom ridge contour */}
        <path
          d="M-25 718C32 742 86 768 158 764C222 760 256 732 288 706"
          stroke="currentColor"
          strokeWidth="1"
          strokeOpacity="0.48"
          strokeDasharray="4 5"
        />

        {/* Quiet survey registration ticks at peak center & upper ridge */}
        <path
          d="M160 614V624M155 619H165"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeLinecap="round"
          strokeOpacity="0.85"
        />
        <path
          d="M158 381V389M154 385H162"
          stroke="currentColor"
          strokeWidth="1.1"
          strokeLinecap="round"
          strokeOpacity="0.6"
        />
      </g>
    </svg>
  );
}

/**
 * Option 4: Flowing Silk Signal Ribbons background layer for the command sidebar.
 * Renders smoothly interpolated cubic curves suggesting continuous operational data flow.
 */
export function SidebarRibbonLayer({ className = 'w-full h-full' }) {
  const uid = useId().replace(/:/g, '');
  const maskId = `ribbon-fade-${uid}`;
  const washId = `ribbon-wash-${uid}`;

  // Interpolated harmonic wave family for silky 3D ribbon twist
  const strandOffsets = [-54, -42, -30, -18, -6, 6, 18, 30, 42, 54, 66];

  return (
    <svg
      viewBox="0 0 260 800"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={maskId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="white" stopOpacity="0.16" />
          <stop offset="30%" stopColor="white" stopOpacity="0.48" />
          <stop offset="72%" stopColor="white" stopOpacity="1" />
          <stop offset="100%" stopColor="white" stopOpacity="0.4" />
        </linearGradient>
        <linearGradient id={washId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.14" />
          <stop offset="60%" stopColor="currentColor" stopOpacity="0.06" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
        <mask id={`${maskId}-m`}>
          <rect width="260" height="800" fill={`url(#${maskId})`} />
        </mask>
      </defs>

      <g mask={`url(#${maskId}-m)`}>
        {/* Translucent ribbon sheet fold */}
        <path
          d="M-30 640C42 545 102 585 162 495C216 414 240 432 290 365V510C236 566 196 555 142 634C82 722 24 686 -30 765Z"
          fill={`url(#${washId})`}
        />

        {/* 11 silky wave strands creating braided depth */}
        {strandOffsets.map((dy, idx) => {
          const twist = Math.sin(idx * 0.48) * 28;
          const distFromCenter = Math.abs(idx - 5);
          const opacity = Math.max(0.22, 0.88 - distFromCenter * 0.12);
          const d = `M-30 ${650 + dy}C${44 + twist * 0.5} ${552 + dy * 0.78} ${105 - twist * 0.4} ${
            586 - dy * 0.42
          } ${164} ${498 - dy * 0.58}C${212 + twist * 0.35} ${426 - dy * 0.72} ${248} ${
            442 + dy * 0.28
          } 290 ${374 + dy * 0.65}`;

          return (
            <path
              key={dy}
              d={d}
              stroke="currentColor"
              strokeWidth={idx === 5 ? '1.35' : '1'}
              strokeOpacity={opacity.toFixed(2)}
            />
          );
        })}

        {/* Upper secondary whisper wave behind nav items */}
        <path
          d="M-20 265C45 215 110 245 178 190C224 152 252 162 285 130"
          stroke="currentColor"
          strokeWidth="1"
          strokeOpacity="0.34"
        />
        <path
          d="M-20 282C48 232 114 260 182 206C226 170 254 178 285 148"
          stroke="currentColor"
          strokeWidth="1"
          strokeOpacity="0.24"
        />

        {/* Subtle signal nodes riding the central crest */}
        <circle cx="164" cy="498" r="2.5" fill="currentColor" fillOpacity="0.9" />
        <circle cx="164" cy="498" r="7" stroke="currentColor" strokeWidth="1" strokeOpacity="0.35" />
        <circle cx="72" cy="576" r="2" fill="currentColor" fillOpacity="0.7" />
        <circle cx="222" cy="436" r="2" fill="currentColor" fillOpacity="0.75" />
      </g>
    </svg>
  );
}

/**
 * Wide landscape Silk Signal Ribbons layer matching SidebarRibbonLayer for executive banners.
 */
export function BannerRibbonLayer({ className = 'w-full h-full' }) {
  const uid = useId().replace(/:/g, '');
  const maskId = `banner-ribbon-fade-${uid}`;
  const washId = `banner-ribbon-wash-${uid}`;
  const strandOffsets = [-42, -32, -22, -12, -3, 6, 15, 25, 35, 45];

  return (
    <svg
      viewBox="0 0 1200 280"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={maskId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="white" stopOpacity="0.06" />
          <stop offset="35%" stopColor="white" stopOpacity="0.24" />
          <stop offset="72%" stopColor="white" stopOpacity="0.92" />
          <stop offset="100%" stopColor="white" stopOpacity="0.65" />
        </linearGradient>
        <linearGradient id={washId} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.04" />
          <stop offset="55%" stopColor="currentColor" stopOpacity="0.12" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0.03" />
        </linearGradient>
        <mask id={`${maskId}-m`}>
          <rect width="1200" height="280" fill={`url(#${maskId})`} />
        </mask>
      </defs>

      <g mask={`url(#${maskId}-m)`}>
        <path
          d="M-40 250C240 205 460 115 720 155C940 188 1060 72 1240 35V295H-40Z"
          fill={`url(#${washId})`}
        />

        {strandOffsets.map((dy, idx) => {
          const twist = Math.sin(idx * 0.5) * 18;
          const dist = Math.abs(idx - 4.5);
          const opacity = Math.max(0.2, 0.85 - dist * 0.12);
          const d = `M-40 ${236 + dy}C${260 + twist * 2} ${202 + dy * 0.7} ${490 - twist} ${
            108 - dy * 0.5
          } ${745} ${148 - dy * 0.4}C${950 + twist} ${180 - dy * 0.65} ${1080} ${
            76 + dy * 0.35
          } 1240 ${42 + dy * 0.55}`;
          return (
            <path
              key={dy}
              d={d}
              stroke="currentColor"
              strokeWidth={idx === 4 || idx === 5 ? '1.3' : '1'}
              strokeOpacity={opacity.toFixed(2)}
            />
          );
        })}

        {/* Quiet radar/telemetry signal nodes on the right half */}
        <circle cx="965" cy="134" r="2.5" fill="currentColor" fillOpacity="0.88" />
        <circle cx="965" cy="134" r="7.5" stroke="currentColor" strokeWidth="1" strokeOpacity="0.32" />
        <circle cx="745" cy="148" r="2" fill="currentColor" fillOpacity="0.72" />
        <circle cx="1115" cy="72" r="2" fill="currentColor" fillOpacity="0.78" />
      </g>
    </svg>
  );
}
