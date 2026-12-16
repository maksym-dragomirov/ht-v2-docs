export const DEFAULT_MIN_GROUP_SIZE = 5;
export const MARK = '*';
const K_PATTERN = /^[1-9][0-9]{0,5}$/;
const isCount = n => Number.isInteger(n) && n >= 0;

export function readMinGroupSize(db) {
  const value = db.get(`SELECT value FROM config WHERE key = 'min_group_size'`)?.value;
  if (typeof value === 'string' && K_PATTERN.test(value)) return { k: Number(value), source: 'config' };
  return { k: DEFAULT_MIN_GROUP_SIZE, source: 'default' };
}

export function cell(count, k) {
  if (!isCount(count)) throw new TypeError('count must be an integer >= 0');
  if (!Number.isInteger(k) || k < 1) throw new TypeError('k must be an integer >= 1');
  if (count > 0 && count < k) return { suppressed: true, count: null };
  return { suppressed: false, count };
}

export function totalCell(counts, k) {
  if (!Array.isArray(counts) || !counts.every(isCount)) throw new TypeError('counts must be integers >= 0');
  if (counts.some(c => cell(c, k).suppressed)) return { suppressed: true, count: null };
  return cell(counts.reduce((sum, c) => sum + c, 0), k);
}

export function privacyInfo(db) {
  const { k, source } = readMinGroupSize(db);
  const actuals = [...new Set([0, 1, k - 1, k])].filter(v => v >= 0).sort((a, b) => a - b);
  return {
    min_group_size: k,
    source,
    mark: MARK,
    examples: actuals.map(actual => ({ actual, cell: cell(actual, k) }))
  };
}

export const routes = [
  { method: 'GET', path: '/api/report/privacy', perm: 'PERM-04', handler: ctx => privacyInfo(ctx.db) }
];
