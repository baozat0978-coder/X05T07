import React, { useState, useMemo, useRef } from 'react';
import {
  Search,
  Plus,
  Eye,
  Download,
  X,
  CheckCircle2,
  RotateCcw,
  AlertCircle,
  ScanText,
} from 'lucide-react';
import { LIBRARY_CATEGORIES } from '../data/mockData';
import { useApp } from '../context/AuthContext';
import { apiClient } from '../services/api';
import { useToast } from '../hooks/useToast';
import { useExecutiveEntrance } from '../utils/motion';
import { Button, IconButton } from './ui/Button';
import { OverlayPortal } from './ui/OverlayPortal';
import {
  FileUploadZone,
  detectFileType,
  formatFileSize,
  downloadDocOrSimulated,
} from './ui/FileUploadZone';

const CATEGORY_LABEL_MAP = LIBRARY_CATEGORIES.reduce((acc, cat) => {
  acc[cat.id] = cat.label;
  return acc;
}, {});

const FILE_TYPE_BADGE = {
  PDF: 'bg-danger-soft text-danger-strong border-danger-border',
  DOCX: 'bg-surface-muted text-ink-secondary border-line',
  XLSX: 'bg-success-soft text-success-ink border-success-border',
};

const inputCls =
  'w-full h-9 px-3 text-[13px] bg-surface border border-line rounded-xl text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-[#0E6E35]/15 focus:border-[#0E6E35] transition';

function triggerSampleDownload(doc) {
  downloadDocOrSimulated(doc.fileUrl, doc.fileName, () =>
    [
      'THƯ VIỆN & KHO LƯU TRỮ SỐ — PHÂN HỆ PHÒNG 1',
      '====================================================================',
      `Tệp: ${doc.fileName} (${doc.fileType} • ${doc.fileSize})`,
      `Số ký hiệu: ${doc.code} • ${doc.issuer} • ${doc.date}`,
      `Tiêu đề: ${doc.title}`,
      '',
      doc.summary,
      '',
      ...(doc.keyPoints?.length ? doc.keyPoints.map((pt, idx) => `${idx + 1}. ${pt}`) : []),
    ].join('\n')
  );
}

/**
 * Clean digital repository for Department 1.
 */
