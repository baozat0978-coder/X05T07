import React, { useState } from 'react';
import { Building2, Plus, Pencil, Check, X, AlertCircle } from 'lucide-react';
import { useApp } from '../../context/AuthContext';
import { Button, IconButton } from './Button';
import { OverlayPortal } from './OverlayPortal';

/**
 * Leader-only modal for adding or renaming monitored inspection units.
 * Renaming cascades automatically to linked plans, petitions, and conclusions.
 */
export default function TargetUnitsManagerModal({ open, onClose }) {
  const {
    targetUnits,
    addTargetUnit,
    renameTargetUnit,
    plans,
    petitions,
    conclusions,
    permissions,
  } = useApp();

  const [newName, setNewName] = useState('');
  const [editingUnit, setEditingUnit] = useState(null);
  const [editValue, setEditValue] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [busy, setBusy] = useState(false);

  if (!permissions.canManageUnits) return null;

  const handleAdd = async (e) => {
    e.preventDefault();
    setFeedback(null);
    setBusy(true);
    try {
      const res = await addTargetUnit(newName);
      if (!res.ok) {
        setFeedback({ type: 'error', text: res.error });
        return;
      }
      setNewName('');
      setFeedback({ type: 'success', text: 'Đã thêm đơn vị mới vào danh mục.' });
    } finally {
      setBusy(false);
    }
  };

  const handleStartEdit = (unit) => {
    setFeedback(null);
    setEditingUnit(unit);
    setEditValue(unit);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingUnit) return;
    setFeedback(null);
    setBusy(true);
    try {
      const res = await renameTargetUnit(editingUnit, editValue);
      if (!res.ok) {
        setFeedback({ type: 'error', text: res.error });
        return;
      }
      setEditingUnit(null);
      setEditValue('');
      setFeedback({ type: 'success', text: 'Đã cập nhật tên đơn vị đồng bộ toàn hệ thống.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <OverlayPortal open={open} onClose={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="units-manager-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-2xl bg-surface border border-line shadow-2xl overflow-hidden animate-modal max-h-[90vh] flex flex-col"
      >
        <div className="px-5 py-4 border-b border-line-subtle flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-brand-soft border border-brand-border text-brand-ink flex items-center justify-center shrink-0">
              <Building2 className="w-4 h-4" aria-hidden="true" />
            </span>
            <h3 id="units-manager-title" className="text-base font-bold text-ink truncate">
              Quản lý Đơn vị theo dõi
            </h3>
          </div>
          <IconButton onClick={onClose} aria-label="Đóng quản lý đơn vị" className="text-ink-muted hover:text-ink">
            <X className="w-4 h-4" aria-hidden="true" />
          </IconButton>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {/* Add new unit */}
          <form onSubmit={handleAdd} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => {
                setNewName(e.target.value);
                if (feedback) setFeedback(null);
              }}
              placeholder="Nhập tên đơn vị mới (VD: Công an tỉnh H)..."
              aria-label="Tên đơn vị mới"
              className="flex-1 h-9.5 px-3 text-xs bg-surface-subtle border border-line-strong rounded-lg text-ink placeholder:text-ink-muted focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
            />
            <Button type="submit" variant="primary" size="md" hasLeadingIcon disabled={busy}>
              <Plus className="w-4 h-4" aria-hidden="true" />
              Thêm đơn vị
            </Button>
          </form>

          {feedback && (
            <div
              role="status"
              className={`px-3.5 py-2.5 rounded-xl border text-xs font-medium flex items-center gap-2 ${
                feedback.type === 'error'
                  ? 'bg-danger-soft border-danger-border text-danger-strong'
                  : 'bg-success-soft border-success-border text-success-ink'
              }`}
            >
              {feedback.type === 'error' ? (
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          {/* Unit list */}
          <div className="rounded-xl border border-line divide-y divide-line-subtle overflow-hidden">
            {targetUnits.map((unit) => {
              const isEditing = editingUnit === unit;
              const planCount = plans.filter((p) => p.targetUnit === unit).length;
              const petitionCount = petitions.filter((p) => p.targetUnit === unit).length;
              const conclusionCount = conclusions.filter((c) => c.targetUnit === unit).length;

              return (
                <div key={unit} className="px-4 py-3 bg-surface hover:bg-surface-subtle transition-colors">
                  {isEditing ? (
                    <form onSubmit={handleSaveEdit} className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        aria-label={`Sửa tên ${unit}`}
                        autoFocus
                        className="flex-1 min-w-[180px] h-8.5 px-2.5 text-xs bg-surface border border-brand rounded-lg text-ink focus:outline-none focus:ring-2 focus:ring-brand/25"
                      />
                      <Button type="submit" variant="primary" size="sm" hasLeadingIcon disabled={busy}>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        Lưu
                      </Button>
                      <Button
                        variant="outlined"
                        size="sm"
                        onClick={() => {
                          setEditingUnit(null);
                          setEditValue('');
                        }}
                      >
                        Hủy
                      </Button>
                    </form>
                  ) : (
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-xs font-semibold text-ink truncate">{unit}</div>
                        <div className="text-[11px] text-ink-muted tabular-nums">
                          {planCount} kế hoạch • {petitionCount} đơn thư • {conclusionCount} kết luận
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleStartEdit(unit)}
                        className="h-8 px-2.5 rounded-lg border border-line bg-surface hover:bg-surface-muted text-ink-secondary hover:text-ink text-xs font-medium inline-flex items-center gap-1.5 transition cursor-pointer shrink-0"
                      >
                        <Pencil className="w-3 h-3" aria-hidden="true" />
                        Sửa
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </OverlayPortal>
  );
}
