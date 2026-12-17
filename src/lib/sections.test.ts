import { describe, it, expect } from 'vitest';
import { contentPath, getAllSections } from './sections';

describe('contentPath', () => {
  it('puts system lessons under /systems/', () => {
    expect(contentPath('sinclair-zx-spectrum/basic/sonar/unit-04-read-the-sonar'))
      .toBe('/systems/sinclair-zx-spectrum/basic/sonar/unit-04-read-the-sonar');
  });

  it('leaves every section at the site root', () => {
    for (const section of getAllSections()) {
      expect(contentPath(`${section.slug}/some-module/unit-01`)).toBe(`/${section.slug}/some-module/unit-01`);
    }
  });
});
