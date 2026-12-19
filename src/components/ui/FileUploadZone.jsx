import React, { useRef, useState } from 'react';
import { Upload, FileText, X } from 'lucide-react';

export function formatFileSize(bytes = 0) {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
}

export function detectFileType(fileName = '') {
  const ext = fileName.split('.').pop()?.toLowerCase() || '';
  if (ext === 'pdf') return 'PDF';
  if (ext === 'doc' || ext === 'docx') return 'DOCX';
  if (ext === 'xls' || ext === 'xlsx' || ext === 'csv') return 'XLSX';
  return ext ? ext.toUpperCase() : 'PDF';
}

/**
 * Triggers a download for an actual uploaded Blob/File URL, or falls back to simulated text export.
 */
export function downloadDocOrSimulated(fileUrl, fileName, buildFallbackText) {
  if (fileUrl) {
    const a = document.createElement('a');
    a.href = fileUrl;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return;
  }

  const blob = new Blob([buildFallbackText()], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${fileName}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Click-to-browse and drag-and-drop file upload dropzone.
 */
export function FileUploadZone({
  file,
  onFileChange,
  accept = '.pdf,.doc,.docx,.xls,.xlsx,.txt,image/*',
  hint = 'Hỗ trợ PDF, DOCX, XLSX, hình ảnh',
}) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const handleFiles = (fileList) => {
    const picked = fileList?.[0];
    if (picked) {
      onFileChange(picked);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    handleFiles(e.dataTransfer.files);
  };

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = '';
        }}
      />

      {file ? (
        <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border border-brand/30 bg-brand-soft/60">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-brand text-white flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-ink truncate">{file.name}</div>
              <div className="font-mono text-[11px] text-ink-muted">
                {detectFileType(file.name)} • {formatFileSize(file.size)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-brand-ink hover:bg-surface border border-transparent hover:border-line transition cursor-pointer"
            >
              Đổi tệp
            </button>
            <button
              type="button"
              onClick={() => onFileChange(null)}
              aria-label="Xóa tệp đã chọn"
              className="w-7 h-7 rounded-lg flex items-center justify-center text-ink-muted hover:text-danger-strong hover:bg-danger-soft transition cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ) : (
        <div
          role="button"
          tabIndex={0}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={`rounded-xl border border-dashed px-4 py-4 flex items-center gap-3.5 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35 ${
            dragging
              ? 'border-brand bg-brand-soft'
              : 'border-line-strong bg-surface-subtle hover:border-brand/70 hover:bg-surface'
          }`}
        >
          <div className="w-9 h-9 rounded-lg bg-surface border border-line text-brand-ink flex items-center justify-center shrink-0 shadow-2xs">
            <Upload className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-ink">
              Chọn tệp tải lên hoặc kéo thả vào đây
            </div>
            <div className="text-[11px] text-ink-muted mt-0.5">{hint}</div>
          </div>
        </div>
      )}
    </div>
  );
}
