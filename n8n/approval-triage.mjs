// No network calls or payment mutations. Embedded verbatim in the n8n Code node.
export function triage(response, nowMs = Date.now()) {
  const failed = reason => ({ outcome: 'blocked', reason, needsAttention: true, paymentAuthority: 'none' });
  if (!Number.isFinite(nowMs)) return failed('invalid_clock');
  if (!response || response.statusCode !== 200) {
    const status = Number(response?.statusCode);
    return failed(status === 401 || status === 403 ? 'authorization_required' : status === 429 ? 'rate_limited' : 'upstream_failed');
  }
  const body = response.body;
  if (!body || !Array.isArray(body.items) || typeof body.hasMore !== 'boolean' || body.items.length > 100) return failed('invalid_response_schema');
  const counts = { current: 0, ageing: 0, urgent: 0, expired: 0, notPending: 0, invalid: 0, duplicate: 0 };
  const totals = new Map(); const seen = new Set(); const rows = [];
  const decimal = value => {
    if (typeof value !== 'string' || !/^(0|[1-9][0-9]{0,35})(\.[0-9]{1,18})?$/.test(value)) return null;
    const [whole, fraction = ''] = value.split('.');
    return BigInt(whole) * 10n ** 18n + BigInt(fraction.padEnd(18, '0'));
  };
  for (const [index, item] of body.items.entries()) {
    const row = { row: index + 1 };
    const created = typeof item?.createdAt === 'string' ? Date.parse(item.createdAt) : NaN;
    const expires = typeof item?.expiresAt === 'string' ? Date.parse(item.expiresAt) : NaN;
    const amount = decimal(item?.amount);
    if (!item || typeof item.id !== 'string' || !item.id || item.id.length > 128 || !Number.isFinite(created) || !Number.isFinite(expires) || created > nowMs || expires < created || amount === null || !/^[A-Z0-9]{2,12}$/.test(item.currency || '') || !['pending', 'approved', 'rejected'].includes(item.status)) {
      counts.invalid++; rows.push({ ...row, category: 'invalid' }); continue;
    }
    if (seen.has(item.id)) { counts.duplicate++; rows.push({ ...row, category: 'duplicate' }); continue; }
    seen.add(item.id);
    if (item.status !== 'pending') { counts.notPending++; rows.push({ ...row, category: 'notPending' }); continue; }
    const ageHours = (nowMs - created) / 3600000;
    const remainingHours = (expires - nowMs) / 3600000;
    const category = remainingHours <= 0 ? 'expired' : remainingHours <= 2 ? 'urgent' : ageHours >= 24 ? 'ageing' : 'current';
    counts[category]++;
    // No floating point amounts, no cross-currency total, no expired payment total.
    if (category !== 'expired') totals.set(item.currency, (totals.get(item.currency) || 0n) + amount);
    rows.push({ ...row, category, ageHours: Math.floor(ageHours), expiresInHours: Math.floor(remainingHours) });
  }
  const format = n => {
    const whole = n / 10n ** 18n; const fraction = (n % 10n ** 18n).toString().padStart(18, '0').replace(/0+$/, '');
    return whole.toString() + (fraction ? '.' + fraction : '');
  };
  // The API documents a 100-row cap; do not claim a complete queue at that cap.
  const incomplete = body.hasMore || !!body.nextCursor || body.items.length === 100;
  return {
    outcome: 'review_report', paymentAuthority: 'none',
    coverage: incomplete ? 'incomplete_queue' : 'returned_queue',
    needsAttention: incomplete || Object.entries(counts).some(([k, v]) => k !== 'current' && v > 0),
    checkedAt: new Date(nowMs).toISOString(), counts,
    activePendingAmountsByCurrency: Object.fromEntries([...totals.entries()].sort().map(([c, n]) => [c, format(n)])),
    rows,
  };
}
