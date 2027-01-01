// The name a test is written with, and the name a run gives it.
//
// They differ for a test with a table: `test "invite a {role}"` runs as `invite a admin` and
// `invite a guest`, and its `rows` checks report one more entry, `invite a {role} — rows`. Whoever
// joins a report to a file asks this, so `--failed` and the page cannot answer it two ways.

const ROWS = ' — rows';

/** Whether `ran`, a name in a report, is a run of the test written as `written`. A `{column}` stands
 *  for any text, so two written names can both claim one report name: {@link writtenNameOf} picks. */
export function isRunOf(written: string, ran: string): boolean {
  const plain = ran.endsWith(ROWS) ? ran.slice(0, -ROWS.length) : ran;
  if (written === ran || written === plain) return true;
  if (!written.includes('{')) return false;
  const pattern = written
    .split(/\{[^{}]*\}/)
    .map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('[\\s\\S]*');
  return new RegExp(`^${pattern}$`).test(plain);
}

/** Of a file's written names, the one a report's name belongs to: the same text if there is one,
 *  else the longest that fits. `null` when none does, which is a test the file no longer has. */
export function writtenNameOf(names: readonly string[], ran: string): string | null {
  const plain = ran.endsWith(ROWS) ? ran.slice(0, -ROWS.length) : ran;
  if (names.includes(ran)) return ran;
  if (names.includes(plain)) return plain;
  const fits = names.filter((n) => isRunOf(n, ran));
  return fits.length === 0 ? null : fits.reduce((a, b) => (b.replace(/\{[^{}]*\}/g, '').length > a.replace(/\{[^{}]*\}/g, '').length ? b : a));
}