export default function KnowledgeView() {
  const { libraryDocs, setLibraryDocs, addLog, currentUser, registerBlobUrl, apiMode } = useApp();
  const pageRef = useRef(null);
  useExecutiveEntrance(pageRef, []);

  const [activeCategory, setActiveCategory] = useState('all');
  const [yearFilter, setYearFilter] = useState('Tất cả');
  const [query, setQuery] = useState('');

  const [selectedDoc, setSelectedDoc] = useState(null);
  const [showArchiveModal, setShowArchiveModal] = useState(false);
  const [toastMsg, showToast] = useToast(3000);

  const [newCode, setNewCode] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState('legal');
  const [newYear, setNewYear] = useState('2026');
  const [newDate, setNewDate] = useState('07/12/2026');
  const [newIssuer, setNewIssuer] = useState('Thanh tra Bộ (Phòng 1)');
  const [newSummary, setNewSummary] = useState('');
  const [newTags, setNewTags] = useState('Phòng 1, Lưu trữ số');
  const [uploadedFile, setUploadedFile] = useState(null);
  const [newFileName, setNewFileName] = useState('');
  const [newFileType, setNewFileType] = useState('PDF');
  const [formError, setFormError] = useState('');
  const [ocrBusy, setOcrBusy] = useState(false);

  const handleSelectUploadFile = (file) => {
    setUploadedFile(file);
    if (file) {
      setNewFileName(file.name);
      setNewFileType(detectFileType(file.name));
    }
  };

  const handleOcrExtract = async () => {
    if (!uploadedFile) return;
    setOcrBusy(true);
    try {
      if (apiMode === 'http') {
        const res = await apiClient.ocrSuggest(uploadedFile);
        if (res.ok && res.suggestion) {
          if (res.suggestion.suggestedCode) setNewCode(res.suggestion.suggestedCode);
          if (res.suggestion.suggestedIssuer) setNewIssuer(res.suggestion.suggestedIssuer);
          if (res.suggestion.suggestedDate) setNewDate(res.suggestion.suggestedDate);
          if (res.suggestion.suggestedYear) setNewYear(res.suggestion.suggestedYear);
          if (res.suggestion.suggestedTitle && !newTitle.trim()) setNewTitle(res.suggestion.suggestedTitle);
          showToast('Đã trích xuất gợi ý siêu dữ liệu từ tệp.');
          return;
        }
      }
      // Fallback local pattern suggestion when offline
      const codeMatch = uploadedFile.name.match(/([A-Z0-9]{2,5}[-_]\d{1,4})/i);
      if (codeMatch && !newCode.trim()) setNewCode(codeMatch[1].toUpperCase().replace(/_/g, '-'));
      if (!newTitle.trim()) {
        setNewTitle(uploadedFile.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '));
      }
      showToast('Đã điền gợi ý tên văn bản từ tệp tải lên.');
    } finally {
      setOcrBusy(false);
    }
  };

  const categoryCounts = useMemo(() => {
    const counts = { all: libraryDocs.length };
    LIBRARY_CATEGORIES.forEach((cat) => {
      if (cat.id !== 'all') {
        counts[cat.id] = libraryDocs.filter((d) => d.category === cat.id).length;
      }
    });
    return counts;
  }, [libraryDocs]);

  const yearOptions = useMemo(() => {
    const years = Array.from(new Set(libraryDocs.map((d) => d.year))).sort((a, b) =>
      b.localeCompare(a)
    );
    return ['Tất cả', ...years];
  }, [libraryDocs]);

  const filteredDocs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return libraryDocs.filter((doc) => {
      if (activeCategory !== 'all' && doc.category !== activeCategory) return false;
      if (yearFilter !== 'Tất cả' && doc.year !== yearFilter) return false;
      if (!q) return true;
      return (
        doc.code.toLowerCase().includes(q) ||
        doc.title.toLowerCase().includes(q) ||
        doc.summary.toLowerCase().includes(q) ||
        doc.issuer.toLowerCase().includes(q) ||
        doc.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [libraryDocs, activeCategory, yearFilter, query]);

  const handleDownloadSample = (doc) => {
    triggerSampleDownload(doc);
    addLog(`Tải mẫu tài liệu ${doc.code} (${doc.fileName})`);
    showToast(`Đã tải "${doc.fileName}".`);
  };

  const handleArchiveNewDoc = async (e) => {
    e.preventDefault();
    if (!newCode.trim() || !newTitle.trim() || !newSummary.trim()) {
      setFormError('Vui lòng nhập Số ký hiệu, Tiêu đề và Tóm tắt.');
      return;
    }

    const parsedTags = newTags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    if (apiMode === 'http' && uploadedFile) {
      const uploadRes = await apiClient.uploadDocument({
        file: uploadedFile,
        code: newCode.trim(),
        category: newCategory,
        title: newTitle.trim(),
        issuer: newIssuer.trim() || 'Phòng 1',
        date: newDate.trim() || '07/12/2026',
        year: newYear.trim() || '2026',
        summary: newSummary.trim(),
        tags: parsedTags.length ? parsedTags : ['Lưu trữ số'],
      });
      if (!uploadRes.ok) {
        setFormError(uploadRes.error || 'Tải tệp lên máy chủ thất bại.');
        return;
      }
      if (uploadRes.document) {
        setLibraryDocs((prev) => [uploadRes.document, ...prev]);
      }
      setActiveCategory(newCategory);
      setYearFilter('Tất cả');
      setQuery('');
      setNewCode('');
      setNewTitle('');
      setNewSummary('');
      setUploadedFile(null);
      setNewFileName('');
      setFormError('');
      setShowArchiveModal(false);
      showToast(`Đã lưu & kiểm tra an toàn "${uploadRes.document?.code || newCode}".`);
      return;
    }

    const nextNum = String(libraryDocs.length + 1).padStart(2, '0');
    const cleanFileName =
      newFileName.trim() ||
      `${newCode.trim().replace(/[^a-zA-Z0-9_-]/g, '_')}.${newFileType.toLowerCase()}`;

    const fileUrl = uploadedFile ? URL.createObjectURL(uploadedFile) : null;
    if (fileUrl) registerBlobUrl(fileUrl);
    const newDoc = {
      id: `LIB-${nextNum}`,
      code: newCode.trim(),
      date: newDate.trim() || '07/12/2026',
      year: newYear.trim() || '2026',
      issuer: newIssuer.trim() || 'Phòng 1',
      category: newCategory,
      title: newTitle.trim(),
      summary: newSummary.trim(),
      keyPoints: [`Thuộc mục: ${CATEGORY_LABEL_MAP[newCategory]}.`],
      tags: parsedTags.length ? parsedTags : ['Lưu trữ số'],
      fileName: cleanFileName,
      fileSize: uploadedFile ? formatFileSize(uploadedFile.size) : '420 KB',
      fileType: newFileType,
      fileUrl,
      archivedBy: currentUser?.fullName || 'Cán bộ Phòng 1',
    };

    setLibraryDocs((prev) => [newDoc, ...prev]);
    addLog(`Lưu trữ tài liệu mới ${newDoc.code} vào mục "${CATEGORY_LABEL_MAP[newCategory]}"`);

    setActiveCategory(newCategory);
    setYearFilter('Tất cả');
    setQuery('');
    setNewCode('');
    setNewTitle('');
    setNewSummary('');
    setUploadedFile(null);
    setNewFileName('');
    setFormError('');
    setShowArchiveModal(false);
    showToast(`Đã lưu "${newDoc.code}".`);
  };

  const resetFilters = () => {
    setActiveCategory('all');
    setYearFilter('Tất cả');
    setQuery('');
  };

  return (
    <div ref={pageRef} className="space-y-6">
      {/* Header */}
      <div data-gsap="reveal" className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-brand-ink">
            <span className="w-4 h-[1.5px] bg-brand" aria-hidden="true" />
            Kho tri thức nghiệp vụ
          </div>
          <h1 className="text-2xl sm:text-[28px] font-bold text-ink tracking-tight leading-tight">
            Thư viện &amp; Lưu trữ số
          </h1>
          <p className="text-[13px] text-ink-muted tabular-nums">
            {libraryDocs.length} tài liệu
          </p>
        </div>

        <Button
          variant="primary"
          size="md"
          hasLeadingIcon
          onClick={() => {
            setFormError('');
            setShowArchiveModal(true);
          }}
        >
          <Plus className="w-4 h-4" />
          Lưu trữ mới
        </Button>
      </div>

      {/* Bộ lọc thư mục + tìm kiếm */}
      <div className="space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {LIBRARY_CATEGORIES.map((cat) => {
            const active = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-medium border transition cursor-pointer ${
                  active
                    ? 'bg-[#0E6E35] text-white border-[#0E6E35] shadow-xs'
                    : 'bg-surface text-ink-secondary border-line hover:border-line-strong'
                }`}
              >
                <span>{cat.label}</span>
                <span
                  className={`font-mono text-[10px] tabular-nums ${
                    active ? 'text-white/80' : 'text-ink-muted'
                  }`}
                >
                  {categoryCounts[cat.id] ?? 0}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row gap-2 flex-1">
            <div className="relative flex-1 max-w-md">
              <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm văn bản, số hiệu..."
                className="w-full h-9 pl-8.5 pr-3 text-xs bg-surface border border-line rounded-xl text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-[#0E6E35]/15"
              />
            </div>

            <select
              aria-label="Lọc theo năm ban hành"
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value)}
              className="h-9 px-3 text-xs bg-surface border border-line rounded-xl text-ink-secondary"
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {y === 'Tất cả' ? 'Năm: Tất cả' : `Năm ${y}`}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2.5 text-xs text-ink-muted">
            {toastMsg && (
              <span className="inline-flex items-center gap-1 text-success-ink font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {toastMsg}
              </span>
            )}
            {(activeCategory !== 'all' || yearFilter !== 'Tất cả' || query.trim() !== '') && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-brand-ink font-semibold hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Đặt lại
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Danh sách tài liệu thoáng */}
      {filteredDocs.length === 0 ? (
        <div className="card-elevated rounded-2xl p-12 text-center space-y-3">
          <p className="text-sm font-semibold text-ink">Không có tài liệu phù hợp.</p>
          <Button variant="outlined" size="sm" onClick={resetFilters}>
            Xem tất cả
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredDocs.map((doc) => {
            const fileBadge = FILE_TYPE_BADGE[doc.fileType] || FILE_TYPE_BADGE.PDF;
            return (
              <div
                key={doc.id}
                className="card-elevated card-elevated-hover rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4 min-w-0"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-brand-ink break-all">
                      {doc.code.replace(' (Mô phỏng)', '')}
                    </span>
                    <span
                      className={`font-mono px-2 py-0.5 rounded-md border text-[10px] font-semibold shrink-0 ${fileBadge}`}
                    >
                      {doc.fileType} • {doc.fileSize}
                    </span>
                  </div>

                  <h4 className="text-[15px] font-bold text-ink leading-snug">
                    {doc.title}
                  </h4>

                  <p className="text-xs text-ink-muted line-clamp-2 leading-relaxed">
                    {doc.summary}
                  </p>
                </div>

                <div className="pt-3 border-t border-line-subtle flex flex-col min-[420px]:flex-row min-[420px]:items-center justify-between gap-2.5">
                  <span className="text-[11px] text-ink-muted truncate">
                    {doc.issuer} • {doc.date}
                  </span>

                  <div className="flex items-center gap-1.5 shrink-0 self-end min-[420px]:self-auto">
                    <Button
                      variant="outlined"
                      size="sm"
                      hasLeadingIcon
                      onClick={() => setSelectedDoc(doc)}
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Xem
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      hasLeadingIcon
                      onClick={() => handleDownloadSample(doc)}
                    >
                      <Download className="w-3.5 h-3.5" />
                      Tải
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Xem chi tiết tài liệu */}
      <OverlayPortal open={Boolean(selectedDoc)} onClose={() => setSelectedDoc(null)}>
        {selectedDoc && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="doc-preview-title"
            className="bg-surface rounded-2xl border border-line shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden animate-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3.5 sm:px-6 sm:py-4 border-b border-line-subtle flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 id="doc-preview-title" className="text-sm sm:text-base font-bold text-ink break-words">{selectedDoc.code}</h3>
                <p className="text-xs text-ink-muted mt-0.5">
                  {selectedDoc.issuer} • {selectedDoc.date}
                </p>
              </div>
              <IconButton
                onClick={() => setSelectedDoc(null)}
                aria-label="Đóng"
                className="text-ink-muted hover:text-ink shrink-0"
              >
                <X className="w-4 h-4" />
              </IconButton>
            </div>

            <div className="p-4 sm:p-6 overflow-y-auto space-y-4 text-sm">
              <h4 className="text-base font-bold text-ink">{selectedDoc.title}</h4>
              <p className="text-[13px] text-ink-secondary leading-relaxed">{selectedDoc.summary}</p>

              {selectedDoc.keyPoints?.length > 0 && (
                <ul className="list-disc pl-5 space-y-1.5 text-xs text-ink-secondary bg-surface-subtle border border-line rounded-xl p-4">
                  {selectedDoc.keyPoints.map((pt, i) => (
                    <li key={i}>{pt}</li>
                  ))}
                </ul>
              )}

              <div className="flex flex-wrap gap-1.5">
                {selectedDoc.tags.map((t) => (
                  <span
                    key={t}
                    className="px-2.5 py-0.5 rounded-full bg-surface-subtle border border-line text-ink-secondary text-xs font-medium"
                  >
                    #{t}
                  </span>
                ))}
              </div>
            </div>

            <div className="px-4 py-3 sm:px-6 sm:py-3.5 bg-surface-subtle border-t border-line-subtle flex flex-wrap justify-end gap-2">
              <Button variant="outlined" size="md" onClick={() => setSelectedDoc(null)}>
                Đóng
              </Button>
              <Button
                variant="primary"
                size="md"
                hasLeadingIcon
                onClick={() => handleDownloadSample(selectedDoc)}
              >
                <Download className="w-4 h-4" />
                Tải mẫu ({selectedDoc.fileType})
              </Button>
            </div>
          </div>
        )}
      </OverlayPortal>

      {/* Modal Lưu trữ tài liệu mới */}
      <OverlayPortal open={showArchiveModal} onClose={() => setShowArchiveModal(false)}>
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="archive-doc-title"
          className="bg-surface rounded-2xl border border-line shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden animate-modal"
          onClick={(e) => e.stopPropagation()}
        >
            <div className="px-4 py-3.5 sm:px-6 sm:py-4 border-b border-line-subtle flex items-center justify-between gap-3">
              <h3 id="archive-doc-title" className="text-sm sm:text-base font-bold text-ink">Lưu trữ tài liệu mới</h3>
              <IconButton
                onClick={() => setShowArchiveModal(false)}
                aria-label="Đóng"
                className="text-ink-muted hover:text-ink shrink-0"
              >
                <X className="w-4 h-4" />
              </IconButton>
            </div>

            <form onSubmit={handleArchiveNewDoc} className="p-4 sm:p-6 overflow-y-auto space-y-4">
              {formError && (
                <div role="alert" className="p-3 rounded-xl bg-danger-soft border border-danger-border text-xs text-danger-strong flex items-center gap-2 font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-ink-secondary mb-1">Số ký hiệu *</label>
                  <input type="text" value={newCode} onChange={(e) => setNewCode(e.target.value)} placeholder="VD: BM-P1-04" className={inputCls} />
                </div>

                <div>
                  <label className="block text-xs font-medium text-ink-secondary mb-1">Danh mục</label>
                  <select value={newCategory} onChange={(e) => setNewCategory(e.target.value)} className={inputCls}>
                    {LIBRARY_CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
                      <option key={c.id} value={c.id}>{c.label}</option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-ink-secondary mb-1">Tiêu đề *</label>
                  <input type="text" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Tiêu đề tài liệu..." className={inputCls} />
                </div>

                <div>
                  <label className="block text-xs font-medium text-ink-secondary mb-1">Cơ quan ban hành</label>
                  <input type="text" value={newIssuer} onChange={(e) => setNewIssuer(e.target.value)} className={inputCls} />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-medium text-ink-secondary mb-1">Ngày</label>
                    <input type="text" value={newDate} onChange={(e) => setNewDate(e.target.value)} className={inputCls} />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-ink-secondary mb-1">Năm</label>
                    <input type="text" value={newYear} onChange={(e) => setNewYear(e.target.value)} className={inputCls} />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-ink-secondary mb-1">Tóm tắt nội dung *</label>
                  <textarea
                    rows={3}
                    value={newSummary}
                    onChange={(e) => setNewSummary(e.target.value)}
                    placeholder="Nội dung chính..."
                    className="w-full px-3 py-2 text-[13px] bg-surface border border-line rounded-xl text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-[#0E6E35]/15 focus:border-[#0E6E35]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label className="block text-xs font-medium text-ink-secondary">
                      Tải tệp đính kèm lên
                    </label>
                    {uploadedFile && (
                      <button
                        type="button"
                        disabled={ocrBusy}
                        onClick={handleOcrExtract}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-brand-soft border border-brand-border text-brand-ink text-[11px] font-semibold hover:brightness-95 transition cursor-pointer disabled:opacity-50"
                      >
                        <ScanText className="w-3.5 h-3.5" aria-hidden="true" />
                        {ocrBusy ? 'Đang trích xuất...' : 'Quét OCR gợi ý'}
                      </button>
                    )}
                  </div>
                  <FileUploadZone file={uploadedFile} onFileChange={handleSelectUploadFile} />
                </div>

                <div>
                  <label className="block text-xs font-medium text-ink-secondary mb-1">Tên tệp hiển thị</label>
                  <input type="text" value={newFileName} onChange={(e) => setNewFileName(e.target.value)} placeholder="BM_P1_04.pdf" className={inputCls} />
                </div>

                <div>
                  <label className="block text-xs font-medium text-ink-secondary mb-1">Định dạng</label>
                  <select value={newFileType} onChange={(e) => setNewFileType(e.target.value)} className={inputCls}>
                    <option value="PDF">PDF</option>
                    <option value="DOCX">DOCX</option>
                    <option value="XLSX">XLSX</option>
                    {!['PDF', 'DOCX', 'XLSX'].includes(newFileType) && (
                      <option value={newFileType}>{newFileType}</option>
                    )}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-ink-secondary mb-1">Thẻ (cách bằng dấu phẩy)</label>
                  <input type="text" value={newTags} onChange={(e) => setNewTags(e.target.value)} className={inputCls} />
                </div>
              </div>

              <div className="pt-4 border-t border-line-subtle flex flex-wrap justify-end gap-2">
                <Button variant="outlined" size="md" onClick={() => setShowArchiveModal(false)}>Hủy</Button>
                <Button type="submit" variant="primary" size="md" hasLeadingIcon>
                  <Plus className="w-4 h-4" />
                  Lưu tài liệu
                </Button>
              </div>
            </form>
        </div>
      </OverlayPortal>
    </div>
  );
}
