import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';

/**
 * Accessibility smoke tests — one representative page per template type.
 *
 * Fails on any serious/critical WCAG 2.1 A/AA violation that is NOT in
 * tests/a11y-baseline.json. The baseline captures known pre-existing issues
 * (brand-colour contrast, structural code-block focus) so the suite protects
 * against new regressions while that debt is burned down. Moderate/minor
 * issues are logged for triage but don't break the build.
 */
const PAGES: Record<string, string> = {
  home: '/',
  play: '/play/',
  learn: '/learn/',
  build: '/build/',
  understand: '/understand/',
  'system landing': '/sinclair-zx-spectrum',
  // The `[platform]` stub — 137 machines with no curriculum yet, and the only
  // surface carrying the Asm198x instruction-reference card. It had no a11y
  // coverage at all until that card was added to it.
  'system stub': '/intellivision',
  'module index': '/sinclair-zx-spectrum/basic/touchdown',
  unit: '/sinclair-zx-spectrum/basic/touchdown/unit-03',
  'getting started': '/sinclair-zx-spectrum/getting-started',
  vault: '/vault',
  family: '/family',
  'family emu198x': '/family/emu198x',
  'family asm198x': '/family/asm198x',
  'family cat198x': '/family/cat198x',
  setup: '/setup',
  'setup roms': '/setup/roms',
  'setup native': '/setup/sinclair-zx-spectrum/native',
  'pattern category': '/patterns/category/hardware-access',
  about: '/about',
  browse: '/browse',
  contribute: '/contribute',
  timeline: '/timeline',
  systems: '/systems',
  patterns: '/patterns',
  'patterns platform': '/patterns/platform/sinclair-zx-spectrum',
  'commodore-64 landing': '/commodore-64',
  'crash-live': '/crash-live',
  // The 404 page shows one machine per visit, picked at random; ask for each so
  // neither is left to chance.
  'notfound spectrum': '/404?machine=zx',
  'notfound c64': '/404?machine=c64',
  'commodore-amiga landing': '/commodore-amiga',
  'nintendo landing': '/nintendo-entertainment-system',
  'vault detail': '/vault/hardware/sid-chip',
  // A Vault entry WITH code blocks. sid-chip has none, so the vault-detail gate
  // never saw the dark code surface and missed text sitting on it at 1.14:1.
  'vault detail with code': '/vault/techniques/screen-memory',
  // The C64 native page is the one that actually uses `.step-note code`; the
  // Spectrum page has .step-note but never with code inside it.
  'setup native c64': '/setup/commodore-64/native',
  // Amiga too: it carries the same ROM link, and Amiga orange is the accent the
  // a11y notes single out as hardest to keep above AA.
  'setup native amiga': '/setup/commodore-amiga/native',
  // The browser-player stage and run strip (Task 8): Play/Run stay unclicked,
  // so these check the static markup only, not the live player's shadow DOM.
  'system stage spectrum': '/systems/sinclair-zx-spectrum',
  'system stage vic-20': '/systems/commodore-vic-20',
  'lesson strip c64': '/systems/commodore-64/assembly/starfield/unit-03/',
  'gate: meteor storm 28': '/systems/sinclair-zx-spectrum/assembly/meteor-storm/unit-28',
  'gate: sonar 4': '/systems/sinclair-zx-spectrum/basic/sonar/unit-04-read-the-sonar',
  'course contents: meet basic': '/systems/sinclair-zx-spectrum/basic/meet-basic/',
  'course stage: meet basic polling': '/systems/sinclair-zx-spectrum/basic/meet-basic/keep-moving/polling/',
  'course contents: meet bbc basic': '/systems/bbc-micro/basic/meet-bbc-basic/',
  'course stage: meet bbc basic': '/systems/bbc-micro/basic/meet-bbc-basic/a-word-of-your-own/keep-it/',
  'first session: basic': '/try/spectrum-basic/',
  'lesson strip amiga': '/systems/commodore-amiga/assembly/meet-the-machine/unit-02/',
};

const baseline: { allow: { rule: string; fg?: string }[] } = JSON.parse(
  readFileSync('tests/a11y-baseline.json', 'utf8'),
);

function isBaselined(ruleId: string, node: any): boolean {
  return baseline.allow.some((a) => {
    if (a.rule !== ruleId) return false;
    if (!a.fg) return true;
    const fg: string | undefined = node.any?.[0]?.data?.fgColor;
    return !!fg && fg.toLowerCase() === a.fg.toLowerCase();
  });
}

const THEMES = ['light', 'dark'] as const;

for (const [name, path] of Object.entries(PAGES)) {
  for (const theme of THEMES) {
    test(`a11y: ${name} (${path}) [${theme}]`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem('theme', t), theme);
    await page.goto(path);
    await page.emulateMedia({ colorScheme: theme });
    await page.waitForLoadState('networkidle');

    // Paper leads: a reader who asked for dark still gets the paper ground.
    // toHaveCSS retries, so a soft navigation settling does not fail it.
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(255, 255, 255)');

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    const newViolations: string[] = [];
    for (const v of results.violations) {
      if (v.impact !== 'serious' && v.impact !== 'critical') continue;
      for (const node of v.nodes) {
        if (isBaselined(v.id, node)) continue;
        newViolations.push(`[${v.impact}] ${v.id}: ${node.target.join(' ')}`);
      }
    }

    if (results.violations.length) {
      console.log(
        `\n[a11y] ${name} — ${results.violations.length} violation type(s), ` +
          `${newViolations.length} not baselined:\n` +
          results.violations
            .map((v) => `  [${v.impact}] ${v.id}: ${v.help} (${v.nodes.length} node(s))`)
            .join('\n'),
      );
    }

    expect(
      newViolations,
      `non-baselined serious/critical a11y violations on ${path} [${theme}]`,
    ).toEqual([]);
    });
  }
}
