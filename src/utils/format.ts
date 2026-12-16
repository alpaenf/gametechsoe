export function formatIDR(num: number): string {
  const n = Math.round(Number(num) || 0);
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${sign}Rp${abs}`;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function randPick<T>(arr: readonly T[]): T {
  const item = arr[Math.floor(Math.random() * arr.length)];
  if (item === undefined) {
    throw new Error('Cannot pick from an empty array.');
  }
  return item;
}

export function uid(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export type ConditionTier = 'high' | 'mid' | 'low';

export function getConditionTier(val: number): ConditionTier {
  if (val >= 75) return 'high';
  if (val >= 45) return 'mid';
  return 'low';
}
