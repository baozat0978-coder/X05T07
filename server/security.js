import crypto from 'node:crypto';

const ALLOWED_MIME_BY_EXT = {
  '.pdf': {
    fileType: 'PDF',
    mimeType: 'application/pdf',
    verify: (buf) => buf.length >= 5 && buf.subarray(0, 5).toString('ascii') === '%PDF-',
  },
  '.png': {
    fileType: 'PNG',
    mimeType: 'image/png',
    verify: (buf) =>
      buf.length >= 8 &&
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47 &&
      buf[4] === 0x0d &&
      buf[5] === 0x0a &&
      buf[6] === 0x1a &&
      buf[7] === 0x0a,
  },
  '.jpg': {
    fileType: 'JPG',
    mimeType: 'image/jpeg',
    verify: (buf) => buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff,
  },
  '.jpeg': {
    fileType: 'JPG',
    mimeType: 'image/jpeg',
    verify: (buf) => buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff,
  },
  '.docx': {
    fileType: 'DOCX',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    verify: (buf) => buf.length >= 4 && buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04,
  },
  '.xlsx': {
    fileType: 'XLSX',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    verify: (buf) => buf.length >= 4 && buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04,
  },
  '.txt': {
    fileType: 'TXT',
    mimeType: 'text/plain; charset=utf-8',
    verify: (buf) => buf.length > 0 && !isExecutableMagic(buf),
  },
};

export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024; // 25MB

function isExecutableMagic(buf) {
  if (buf.length >= 2 && buf[0] === 0x4d && buf[1] === 0x5a) return true; // PE / EXE / DLL (MZ)
  if (buf.length >= 4 && buf[0] === 0x7f && buf[1] === 0x45 && buf[2] === 0x4c && buf[3] === 0x46) return true; // ELF
  return false;
}

/**
 * Hashes password using Node built-in scrypt with a 16-byte random salt.
 */
export function hashPasswordScrypt(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

/**
 * Constant-time password verification against scrypt$<salt>$<hash>.
 */
export function verifyPasswordScrypt(password, storedHash) {
  if (!storedHash || typeof storedHash !== 'string') return false;
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, expectedHex] = parts;
  const actualBuf = crypto.scryptSync(String(password), salt, 64);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

export function generateSessionToken() {
  return crypto.randomBytes(32).toString('hex');
}

export function sha256Hex(input) {
  return crypto.createHash('sha256').update(input).digest('hex');
}

export function parseCookies(cookieHeader = '') {
  const map = {};
  if (!cookieHeader) return map;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    map[key] = val;
  }
  return map;
}

