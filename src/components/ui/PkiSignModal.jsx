import React, { useState, useEffect } from 'react';
import { ShieldCheck, KeyRound, CheckCircle2, AlertCircle, X, Fingerprint, Usb } from 'lucide-react';
import { Button } from './Button';

function buildShortHash(seed) {
  let h = 2166136261;
  const input = `${seed}-${Date.now()}`;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `SHA256:${Math.abs(h).toString(16).toUpperCase().padStart(8, '0')}`;
}

function formatNow() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()} ${pad(
    now.getHours()
  )}:${pad(now.getMinutes())}`;
}

/**
 * Modal mô phỏng ký số bằng PKI Token (Ban Cơ yếu Chính phủ - VGCA) trước các thao tác phê duyệt quan trọng.
 */
export default function PkiSignModal({
  open,
  title,
  documentLabel,
  signer,
  onCancel,
  onConfirm,
}) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [signing, setSigning] = useState(false);

  useEffect(() => {
    if (!open) {
      setPin('');
      setError('');
      setSigning(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !signing) onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, signing, onCancel]);

  if (!open) return null;

  const certSerial = signer?.pkiSerial || 'VGCA-X05-2026-008492';

  const handleSign = (e) => {
    e.preventDefault();
    setError('');
    if (pin.trim() !== '123456') {
      setError('Mã PIN PKI Token chưa chính xác (mã PIN demo: 123456).');
      return;
    }
    setSigning(true);
    setTimeout(() => {
      const signatureMeta = {
        signer: signer?.fullName || 'Thượng tá Trần Minh Đức',
        serial: certSerial,
        issuer: 'Ban Cơ yếu Chính phủ (VGCA)',
        signedAt: formatNow(),
        hash: buildShortHash(`${documentLabel}-${certSerial}`),
      };
      setSigning(false);
      onConfirm(signatureMeta);
    }, 450);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pki-modal-title"
    >
      <div
        className="fixed inset-0 bg-slate-900/55 backdrop-blur-[2px]"
        onClick={() => !signing && onCancel()}
      />
      <div className="relative z-10 w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header chuẩn đỏ-navy ngành */}
        <div className="bg-[#0F2942] text-white px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-amber-400/20 border border-amber-300/40 flex items-center justify-center shrink-0">
              <KeyRound className="w-5 h-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <h3 id="pki-modal-title" className="text-sm font-bold truncate">
                {title || 'Xác thực Chữ ký số PKI Token'}
              </h3>
              <p className="text-xs text-slate-300 truncate">
                Chứng thư số chuyên dùng — Ban Cơ yếu Chính phủ
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={signing}
            onClick={onCancel}
            className="text-slate-300 hover:text-white p-1 rounded-md cursor-pointer"
            aria-label="Đóng hộp thoại ký số"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSign} className="p-5 space-y-4">
          {/* Trạng thái USB Token */}
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 flex items-start gap-2.5">
            <Usb className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <div className="text-xs text-emerald-900 space-y-0.5">
              <div className="font-semibold flex items-center gap-1.5">
                <span>Đã kết nối thiết bị USB PKI Token (VGCA)</span>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              </div>
              <div className="text-xs text-emerald-800">
                Chủ thể: <strong>{signer?.fullName || 'Lãnh đạo phòng'}</strong> ({signer?.title || 'Phòng 1/X05'})
              </div>
              <div className="text-xs font-mono tabular-nums text-emerald-700">
                Serial: {certSerial} • Hiệu lực đến 31/12/2028
              </div>
            </div>
          </div>

          {/* Nội dung ký */}
          <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-xs">
            <div className="text-slate-500">Văn bản / Thao tác xác nhận ký số:</div>
            <div className="font-semibold text-slate-900 mt-0.5">{documentLabel}</div>
          </div>

          {/* Nhập mã PIN */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="pki-pin-input" className="text-xs font-semibold text-slate-700">
                Mã PIN thiết bị PKI Token
              </label>
              <button
                type="button"
                onClick={() => {
                  setPin('123456');
                  setError('');
                }}
                className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
              >
                Điền nhanh PIN mẫu (123456)
              </button>
            </div>
            <div className="relative">
              <Fingerprint className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="pki-pin-input"
                type="password"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="Nhập mã PIN 6 chữ số (mẫu: 123456)"
                autoFocus
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F2942]/25 focus:border-[#0F2942]"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            <span className="inline-flex items-center gap-1 text-xs text-slate-500">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              Lưu vết vào Audit Log
            </span>
            <div className="flex items-center gap-2">
              <Button variant="outlined" size="md" disabled={signing} onClick={onCancel}>
                Hủy
              </Button>
              <Button type="submit" variant="primary" size="md" hasLeadingIcon disabled={signing}>
                <KeyRound className="w-4 h-4 text-amber-300" />
                {signing ? 'Đang ký số...' : 'Xác nhận ký số'}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
