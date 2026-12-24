/** Stage 18 of Meet BBC BASIC: a sound for a bed, a line and the end of the board. */
import type { BbcStageMachine } from '../../../../lib/course-check';
import { bbcCheck, fail, pass } from '../../../../lib/course-check';
import { broken, complaint } from '../shove';

/** Distances that put a coin in beds 1 to 5, on a line, and off the end. */
const BEDS = [13, 18, 23, 28, 33];
const LINE = 16;
const OFF = 40;

export default bbcCheck({
  run: {
    frames: 150,
    // The shove is the learner's. The bar, the slide and most of the wait are left out, and D% says how far it goes.
    before: [
      '    0 MODE 1:polish=.03:player%=1:one%=0:two%=0:PROCboard:END',
      '    1 DEF PROCmeter:power%=1:ENDPROC',
      '    2 DEF PROCslide(end%,y%):ENDPROC',
      '    3 DEF FNdistance(power%)=D%',
      '    4 DEF PROCwait(t%):TIME=0:REPEAT UNTIL TIME>=t%/2:ENDPROC',
    ].join('\n'),
    commands: [...BEDS, LINE, OFF].map((far) => `D%=${far}:PROCshove(7)`),
  },
  test(machine) {
    const [set, ...shoves] = machine.moments();
    const wrong = broken(set);
    if (wrong) return wrong;
    const problem = shoves.map(complaint).find(Boolean);
    if (problem) return fail(`The check made a shove of its own, and the BBC Micro said ${problem}. SOUND takes four numbers, with commas between them.`);
    const heard = shoves.map((shove: BbcStageMachine) => shove.sound());
    const beds = heard.slice(0, BEDS.length);
    const [line, off] = heard.slice(BEDS.length);
    if (heard.every((notes) => !notes.length)) return fail("The check made seven shoves, and they were all silent. The second number of SOUND is how loud it is: it counts down, so -15 is loud and 0 is silent. A number above 0 asks for something else, an envelope.");
    const dumb = beds.findIndex((notes) => !notes.some(({ channel }) => channel > 0));
    if (dumb >= 0) return fail(`A coin in bed ${dumb + 1} made no note. Channels 1, 2 and 3 play notes.`);
    const tops = beds.map((notes) => Math.max(...notes.filter(({ channel }) => channel > 0).map(({ pitch }) => pitch)));
    const flat = tops.findIndex((pitch, bed) => bed > 0 && pitch <= tops[bed - 1]);
    if (flat > 0) return fail(`Bed ${flat + 1} should have a higher note than bed ${flat}, and it hasn't. Work the pitch out from score%.`);
    if (!line.length) return fail('A coin on a line made no sound. It should have a low note.');
    const low = line.filter(({ channel }) => channel > 0).map(({ pitch }) => pitch);
    if (!low.length) return fail('A coin on a line should have a note, from channel 1, 2 or 3.');
    if (Math.max(...low) >= tops[0]) return fail('The note for a line should be lower than the one for bed 1. A smaller pitch is a lower note.');
    if (!off.length) return fail('A coin off the end made no sound. It should clatter.');
    if (!off.some(({ channel }) => channel === 0)) return fail('A coin off the end should clatter, and yours plays a note. Noise comes from channel 0.');
    return pass('Five beds, each higher than the last. A low note for a line, and a clatter off the end.');
  },
});
