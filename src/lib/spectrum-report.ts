/** The report a Spectrum's BASIC leaves at the bottom of the screen when it stops. */
import type { Report } from './course-check';

/** The parts of a Spectrum needed to read its report. */
export interface ReportSource {
  readMemory(address: number, length: number): Uint8Array;
  query(path: string): string;
}

const ERR_NR = 23610;
const REPORT_CODES = '0123456789ABCDEFGHIJKLMNOPQR';

/** The screen's text, one string per character row. */
export const screenText = (machine: Pick<ReportSource, 'query'>) => JSON.parse(machine.query('screen.text.lines')) as string[];

/**
 * The report on the screen's bottom lines, if ERR_NR agrees with it. A
 * running program has ERR_NR at 255, the same as `0 OK`, so the screen is
 * what tells a finished program from a running one.
 */
export function readReport(machine: ReportSource): Report | undefined {
  const code = REPORT_CODES[(machine.readMemory(ERR_NR, 1)[0] + 1) & 0xff];
  const lines = screenText(machine).slice(-2);
  for (const line of lines.reverse()) {
    const found = /^([0-9A-R]) (.+), (\d+):(\d+)\s*$/.exec(line);
    if (found && found[1] === code) return { code, message: found[2], line: Number(found[3]), statement: Number(found[4]) };
  }
  return undefined;
}
