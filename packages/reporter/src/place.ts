// `M277` (`D1496`) — the one place a failure's position becomes text, for the console, `report.html`
// and `junit.xml`. The failing check comes first and the call that reached it second:
// `at shared/a.tflw:3, called from tests/e.tflw:12`.

import type { StepPlace, StepResult } from '@tflw/runtime';

/** `file:line`, or `line N` when no file is known: a report made without one still has its lines. */
function placeText(place: StepPlace, ownFile: string | undefined): string {
  const file = place.file ?? ownFile;
  return file === undefined ? `line ${place.line}` : `${file}:${place.line}`;
}

/** Where a failed step failed. `ownFile` is the file of the test it belongs to. */
export function stepPlaceText(step: StepResult, ownFile: string | undefined): string {
  const own = placeText(step, ownFile);
  return step.failedAt === undefined ? `at ${own}` : `at ${placeText(step.failedAt, ownFile)}, called from ${own}`;
}

/** Where a test, crawl or threshold is written, or `null` in a report from before lines were kept. */
export function linePlaceText(line: number | undefined, ownFile: string | undefined): string | null {
  return line === undefined ? null : `at ${placeText({ line }, ownFile)}`;
}
