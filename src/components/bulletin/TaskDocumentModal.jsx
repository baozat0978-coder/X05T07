import React, { useState } from 'react';
import { Paperclip, Download, X, MessageSquare, Send, Trash2 } from 'lucide-react';
import { Button, IconButton } from '../ui/Button';
import { OverlayPortal } from '../ui/OverlayPortal';

/**
 * Modal displaying a bulletin task's attached official document, downloadable files,
 * internal comments, priority move control, and delete action.
 */
export default function TaskDocumentModal({
  task,
  onClose,
  onDownloadAttachment,
  onAddComment,
  onChangePriority,
  onDeleteTask,
}) {
  const [commentText, setCommentText] = useState('');

  const handleSubmitComment = (e) => {
    e.preventDefault();
    const clean = commentText.trim();
    if (!clean || !task) return;
    onAddComment?.(task.id, clean);
    setCommentText('');
  };

  const comments = task?.comments || [];

  return (
    <OverlayPortal open={Boolean(task)} onClose={onClose}>
      {task && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="task-doc-title"
          className="bg-surface rounded-xl border border-line shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden animate-modal"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="emerald-gradient-surface text-white px-4 py-3.5 sm:px-6 sm:py-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] uppercase tracking-wider text-emerald-200/85 font-semibold">
                Công văn / Văn bản đính kèm • {task.id}
              </div>
              <h3 id="task-doc-title" className="text-sm sm:text-base font-bold text-white break-words mt-0.5">
                {task.document.code}
              </h3>
              <p className="text-xs text-slate-300 mt-0.5">
                {task.document.issuer} • {task.document.issueDate}
              </p>
            </div>
            <IconButton
              onClick={onClose}
              aria-label="Đóng"
              className="text-white/80 hover:text-white hover:bg-white/15 shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </IconButton>
          </div>

          <div className="p-4 sm:p-6 overflow-y-auto space-y-4 sm:space-y-5 text-sm">
            <div className="rounded-lg bg-surface-subtle border border-line p-4 space-y-2 text-xs">
              <div className="font-semibold text-ink">{task.document.abstract}</div>
              <div className="text-ink-secondary pt-1 space-y-1">
                <div>
                  Chủ trì: <strong className="text-ink">{task.leadUnit}</strong> • Phối hợp:{' '}
                  {task.coordinatingUnits}
                </div>
                <div>
                  Thực hiện: <strong className="text-ink">{task.assignee}</strong>
                  {task.assigneePosition ? ` (${task.assigneePosition})` : ''}
                </div>
                {task.supervisor && (
                  <div className="text-brand-ink font-medium">
                    Lãnh đạo phụ trách: <strong>{task.supervisor}</strong> ({task.supervisorRole})
                  </div>
                )}
              </div>
            </div>

            <p className="text-[13px] text-ink-secondary leading-relaxed">{task.document.summary}</p>

            <div className="space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Tệp đính kèm ({task.document.attachments.length})
              </div>
              {task.document.attachments.map((file, idx) => (
                <div
                  key={`${file.name}-${idx}`}
                  className="flex flex-col min-[420px]:flex-row min-[420px]:items-center justify-between gap-2.5 sm:gap-3 p-3 rounded-lg border border-line bg-surface-subtle"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Paperclip className="w-4 h-4 text-ink-muted shrink-0" aria-hidden="true" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-ink truncate">
                        {file.name}
                      </div>
                      <div className="text-[11px] text-ink-muted">
                        {file.type} • {file.size}
                      </div>
                    </div>
                  </div>
                  <Button
                    variant="outlined"
                    size="sm"
                    hasLeadingIcon
                    className="self-end min-[420px]:self-auto shrink-0"
                    onClick={() => onDownloadAttachment(task.document, file)}
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    Tải
                  </Button>
                </div>
              ))}
            </div>

            {/* Điều chuyển mức ưu tiên (hỗ trợ bàn phím thay cho kéo thả thuần chuột) */}
            {onChangePriority && (
              <div className="pt-3 border-t border-line-subtle flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-ink-secondary">Mức ưu tiên:</span>
                <div className="flex flex-wrap gap-1.5">
                  {['Khẩn', 'Quan trọng', 'Định kỳ'].map((p) => (
                    <button
                      key={p}
                      type="button"
                      aria-pressed={task.priority === p}
                      onClick={() => onChangePriority(task.id, p)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium border transition cursor-pointer ${
                        task.priority === p
                          ? 'bg-brand text-white border-brand font-semibold'
                          : 'bg-surface border-line text-ink-secondary hover:border-line-strong'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Trao đổi / Bình luận nội bộ */}
            {onAddComment && (
              <div className="pt-3 border-t border-line-subtle space-y-3">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-brand-ink" aria-hidden="true" />
                  Trao đổi nội bộ ({comments.length})
                </div>

                {comments.length > 0 && (
                  <ul className="space-y-2 max-h-40 overflow-y-auto pr-1">
                    {comments.map((cm) => (
                      <li key={cm.id} className="rounded-lg bg-surface-subtle border border-line px-3 py-2 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-ink">{cm.author}</span>
                          <span className="font-mono text-[10.5px] text-ink-muted">{cm.time}</span>
                        </div>
                        <p className="text-ink-secondary mt-1 leading-relaxed">{cm.text}</p>
                      </li>
                    ))}
                  </ul>
                )}

                <form onSubmit={handleSubmitComment} className="flex gap-2">
                  <input
                    type="text"
                    aria-label="Nội dung bình luận nội bộ"
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="Ghi ý kiến chỉ đạo hoặc cập nhật nhanh..."
                    className="flex-1 h-9 px-3 text-xs bg-surface border border-line-strong rounded-lg text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/25"
                  />
                  <Button type="submit" size="sm" variant="primary" hasLeadingIcon disabled={!commentText.trim()}>
                    <Send className="w-3.5 h-3.5" aria-hidden="true" />
                    Gửi
                  </Button>
                </form>
              </div>
            )}
          </div>

          <div className="px-4 py-3 sm:px-6 sm:py-3.5 bg-surface-subtle border-t border-line-subtle flex flex-wrap items-center justify-between gap-2">
            {onDeleteTask ? (
              <Button
                variant="danger"
                size="sm"
                hasLeadingIcon
                onClick={() => onDeleteTask(task)}
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                Xóa đầu việc
              </Button>
            ) : (
              <span />
            )}
            <Button variant="primary" size="md" onClick={onClose}>
              Đóng
            </Button>
          </div>
        </div>
      )}
    </OverlayPortal>
  );
}
