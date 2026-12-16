import {test,expect} from '@playwright/test';

test('four first experiences work from the homepage',async({page})=>{
  await page.goto('/');
  await expect(page.locator('.play-capture')).toHaveCount(4);
  for (const route of ['play','learn','build','understand']) {
    await page.locator('.directions a[href="/'+route+'/"]').click();
    await expect(page.locator('.activity h1')).toHaveText(new RegExp(route,'i'));
    await expect(page.locator('.nav-links a[aria-current=page]')).toHaveAttribute('href','/'+route);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    const cards = {play:'.games a[href^="/play/"]',learn:'.games a[href^="/systems/"]',build:'.games a[href$="#build"]',understand:'.games a[href$="#understand"]'}[route]!;
    expect(await page.locator(cards).count()).toBeGreaterThanOrEqual(4);
    if (route==='play' && await page.locator('.runit-button').count()) {
      await page.locator('.runit-button').click();
      await expect(page.locator('.rp-dialog')).toBeVisible();
      await page.locator('.rp-close').click();
    }
    if (route==='learn') {
      // The opening question is a real stage: passing it here lights it on the course's own page.
      await expect(page.locator('.course-question')).toHaveAttribute('data-ready','');
      await page.locator('.course-question-version:visible .course-question-choice').filter({hasText:'It would take three colours'}).click();
      await page.locator('.course-question-check').click();
      await expect(page.locator('.course-question-verdict')).toContainText('attribute clash');
      await page.goto('/systems/sinclair-zx-spectrum/machine/meet-the-machine/');
      await expect(page.locator('.course-contents li[data-stage=two-colours-per-square]')).toHaveAttribute('data-state','passed');
    }
    if (route==='build') {
      const code=page.locator('.listing-editor textarea');
      await code.fill((await code.inputValue()).replace('Welcome','Hello'));
      await page.locator('.listing-run').click();
      await expect(page.locator('.machine-status')).toContainText('Running',{timeout:15000});
    }
    if (route==='understand') {
      await expect(page.locator('meteor-storm-collision')).toHaveAttribute('data-ready','');
      for(let step=0;step<3;step++) await page.locator('meteor-storm-collision [data-next]').click();
      await expect(page.locator('meteor-storm-collision .verdict')).toHaveText(['Hit','Hit','Miss']);
    }
    await page.goto('/');
  }
});

test('arcade pages offer controls and routes back to the game collection',async({page})=>{
  for(const game of ['safe-cracker','meteor-storm','locksmith','dash','flock']){
    const response=await page.goto('/play/'+game+'/');
    expect(response?.status()).toBe(200);
    await expect(page.locator('.arcade h1')).toHaveCount(1);
    await expect(page.locator('.arcade a[href="/play/"]')).toBeVisible();
    await expect(page.locator('.arcade a[href$="#build"]')).toHaveCount(1);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
});

test('Play and the homepage lead with a game that runs without extra files',async({page})=>{
  await page.goto('/play/');
  await expect(page.locator('.opening .sandbox-run')).toHaveText('Assemble and run');
  const cards=page.locator('.games a');
  await expect(cards.filter({hasText:'Needs your own'})).toHaveCount(2);
  // Games that need the visitor's ROM files come after those that don't.
  expect((await cards.allTextContents()).map(text=>text.includes('Needs your own'))).toEqual([false,false,true,true]);
  for(const game of ['safe-cracker','flock']) {
    await page.goto('/play/'+game+'/');
    await expect(page.locator('.needs a')).toHaveAttribute('href','/setup/roms/');
  }
  await page.goto('/');
  await expect(page.locator('.hero-lead figcaption')).toContainText('Runs here');
});

test('a beginner is sent to the same first lesson from home and Learn',async({page})=>{
  await page.goto('/learn/');
  const lesson=await page.locator('.beginner > a').getAttribute('href');
  await page.goto('/');
  await expect(page.locator('.beginner-entry .action')).toHaveAttribute('href',lesson!);
});

test('games that read the joystick start with the player switch on',async({page})=>{
  await page.goto('/systems/commodore-64/basic/rover/unit-06/');
  await page.getByRole('button',{name:'Run it here'}).click();
  await expect(page.locator('emu198x-player')).toHaveAttribute('joystick','');
  // Safe Cracker needs the keyboard, so nothing may take its Space bar.
  await page.goto('/play/safe-cracker/');
  await page.getByRole('button',{name:'Run it here'}).click();
  await expect(page.locator('emu198x-player')).toBeVisible();
  await expect(page.locator('emu198x-player')).not.toHaveAttribute('joystick');
});

test('lessons say the site supplies no ROMs and name a free one only where it works',async({page})=>{
  const note=page.locator('.runit-rom');
  await page.goto('/systems/commodore-amiga/assembly/flock/unit-01/');
  await expect(note).toContainText('This site doesn’t supply Amiga ROMs.');
  await expect(note.getByRole('link',{name:'AROS, a free replacement'})).toHaveAttribute('href','/setup/roms/#free');
  await page.goto('/systems/commodore-64/assembly/starfield/unit-01/');
  await expect(note.getByRole('link',{name:'Open ROMs, a free replacement'})).toBeVisible();
  // Most C64 BASIC lessons don't work on Open ROMs.
  await page.goto('/systems/commodore-64/basic/rover/unit-06/');
  await expect(note).toContainText('Use your own.');
  await expect(note).not.toContainText('Open ROMs');
  // The Spectrum's ROM comes with the player.
  await page.goto('/systems/sinclair-zx-spectrum/basic/meet-basic/unit-02-remember-and-save/');
  await expect(page.locator('.runit')).toBeVisible();
  await expect(note).toHaveCount(0);
  // Flock's own page has its note beside the title.
  await page.goto('/play/flock/');
  await expect(page.locator('.needs')).toContainText('AROS');
  await expect(note).toHaveCount(0);
});
