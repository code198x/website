/**
 * Courses being built, keyed like the published ones in ./index.ts. A draft
 * has pages only on the development server, under /catalogue/course/, and no
 * place in a track. It moves to ./index.ts when its last stage is built.
 */
import type { CourseData } from '../lib/course-data';
import { course as meetBbcBasic } from './acorn-bbc-micro/meet-bbc-basic/course';
import { course as meetAssembly } from './sinclair-zx-spectrum/meet-assembly/course';

export const drafts: Record<string, CourseData> = {
  'sinclair-zx-spectrum/assembly/meet-assembly': meetAssembly,
  'bbc-micro/basic/meet-bbc-basic': meetBbcBasic,
};

/** A draft's address on the development server. */
export function draftAddress(key: string): string {
  return `/catalogue/course/${key.split('/').at(-1)}/`;
}
