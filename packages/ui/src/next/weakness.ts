// What the security checks found, one entry for each weakness however many tests and answers saw it.
// Pure, so a test can hold it.

import type { ReportEntry, RunReport, ScanFinding } from '../contract';
import type { Test } from './model';

export interface Weakness {
  /** The fingerprint, or the rule and the place for one that has none. */
  readonly id: string;
  /** Null when it cannot be accepted: tflw has nothing to know it by next time. */
  readonly fingerprint: string | null;
  readonly rule: string;
  readonly severity: ScanFinding['severity'];
  readonly endpoint: string;
  readonly detail: string;
  /** In the list of accepted weaknesses. */
  readonly accepted: boolean;
  /** Found, but too slight to fail a run that was told to mind only worse ones. */
  readonly slight: boolean;
  /** The tests that found it, by key. */
  readonly seen: readonly string[];
}

const RANK: readonly string[] = ['critical', 'serious', 'moderate', 'minor'];
const norm = (path: string | undefined): string => (path ?? '').replace(/^\.\//, '');

/** Whose check raised it. A finding names the line of its check, and a line belongs to one test. */
function raisedBy(f: ScanFinding, entry: ReportEntry, others: readonly ReportEntry[]): boolean {
  if (f.line === undefined || norm(f.file) !== norm(entry.file)) return false;
  // A table's rows share their lines, so the one whose check failed is the one that saw it.
  if (entry.kind !== 'workload') return entry.steps.some((s) => s.line === f.line && (!s.ok || f.withheld !== undefined));
  if (entry.line === undefined || entry.line > f.line) return false;
  return !others.some((o) => o.line !== undefined && o.line > entry.line! && o.line <= f.line! && norm(o.file) === norm(f.file));
}

/**
 * The weaknesses behind what the page shows. Each test's are read from the run its result came from,
 * so a small run that fixed one test takes that test's weakness away and leaves the others.
 */
export function weaknessesOf(tests: readonly Test[], reports: ReadonlyMap<string, RunReport>): readonly Weakness[] {
  const found = new Map<string, Weakness>();
  for (const [id, report] of reports) {
    if (report.findings === undefined) continue;
    const mine = tests.filter((t) => t.run === id && t.entry !== null);
    // A load test states one weakness once for each answer. They are one.
    const once = new Map<string, ScanFinding>();
    for (const f of report.findings) once.set(`${f.fingerprint ?? `${f.rule} ${f.endpoint}`}\u0000${norm(f.file)}\u0000${f.line ?? ''}\u0000${f.withheld ?? ''}`, f);
    for (const f of once.values()) {
      const seen = mine.filter((t) => raisedBy(f, t.entry!, report.tests)).map((t) => t.key);
      if (seen.length === 0) continue;
      const key = f.fingerprint ?? `${f.rule} ${f.endpoint}`;
      const was = found.get(key);
      found.set(key, {
        id: key,
        fingerprint: f.fingerprint ?? null,
        rule: f.rule,
        severity: f.severity,
        endpoint: f.endpoint,
        detail: f.detail,
        // Still failing one test is still to fix, whatever an older run of another accepted.
        accepted: f.withheld === 'baseline' && was?.accepted !== false,
        slight: (f.withheld === 'fail-on' || f.withheld === 'seeded') && was?.slight !== false,
        seen: [...new Set([...(was?.seen ?? []), ...seen])],
      });
    }
  }
  return [...found.values()].sort((a, b) => RANK.indexOf(a.severity) - RANK.indexOf(b.severity) || a.endpoint.localeCompare(b.endpoint) || a.rule.localeCompare(b.rule));
}

/** What the checks did not look at, from the newest run that made any. */
export interface Unchecked {
  readonly declined: readonly { readonly subject: string; readonly why: string; readonly allow: boolean }[];
  readonly idle: readonly { readonly rule: string; readonly needs: string }[];
}

const NEEDS: readonly (readonly [RegExp, string])[] = [
  [/https/, 'an address on https'],
  [/Access-Control-Allow-Origin/, 'an answer that other sites may read'],
  [/text\/html/, 'a page'],
  [/sets a cookie|Set-Cookie/i, 'an answer that sets a cookie'],
  [/credentials/, 'a request that is signed in'],
];
export const needsOf = (because: string): string => NEEDS.find(([re]) => re.test(because))?.[1] ?? because;

export function uncheckedIn(report: RunReport): Unchecked {
  const applied = new Set((report.scanCoverage ?? []).flatMap((c) => c.applied));
  return {
    declined: (report.scanBlindSpot?.declines ?? []).map((d) => {
      const allow = d.reason.includes('probe mutating');
      return { subject: d.subject, allow, why: allow ? 'was not tried. It changes data, and this project has not allowed that.' : `was not tried: ${d.reason.trim()}.` };
    }),
    idle: (report.scanCoverage ?? []).flatMap((c) => c.notApplicable).filter((n) => !applied.has(n.rule)).map((n) => ({ rule: n.rule, needs: needsOf(n.because[0] ?? '') })),
  };
}
