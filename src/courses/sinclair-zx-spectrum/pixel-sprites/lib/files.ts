/**
 * The course's companion files: finished routines and data a stage's program
 * includes by name, so its editor shows only the part the stage is about.
 * Each stage's check lists the ones its program uses.
 */
import address from './address.inc?raw';
import flip from './flip.inc?raw';
import helpers from './helpers.inc?raw';
import plot from './plot.inc?raw';
import ship from './ship.inc?raw';
import starfield from './starfield.inc?raw';
import stars from './stars.inc?raw';

/** `clear`, and `show`, which draws two bytes large. */
export const HELPERS = { 'helpers.inc': helpers };
/** `pixel_address` and `next_row`, finished in stage 3. */
export const ADDRESS = { 'address.inc': address };
/** `plot`, which stage 4 explains. */
export const PLOT = { 'plot.inc': plot };
/** `draw_stars`, finished in stage 4, and the table it reads. */
export const STARFIELD = { 'starfield.inc': starfield, 'stars.inc': stars };
/** The table of stars alone. */
export const STAR_TABLE = { 'stars.inc': stars };
/** The ship's eight shifted copies. */
export const SHIP_COPIES = { 'ship.inc': ship };
/** Stage 5's `draw_ship`, changed to flip pixels. */
export const FLIP = { 'flip.inc': flip };
