/**
 * Every published course, keyed by its place in a track's catalogue:
 * `{system}/{track}/{slug}`. The catalogue (src/content/modules) says where a
 * course sits in its track; the course's own file says what is in it.
 */
import { course as meetBbcBasic } from './acorn-bbc-micro/meet-bbc-basic/course';
import { course as meetBasic } from './sinclair-zx-spectrum/meet-basic/course';
import { course as meetTheMachine } from './sinclair-zx-spectrum/meet-the-machine/course';
import { course as pixelSprites } from './sinclair-zx-spectrum/pixel-sprites/course';

export const courses = {
  'bbc-micro/basic/meet-bbc-basic': meetBbcBasic,
  'sinclair-zx-spectrum/machine/meet-the-machine': meetTheMachine,
  'sinclair-zx-spectrum/basic/meet-basic': meetBasic,
  'sinclair-zx-spectrum/assembly/pixel-sprites': pixelSprites,
} as const;

export type Course = (typeof courses)[keyof typeof courses];

export function findCourse(system: string, track: string, slug: string): Course | undefined {
  return (courses as Record<string, Course>)[`${system}/${track}/${slug}`];
}

/** A course's public address, and the address of each of its stages under it. */
export function courseAddress(key: string): string {
  return `/systems/${key}/`;
}
