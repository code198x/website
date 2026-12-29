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

test('Learn shows the exact stage earned and saves it across a refresh', async ({ page }) => {
  await page.goto('/learn/');
  const quiz = page.locator('.course-question');
  const progress = quiz.getByText(/Stage passed: Two colours per square/);
  await expect(quiz).toHaveAttribute('data-ready', '');
  await expect(progress).toBeHidden();

  await quiz.getByRole('radio', { name: /It would take three colours/ }).check();
  await quiz.getByRole('button', { name: 'Check my answer' }).click();
  await expect(progress).toBeVisible();
  await expect(progress).toContainText('Your progress is saved in this browser.');
  const course = '/systems/sinclair-zx-spectrum/machine/meet-the-machine/';
  await expect(quiz.getByRole('link', { name: 'Continue to one bit of sound' })).toHaveAttribute('href', course + 'one-bit-of-sound/');
  await expect(quiz.getByRole('link', { name: 'Review this stage' })).toHaveAttribute('href', course + 'two-colours-per-square/');
  await expect(quiz.getByRole('link', { name: 'Try changing the Spectrum yourself' })).toHaveAttribute('href', '/build/');

  await page.reload();
  await expect(progress).toBeVisible();
  await page.getByRole('link', { name: 'See all of Meet the Machine' }).click();
  const passed = page.locator('.course-contents li[data-state=passed]');
  await expect(passed).toHaveCount(1);
  await expect(passed).toHaveAttribute('data-stage', 'two-colours-per-square');
});

