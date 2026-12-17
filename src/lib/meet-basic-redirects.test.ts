import { describe, expect, it } from 'vitest';
import { course } from '../courses/sinclair-zx-spectrum/meet-basic/course';
import { stagePath } from './course-data';
import { MEET_BASIC_STAGES, meetBasicRedirects } from './meet-basic-redirects.mjs';
import { basicRetirementRedirects } from './basic-retirement-redirects.mjs';
import { crashLiveRedirects } from './crash-live-redirects.mjs';

const COURSE = '/systems/sinclair-zx-spectrum/basic/meet-basic/';
const bare = (address: string) => address.replace(/[#?].*$/, '').replace(/\/$/, '');

describe('meetBasicRedirects', () => {
  const stages = course.stages.map((stage) => `${COURSE}${stagePath(stage)}`);

  it('sends each of the fifteen lessons to a stage the course has', () => {
    expect(Object.keys(MEET_BASIC_STAGES)).toHaveLength(15);
    for (const [lesson, stage] of Object.entries(MEET_BASIC_STAGES)) expect(stages, lesson).toContain(stage);
  });

  it('never sends one redirect to another', () => {
    const replaced = new Set(Object.keys(meetBasicRedirects()).map(bare));
    const all: Record<string, string> = { ...meetBasicRedirects(), ...basicRetirementRedirects, ...crashLiveRedirects };
    expect(Object.entries(all).filter(([, to]) => replaced.has(bare(to)))).toEqual([]);
  });
});
