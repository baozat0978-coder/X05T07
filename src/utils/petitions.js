/**
 * Lightweight Vietnamese-aware duplicate detection for KNTC petitions.
 */

function normalizeVietnamese(str = '') {
  return String(str)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenize(str = '') {
  return new Set(
    normalizeVietnamese(str)
      .split(' ')
      .filter((w) => w.length >= 2)
  );
}

function jaccardSimilarity(setA, setB) {
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  setA.forEach((token) => {
    if (setB.has(token)) intersection += 1;
  });
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

/**
 * Checks whether a candidate petition appears to duplicate an existing one.
 * Returns { petition, score, reason } or null.
 */
export function findDuplicatePetition(candidate, existing = []) {
  const targetNorm = normalizeVietnamese(candidate?.targetUnit);
  const summaryTokens = tokenize(candidate?.summary);
  const senderNorm = candidate?.isAnonymous ? '' : normalizeVietnamese(candidate?.sender);

  if (!targetNorm || summaryTokens.size < 3) return null;

  let best = null;
  for (const p of existing) {
    if (p.id === candidate?.id || p.status === 'Trùng lặp') continue;
    if (normalizeVietnamese(p.targetUnit) !== targetNorm) continue;

    const sim = jaccardSimilarity(summaryTokens, tokenize(p.summary));
    const sameSender =
      senderNorm.length > 0 &&
      !p.isAnonymous &&
      normalizeVietnamese(p.sender) === senderNorm;

    const score = Math.round((sim + (sameSender ? 0.25 : 0)) * 100);
    if ((sameSender && sim >= 0.35) || sim >= 0.55) {
      if (!best || score > best.score) {
        best = {
          petition: p,
          score: Math.min(99, score),
          reason: sameSender
            ? `Cùng người gửi & trùng ${Math.round(sim * 100)}% nội dung`
            : `Cùng đơn vị & trùng ${Math.round(sim * 100)}% từ khóa nội dung`,
        };
      }
    }
  }

  return best;
}