test('Learn lets readers choose a skill and see the lesson details before opening it', async ({ page, isMobile }) => {
  await page.goto('/learn/');
  await expect(page.getByRole('link', { name: 'Change the Spectrum’s colours' })).toBeVisible();
  const skills = page.getByRole('region', { name: 'Start with a question' });
  const choices = [
    ['How do I draw a picture?', 'Building pictures from blocks', 'ZX Spectrum · BASIC · about 7 minutes'],
    ['How do I draw a picture?', 'A place on the screen', 'BBC Micro · BASIC · about 6 minutes · setup needed'],
    ['How does a program choose?', 'Making a decision', 'ZX Spectrum · BASIC · about 6 minutes'],
    ['How does a program choose?', 'Lit or dark', 'BBC Micro · BASIC · about 7 minutes · setup needed'],
  ];
  await expect(skills.getByRole('heading', { level: 3 })).toHaveCount(2);
  await expect(skills.getByRole('link')).toHaveCount(choices.length);

  for (const [question, title, details] of choices) {
    const group = skills.locator('.skill-question').filter({ has: page.getByRole('heading', { name: question }) });
    const link = group.getByRole('link', { name: `${title} ${details}`, exact: true });
    await expect(link).toBeVisible();
    if (isMobile) {
      await link.tap();
    } else {
      await link.focus();
      await expect(link).toBeFocused();
      await page.keyboard.press('Enter');
    }
    await expect(page.getByRole('heading', { level: 1, name: title, exact: true })).toBeVisible();
    await page.goBack();
    await expect(skills).toBeVisible();
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

for (const { answer, explanation, diagram } of [
  { answer: 'White is brighter than red', explanation: 'Brightness does not decide it', diagram: 'the same square can use either ink' },
  { answer: "The Spectrum can't show white and red", explanation: 'as long as they are in different squares', diagram: 'White ghost on the left, red bricks on the right' },
  { answer: 'Whatever is drawn last', explanation: 'The bricks are not rubbed out', diagram: 'keep the same lit pixels' },
]) {
  test(`Learn illustrates why “${answer}” is wrong and offers a fresh question`, async ({ page, isMobile }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/learn/');
    const quiz = page.locator('.course-question');
    await expect(quiz).toHaveAttribute('data-ready', '');
    const choice = quiz.getByRole('radio', { name: new RegExp(answer, 'i') });
    const check = quiz.getByRole('button', { name: 'Check my answer' });
    const status = quiz.getByRole('status');
    await expect(status).toHaveAttribute('aria-live', 'polite');
    await expect(quiz.getByRole('figure')).toHaveCount(0);

    if (isMobile) {
      await quiz.locator('label').filter({ hasText: answer }).tap();
      await check.tap();
    } else {
      await choice.focus();
      await page.keyboard.press('Space');
      await page.keyboard.press('Tab');
      await expect(check).toBeFocused();
      await page.keyboard.press('Enter');
    }

    await expect(status).toContainText(explanation);
    await expect(quiz.getByRole('figure')).toHaveCount(1);
    await expect(quiz.getByRole('figure')).toContainText(new RegExp(diagram, 'i'));
    await expect(choice).toBeDisabled();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

    const retry = quiz.getByRole('button', { name: 'Try another question' });
    if (isMobile) await retry.tap();
    else {
      await page.keyboard.press('Tab');
      await expect(retry).toBeFocused();
      await page.keyboard.press('Enter');
    }
    await expect(quiz.getByRole('group', { name: /A red figure walks/ })).toBeVisible();
    await expect(quiz.getByRole('radio').first()).toBeFocused();
    await expect(quiz.getByRole('figure')).toHaveCount(0);
    await expect(status).toBeEmpty();
  });
}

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
  await expect(page.locator('.opening').getByRole('button',{name:'Play',exact:true})).toHaveCount(1);
  const cards=page.locator('.games a');
  await expect(cards.filter({hasText:'Bring your own ROM'})).toHaveCount(2);
  // Games that need the visitor's ROM files come after those that don't.
  expect((await cards.allTextContents()).map(text=>text.includes('Bring your own ROM'))).toEqual([false,false,true,true]);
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
  await page.getByRole('button',{name:'Play',exact:true}).click();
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
  await page.goto('/systems/sinclair-zx-spectrum/basic/sonar/unit-04-read-the-sonar/');
  await expect(page.locator('.runit')).toBeVisible();
  await expect(note).toHaveCount(0);
  // Flock's own page has its note beside the title.
  await page.goto('/play/flock/');
  await expect(page.locator('.needs')).toContainText('AROS');
  await expect(note).toHaveCount(0);
});

test('every game shows its picture and one Play button, with the rest folded away',async({page})=>{
  for(const game of ['meteor-storm','locksmith','dash','flock','safe-cracker']){
    await page.goto('/play/'+game+'/');
    const play=page.getByRole('button',{name:'Play',exact:true});
    await expect(play).toHaveCount(1);
    await expect(play).toBeEnabled();
    // On screen without scrolling, however tall the picture is.
    await expect(play).toBeInViewport({ratio:1});
    const picture=page.locator('.game-stage').locator('.h-screen img, .sandbox-screen');
    await expect(picture).toBeVisible();
    if(game==='meteor-storm')await expect(picture).toHaveCSS('background-image',/voyage-storm-2-flight/);
    else expect(await picture.evaluate((img:HTMLImageElement)=>img.decode().then(()=>img.naturalWidth))).toBeGreaterThan(0);
    const tools=page.locator('.game-tools');
    await expect(tools).not.toHaveAttribute('open');
    await expect(page.getByRole('link',{name:/^Download/})).toHaveCount(0);
    await expect(page.getByRole('button',{name:/Assemble|Run |Download|Revert/})).toHaveCount(0);
    await tools.locator('> summary').click();
    if(game==='locksmith')await expect(tools.getByRole('button',{name:'Run this code'})).toBeVisible();
    else await expect(tools.getByText(/^Download/).filter({visible:true}).first()).toBeVisible();
  }
});

test('Play starts a game with one press, and closing it keeps your place',async({page})=>{
  await page.goto('/play/dash/');
  await page.locator('.game-play-button').click();
  await expect(page.getByRole('dialog',{name:'Play Dash'})).toBeVisible();
  const pause=page.locator('emu198x-player #pause');
  await expect(pause).toBeVisible({timeout:20_000});
  // Neither a second button to press nor the console's own demo.
  await expect(page.locator('emu198x-player #run-example')).toBeHidden();
  await page.locator('.rp-close').click();
  await expect(page.locator('.game-play-button')).toHaveText('Back to the game');
  await expect(pause).toHaveText('Resume');
  await page.locator('.game-play-button').click();
  await expect(pause).toHaveText('Pause');

  // Closed before it has started, it still ends up paused.
  await page.reload();
  await page.locator('.game-play-button').click();
  await expect(page.getByRole('dialog',{name:'Play Dash'})).toBeVisible();
  await page.locator('.rp-close').click();
  await expect(page.locator('.game-play-button')).toHaveText('Back to the game',{timeout:20_000});
  await expect(pause).toHaveText('Resume');

  await page.goto('/play/meteor-storm/');
  await page.locator('.game-play-button').click();
  await expect(page.locator('.game-play-button')).toHaveText('Start again',{timeout:20_000});
  await expect(page.locator('.sandbox-screen')).toBeFocused();

  await page.goto('/play/locksmith/');
  await page.locator('.game-play-button').click();
  await expect(page.getByRole('dialog',{name:'Locksmith'})).toBeVisible();
  await expect(page.locator('.machine-status')).toHaveText('Running.',{timeout:20_000});
  await page.getByRole('button',{name:'Close and return'}).click();
  await expect(page.locator('.game-play-button')).toHaveText('Back to the game');
  await page.locator('.game-play-button').click();
  await expect(page.locator('.machine-status')).toHaveText('Running.');
});

test('a game that needs ROM files asks for them when you press Play',async({page})=>{
  await page.goto('/play/flock/');
  await page.locator('.game-play-button').click();
  await expect(page.getByRole('dialog',{name:'Play Flock'})).toBeVisible();
  // The choosers stand where the screen will be, with Start in view.
  const player=page.locator('emu198x-player');
  await expect(player.locator('#kickstart')).toBeInViewport();
  await expect(player.locator('#boot')).toBeInViewport();
  await expect(player.getByText('We don’t supply them')).toBeVisible();
  await expect(player.getByRole('link',{name:'AROS'})).toBeVisible();
  await expect(player.locator('#screen')).toBeHidden();
  await page.locator('.rp-close').click();
  await expect(page.locator('.game-play-button')).toHaveText('Play');
});

test('a C64 game with no disk does not ask for the disk drive ROM',async({page})=>{
  await page.goto('/play/safe-cracker/');
  await page.locator('.game-play-button').click();
  const player=page.locator('emu198x-player');
  await expect(player.locator('#kernal')).toBeVisible();
  // Safe Cracker is a PRG, so the 1541 has nothing to read.
  await expect(player.locator('#drive')).toHaveCount(1);
  await expect(player.locator('#drive')).toBeHidden();
  await expect(player.locator('#boot')).toBeInViewport();
});

for (const route of ['/play/', '/play/meteor-storm/']) {
  test(`Meteor Storm on ${route} can retry and explore without losing a saved draft`,async({page})=>{
    await page.goto(route);
    const play = page.locator('.game-play-button');
    const source = page.locator('.sandbox-source');
    const tools = page.locator('.game-tools > summary');
    const explore = page.getByRole('link',{name:'Was that really a hit?'});
    await expect(play).toBeEnabled();
    await expect(explore).toBeVisible();
    await tools.click();
    await expect(source).toBeEditable();
    const draft = await source.evaluate((editor: HTMLTextAreaElement) => {
      editor.value = '; mine\n' + editor.value;
      editor.dispatchEvent(new Event('input',{bubbles:true}));
      return editor.value;
    });
    await expect(page.locator('.sandbox-draft-status')).toContainText('Draft saved');

    await explore.focus();
    await expect(explore).toBeFocused();
    await explore.press('Enter');
    await expect(page).toHaveURL('/understand/#meteor-storm-collision');
    const experiment = page.locator('meteor-storm-collision');
    await expect(experiment).toHaveAttribute('data-ready','');
    await experiment.getByRole('button',{name:/Shared pixels/}).click();
    await expect(experiment.locator('[data-draws=pixels]')).toBeVisible();
    if (route === '/play/') await page.goBack();
    else await page.getByRole('link',{name:'Play Meteor Storm →',exact:true}).click();
    await expect(page).toHaveURL(route);

    await play.click();
    await expect(play).toHaveText('Start again',{timeout:20_000});
    const screen = page.locator('.sandbox-screen');
    await screen.evaluate(element => element.setAttribute('data-before-retry',''));
    const retry = page.getByRole('button',{name:'R · Retry result'});
    await retry.focus();
    await page.keyboard.down('Enter');
    await expect(retry).toHaveAttribute('data-held','true');
    await page.keyboard.up('Enter');
    await expect(retry).toHaveAttribute('data-held','false');
    await expect(screen).toHaveAttribute('data-before-retry','');

    if (!await source.isVisible()) await tools.click();
    const restore = page.getByRole('button',{name:'Restore draft'});
    if (await restore.isVisible()) await restore.click();
    await expect(source).toHaveValue(draft);
  });
}

test('each opening puts the thing to do before the links away',async({page})=>{
  for(const [route,thing] of [['play','.game-play-button'],['learn','.course-question'],['build','.listing-run'],['understand','meteor-storm-collision']]){
    await page.goto('/'+route+'/');
    const bottom=await page.locator('.opening .doing '+thing).evaluate(e=>e.getBoundingClientRect().bottom);
    const onward=page.locator('.opening .onward a');
    expect(await onward.count()).toBeGreaterThan(0);
    // Side by side on a wide screen; on a phone the links come underneath.
    if(page.viewportSize()!.width<850)expect((await onward.first().boundingBox())!.y).toBeGreaterThanOrEqual(bottom);
    else await expect(page.locator('.opening .doing '+thing)).toBeInViewport();
  }
});

test('each activity links directly to C64, NES and Amiga after its opening', async ({ page, isMobile }) => {
  const destinations = [
    ['Commodore 64', 'commodore-64', /Commodore 64/i],
    ['NES', 'nintendo-entertainment-system', /Nintendo Entertainment System/i],
    ['Amiga', 'commodore-amiga', /Amiga/i],
  ];
  const shortcuts = page.getByRole('navigation', { name: 'Other machines' });
  for (const activity of ['learn', 'build', 'understand', 'play']) {
    await page.goto(`/${activity}/`);
    await expect(shortcuts.getByRole('link')).toHaveCount(destinations.length);
    for (const [name, slug] of destinations) {
      await expect(shortcuts.getByRole('link', { name, exact: true })).toHaveAttribute('href', `/systems/${slug}/`);
    }
    const opening = await page.locator('.opening').boundingBox();
    const machineLinks = await shortcuts.boundingBox();
    expect(machineLinks!.y).toBeGreaterThanOrEqual(opening!.y + opening!.height);
  }

  await expect(page.locator('.opening .game-play-button')).toBeInViewport();
  for (const [name, slug, heading] of destinations) {
    const link = shortcuts.getByRole('link', { name, exact: true });
    if (isMobile) {
      await link.tap();
    } else {
      await link.focus();
      await expect(link).toBeFocused();
      await page.keyboard.press('Enter');
    }
    await expect(page).toHaveURL(`/systems/${slug}/`);
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
    await page.goBack();
  }
});

test('Understand accepts different puzzle solutions and can hint or reset', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/understand/');
  const experiment = page.locator('meteor-storm-collision');
  const scene = experiment.getByRole('application');
  const rock = experiment.locator('[data-rock]');
  const message = experiment.locator('[data-puzzle-message]');
  await expect(experiment).toHaveAttribute('data-ready', '');
  await expect(message).toHaveAttribute('aria-live', 'polite');
  await expect(rock).toHaveCSS('touch-action', 'none');

  await scene.focus();
  for (let step = 0; step < 2; step++) await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowDown');
  await expect(experiment.locator('.verdict')).toHaveText(['Hit', 'Hit', 'Miss']);
  await expect(message).toBeEmpty(); // The nearest pixels still touch.
  await page.keyboard.press('ArrowRight');
  await expect(message).toContainText('Solved');
  await expect(rock).toHaveAttribute('transform', 'translate(14 -6)');
  await page.keyboard.press('ArrowRight');
  await expect(message).toContainText('Solved');
  await expect(rock).toHaveAttribute('transform', 'translate(15 -6)');

  await experiment.getByRole('button', { name: 'Reset' }).click();
  await expect(message).toBeEmpty();
  await expect(rock).toHaveAttribute('transform', 'translate(11 -7)');
  await experiment.getByRole('button', { name: 'Get a hint' }).click();
  await expect(message).toContainText('Look for a gap');
  await expect(rock).toHaveAttribute('transform', 'translate(11 -7)');
  const nudge = experiment.getByRole('button', { name: 'Nudge the rock' });
  await nudge.click();
  await expect(rock).toHaveAttribute('transform', 'translate(12 -7)');
  await expect(message).toContainText('Look for a gap');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('the collision experiment fits one screen, with its controls and verdicts',async({page})=>{
  await page.goto('/understand/');
  const experiment=page.locator('meteor-storm-collision');
  await expect(experiment).toHaveAttribute('data-ready','');
  for(const part of ['.scene','[data-controls]','.rules'])await expect(experiment.locator(part)).toBeInViewport({ratio:1});
  // Wherever the rule's own words are, choosing it shows them.
  await experiment.getByRole('button',{name:/Shared pixels/}).click();
  await expect(experiment.getByText('Any pixel that belongs to both.').filter({visible:true})).toHaveCount(1);
  await expect(experiment.locator('[data-draws=pixels]')).toBeVisible();
});

test('a running game shows its whole screen, its keys and the sound switch, and Space stays in the game',async({page})=>{
  for(const address of ['/play/','/play/meteor-storm/']){
    await page.goto(address);
    await page.locator('.game-play-button').click();
    await expect(page.locator('.game-play-button')).toHaveText('Start again',{timeout:20_000});
    for(const part of ['.game-play-button','.sandbox-sound','.sandbox-screen','.meteor-keys'])
      await expect(page.locator(part)).toBeInViewport({ratio:1});
    const before=await page.evaluate(()=>scrollY);
    await page.keyboard.press('Space',{delay:150});
    await page.waitForTimeout(300);
    expect(await page.evaluate(()=>scrollY)).toBe(before);
  }
  // Too short for everything: the screen and its keys matter more than the button above them.
  await page.setViewportSize({width:1280,height:720});
  await page.goto('/play/');
  await page.locator('.game-play-button').click();
  await expect(page.locator('.game-play-button')).toHaveText('Start again',{timeout:20_000});
  for(const part of ['.sandbox-screen','.meteor-keys'])await expect(page.locator(part)).toBeInViewport({ratio:1});
});

test('two thumbs hold steering and boost together, and nothing stays held when the page goes away',async({page,isMobile})=>{
  test.skip(!isMobile,'needs a touch screen');
  await page.goto('/play/meteor-storm/');
  await page.locator('.game-play-button').tap();
  await expect(page.locator('.game-play-button')).toHaveText('Start again',{timeout:20_000});
  const centre=async(key:string)=>{const box=(await page.locator(`[data-key="${key}"]`).boundingBox())!;return {x:box.x+box.width/2,y:box.y+box.height/2};};
  const [left,boost]=[await centre('KeyO'),await centre('Space')];
  const held=()=>page.locator('[data-key][data-held="true"]').evaluateAll(buttons=>buttons.map(b=>(b as HTMLElement).dataset.key));
  const cdp=await page.context().newCDPSession(page);
  const touch=(type:'touchStart'|'touchMove'|'touchEnd'|'touchCancel',points:{x:number;y:number;id:number}[])=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});
  await touch('touchStart',[{...left,id:1}]);
  await touch('touchStart',[{...left,id:1},{...boost,id:2}]);
  await expect.poll(held).toEqual(['KeyO','Space']);
  // Lifting one finger lets go of its key only.
  await touch('touchEnd',[{...boost,id:2}]);
  await expect.poll(held).toEqual(['KeyO']);
  await touch('touchEnd',[]);
  await expect.poll(held).toEqual([]);
  // Retry and Title are on a row of their own, below the thumbs.
  const [steer,session]=[await page.locator('.meteor-steer').boundingBox(),await page.locator('.meteor-session').boundingBox()];
  expect(session!.y).toBeGreaterThan(steer!.y+steer!.height+16);
  await touch('touchStart',[{...left,id:3}]);
  await expect.poll(held).toEqual(['KeyO']);
  await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));});
  await expect.poll(held).toEqual([]);
  await touch('touchEnd',[]);
});

test('on a phone turned on its side, the screen sits between the thumbs',async({page,isMobile})=>{
  test.skip(!isMobile,'needs a touch screen');
  await page.setViewportSize({width:851,height:393});
  await page.goto('/play/meteor-storm/');
  await page.locator('.game-play-button').tap();
  await expect(page.locator('.game-play-button')).toHaveText('Start again',{timeout:20_000});
  for(const part of ['.game-play-button','.sandbox-screen','.meteor-steer','.meteor-boost','.meteor-session'])
    await expect(page.locator(part)).toBeInViewport({ratio:1});
  const [screen,steer,boost]=await Promise.all(['.sandbox-screen','.meteor-steer','.meteor-boost'].map(part=>page.locator(part).boundingBox()));
  expect(steer!.x+steer!.width).toBeLessThan(screen!.x);
  expect(boost!.x).toBeGreaterThan(screen!.x+screen!.width);
});