export function formatSessionCookie(token, { maxAgeSeconds = 8 * 3600, secure = false } = {}) {
  const parts = [
    `tts_session=${encodeURIComponent(token)}`,
    'HttpOnly',
    'SameSite=Lax',
    'Path=/',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

export function clearSessionCookie() {
  return 'tts_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0';
}

/**
 * Validates uploaded file extension, size limit (25MB), and real file magic bytes.
 * Never trusts file extension alone.
 */
export function validateUploadedFile(fileName, buffer) {
  const safeBaseName = String(fileName || '').replace(/[^\w.\-\u00C0-\u1EF9 ]+/g, '_').trim();
  const dotIdx = safeBaseName.lastIndexOf('.');
  const ext = dotIdx >= 0 ? safeBaseName.slice(dotIdx).toLowerCase() : '';
  const spec = ALLOWED_MIME_BY_EXT[ext];

  if (!spec) {
    return {
      ok: false,
      error: `Định dạng tệp "${ext || 'không xác định'}" không được phép. Chỉ chấp nhận PDF, DOCX, XLSX, PNG, JPG, TXT.`,
    };
  }
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    return { ok: false, error: 'Tệp tải lên rỗng.' };
  }
  if (buffer.length > MAX_UPLOAD_BYTES) {
    return { ok: false, error: 'Dung lượng tệp vượt quá giới hạn 25MB.' };
  }
  if (isExecutableMagic(buffer) || !spec.verify(buffer)) {
    return {
      ok: false,
      error: `Nội dung nhị phân (magic bytes) không khớp định dạng ${spec.fileType}. Tệp bị từ chối vì lý do an toàn.`,
    };
  }

  return {
    ok: true,
    safeName: safeBaseName,
    fileType: spec.fileType,
    mimeType: spec.mimeType,
    sha256Digest: sha256Hex(buffer),
  };
}

/**
 * Extracts structured official document fields from filename and/or readable PDF/text buffers
 * to pre-fill Archive metadata (OCR suggestion worker).
 */
export function extractDocumentMetadata({ fileName = '', buffer = null, rawText = '' } = {}) {
  const chunks = [];
  if (rawText) chunks.push(rawText);
  if (Buffer.isBuffer(buffer)) {
    const snippet = buffer.subarray(0, 64 * 1024).toString('utf8');
    // Pull readable UTF-8 / ASCII phrases out of PDF or text streams
    const cleaned = snippet.replace(/[^\x20-\x7E\u00C0-\u1EF9\n\r]/g, ' ');
    chunks.push(cleaned);
  }
  const haystack = `${fileName}\n${chunks.join('\n')}`;

  // Detect document code e.g. 125/X05-P1, QD-12/TT, BM-P1-04, KL-101
  const codeMatch =
    haystack.match(/\b(\d{1,4}\/[A-ZĐ0-9]+(?:-[A-ZĐ0-9]+)*)\b/i) ||
    haystack.match(/\b((?:QD|QĐ|KH|KL|CV|BM|TB|BC)[-_]\d{1,4}(?:[-_][A-Z0-9]+)*)\b/i);

  // Detect Vietnamese date dd/mm/yyyy or yyyy
  const dateMatch = haystack.match(/\b(0?[1-9]|[12]\d|3[01])[\/\-](0?[1-9]|1[0-2])[\/\-](20\d{2})\b/);
  const yearMatch = haystack.match(/\b(202[0-9])\b/);

  // Detect issuer hints
  let suggestedIssuer = 'Phòng 1 — Thanh tra Bộ';
  if (/thanh tra bộ|x05|công an|bca/i.test(haystack)) {
    suggestedIssuer = 'Thanh tra Bộ (X05)';
  } else if (/chính phủ|nghị định|30\/2020/i.test(haystack)) {
    suggestedIssuer = 'Chính phủ / Văn phòng Bộ';
  }

  const baseTitle = fileName
    .replace(/\.[^.]+$/, '')
    .replace(/[_-]+/g, ' ')
    .trim();

  return {
    suggestedCode: codeMatch ? codeMatch[1].toUpperCase().replace(/_/g, '-') : '',
    suggestedDate: dateMatch
      ? `${dateMatch[1].padStart(2, '0')}/${dateMatch[2].padStart(2, '0')}/${dateMatch[3]}`
      : '',
    suggestedYear: dateMatch ? dateMatch[3] : yearMatch ? yearMatch[1] : String(new Date().getFullYear()),
    suggestedIssuer,
    suggestedTitle: baseTitle ? `Văn bản ${baseTitle}` : '',
    ocrEngine: 'Vietnamese-Metadata-Extractor v1',
  };
}

/**
 * Simple in-memory sliding-window rate limiter keyed by IP/route.
 */
export function createRateLimiter({ windowMs = 60_000, maxAttempts = 12 } = {}) {
  const hits = new Map();

  return {
    check(key) {
      const now = Date.now();
      const entries = (hits.get(key) || []).filter((ts) => now - ts < windowMs);
      if (entries.length >= maxAttempts) {
        const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - entries[0])) / 1000));
        return { allowed: false, retryAfterSec };
      }
      entries.push(now);
      hits.set(key, entries);
      return { allowed: true, retryAfterSec: 0 };
    },
    reset(key) {
      hits.delete(key);
    },
  };
}
