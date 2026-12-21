import { expect, it } from 'vitest';
import catalog from '../../public/emulators/catalog.json';
import { playerSelection } from './player-selection';

const dragon = catalog.find(entry => entry.id === 'dragon')!;
const coco = catalog.find(entry => entry.id === 'tandy-coco')!;
const shared = {
  ...dragon,
  aliases: [...dragon.aliases, 'tandy-coco'],
  variants: [...dragon.variants, ...coco.variants],
};

it('selects the original CoCo in a shared catalogue', () => {
  expect(playerSelection('tandy-coco', [shared])).toEqual({ entry: shared, variant: 'coco1' });
});

it('prefers the separate CoCo family when both entries advertise it', () => {
  expect(playerSelection('tandy-coco', [shared, coco])).toEqual({ entry: coco, variant: 'coco1' });
});

it('leaves the CoCo stage unavailable when the original model is missing', () => {
  const withoutCoCo1 = { ...shared, variants: shared.variants.filter(variant => variant.id !== 'coco1') };
  expect(playerSelection('tandy-coco', [withoutCoCo1]).entry).toBeUndefined();
});
