/**
 * Calls `show` with the number of the section being read, at once and whenever it changes: the last
 * one whose heading has passed the upper part of the window.
 */
export function follow(ids: string[], show: (index: number) => void): void {
  const heads = ids.map((id) => document.getElementById(id)!);
  let now = -1;
  const look = (): void => {
    const line = innerHeight * 0.45;
    const at = Math.max(0, heads.findLastIndex((h) => h.getBoundingClientRect().top < line));
    if (at !== now) show((now = at));
  };
  addEventListener('scroll', look, { passive: true });
  addEventListener('resize', look);
  look();
}
