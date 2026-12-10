// The table's layout: where the walls, slingshots, bumpers, ramps, targets and drains sit. Pure
// geometry in the 1280x720 logical field, so the physics and the renderer read one description of
// the table and can never disagree about where something is.
//
// The shape is a classic fan table: a wide top that funnels the ball down through the bumpers
// into the middle, and two inlanes at the bottom that return a ball to the flippers. The side
// walls slope inward, so a ball that reaches a side is fed back toward the middle instead of
// rolling straight down into an outlane.

import { FIELD } from './config.js';

/** The playfield the ball moves in, inside the cabinet's walls. */
export const PLAY = {
  left: 40,
  right: 1240,
  top: 40,
  // The apron at the bottom: below this the ball is in the drain.
  bottom: 740,
};

/** A circular bumper: the ball bounces off the outside and the bumper scores and kicks it. */
export const BUMPERS = [
  { id: 'left', x: 470, y: 310, radius: 34, points: 100, kick: 400, colour: '#4fc3f7' },
  { id: 'right', x: 810, y: 310, radius: 34, points: 100, kick: 400, colour: '#4fc3f7' },
  { id: 'top', x: 640, y: 210, radius: 38, points: 250, kick: 440, colour: '#f2c94c' },
];

/** The two slingshots above the flippers: a triangular face that kicks the ball back up. */
export const SLINGSHOTS = [
  { id: 'left', ax: 250, ay: 500, bx: 380, by: 585, cx: 250, cy: 620, points: 50, kick: 280 },
  { id: 'right', ax: 1030, ay: 500, bx: 900, by: 585, cx: 1030, cy: 620, points: 50, kick: 280 },
];

/**
 * The flippers pivot here; their tips sweep through `restAngle` to `upAngle`. Each reaches almost
 * to the centre line, so the drain between them is a narrow gap a ball has to be beaten into,
 * not the default way down. At rest their tips sit about 130 px apart.
 */
export const FLIPPERS = {
  left: { px: 300, py: 620, length: 336, width: 26, restAngle: 0.20, upAngle: 0.00 },
  right: { px: 980, py: 620, length: 336, width: 26, restAngle: Math.PI - 0.20, upAngle: Math.PI - 0.00 },
};

/** Two round drop targets beside the top bumper: knock both down to light the ramp. */
export const TARGETS = [
  { id: 'left', x: 545, y: 175, radius: 16, points: 300 },
  { id: 'right', x: 735, y: 175, radius: 16, points: 300 },
];

/** The ramp's mouth, up the left side; a lit ramp pays a bonus and sends the ball back down. */
export const RAMP = { x: 120, y: 300, width: 26, height: 120, points: 1500 };

/** The drain: the gap between the flippers. A ball that falls through costs a ball. */
export const DRAIN = { left: 430, right: 850, y: 748 };

/**
 * The lane walls. The side walls slope inward from the top corners to the flipper pivots, so a
 * ball rolling down a side is carried toward the middle and lands on a flipper instead of
 * dropping into an outlane. There are no outlanes: this table drains only between the flippers.
 */
export const WALLS = [
  // The rounded top: two slopes up to a flat crown, so a ball thrown up a side rolls over and
  // comes back down into the bumpers rather than hugging a wall.
  { x1: PLAY.left, y1: 330, x2: 210, y2: 120 },
  { x1: 210, y1: 120, x2: 1070, y2: 120 },
  { x1: 1070, y1: 120, x2: PLAY.right, y2: 330 },
  // The inward-sloping side walls, from the top corners down to the flipper pivots.
  { x1: PLAY.left, y1: 330, x2: 300, y2: 660 },
  { x1: PLAY.right, y1: 330, x2: 980, y2: 660 },
];

/** A pin: a small static circle the ball bounces off without scoring. */
export const PINS = [
  { x: 640, y: 430, radius: 14 },
  { x: 390, y: 220, radius: 12 },
  { x: 890, y: 220, radius: 12 },
];

/**
 * Where a new ball is launched from, and the speed it is launched at. The ball enters just above
 * the drain, between the flippers, and is thrown straight up the middle into the bumper cluster,
 * so every ball starts in play rather than being shot up a side wall and lost.
 */
export const LAUNCH = { x: 640, y: 640, speed: 780 };

/** The shooter lane: the channel the ball is served from, drawn up the right side. */
export const SHOOTER = { x: 1150, y: 300, width: 56, height: 380 };
