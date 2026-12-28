// How long the example shop took to answer a crowd: measured at the sizes in `data/crowd.json`, worked
// out in a straight line between them. The Load page says which is which.
import measured from './data/crowd.json' with { type: 'json' };

export const LIMIT = 500;
export const SIZES = measured.map((m) => m.users);

export function p95(users) {
  const after = Math.max(1, measured.findIndex((m) => m.users >= users));
  const [a, b] = [measured[after - 1], measured[after]];
  return Math.round(a.p95 + ((b.p95 - a.p95) * (users - a.users)) / (b.users - a.users));
}
