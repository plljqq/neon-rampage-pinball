// The ball's physics: a circle against the table's walls, bumpers, slingshots, targets, pins and
// flippers. Every shape is resolved by the same two steps — move the ball out of the shape along
// its normal, then reflect the velocity about that normal and lose a little speed to the bounce —
// so no shape can trap the ball or let it through. Sub-stepping keeps a fast ball from tunnelling.

import { FIELD } from './config.js';
import { BUMPERS, DRAIN, PINS, PLAY, RAMP, SLINGSHOTS, TARGETS, WALLS } from './table.js';

/** How much speed a bounce keeps; the rest is what makes the table feel alive rather than frictionless. */
const RESTITUTION = 0.94;
/** A ball slower than this is nudged, so it can never come to rest in the middle of the table. */
const MIN_SPEED = 160;
/** The largest movement resolved in one step; a faster ball is resolved in several. */
const MAX_MOVE = 2;
const BALL_RADIUS = 11;
const GRAVITY = 620;

export const EVENT_BUMPER = 1;
export const EVENT_SLINGSHOT = 2;
export const EVENT_TARGET = 4;
export const EVENT_RAMP = 8;
export const EVENT_DRAIN = 16;

/** Where the ball is, how fast, and the state each movable part of the table is in. */
export function createBall(x, y, vx, vy) {
  return { x, y, vx, vy, radius: BALL_RADIUS, active: true };
}

/** The flippers' angles this step, given which are held: each swings toward its up angle and back. */
export function flipperAngle(flipper, held, dt) {
  const speed = held ? 18 : 9;
  const target = held ? flipper.upAngle : flipper.restAngle;
  const angle = flipper.angle ?? flipper.restAngle;
  const delta = target - angle;
  const step = speed * dt;
  return Math.abs(delta) <= step ? target : angle + Math.sign(delta) * step;
}

/** A flipper's tip, where its length ends: the far end of the segment the ball bounces off. */
export function flipperTip(flipper) {
  return {
    x: flipper.px + Math.cos(flipper.angle) * flipper.length,
    y: flipper.py + Math.sin(flipper.angle) * flipper.length,
  };
}

/** Push `ball` out of the circle (cx, cy, r) if it overlaps, and bounce it; returns true on contact. */
function bounceCircle(ball, cx, cy, r, restitution = RESTITUTION) {
  const dx = ball.x - cx;
  const dy = ball.y - cy;
  const reach = r + ball.radius;
  const distanceSquared = dx * dx + dy * dy;
  if (distanceSquared >= reach * reach) return false;
  const distance = Math.sqrt(distanceSquared) || 0.0001;
  const nx = dx / distance;
  const ny = dy / distance;
  ball.x = cx + nx * reach;
  ball.y = cy + ny * reach;
  const along = ball.vx * nx + ball.vy * ny;
  if (along < 0) {
    ball.vx -= (1 + restitution) * along * nx;
    ball.vy -= (1 + restitution) * along * ny;
  }
  return true;
}

/** Push `ball` out of the segment (x1,y1)-(x2,y2) with half-width `half`, and bounce it. */
function bounceSegment(ball, x1, y1, x2, y2, half = 0, restitution = RESTITUTION) {
  const ex = x2 - x1;
  const ey = y2 - y1;
  const lengthSquared = ex * ex + ey * ey || 0.0001;
  const t = Math.min(1, Math.max(0, ((ball.x - x1) * ex + (ball.y - y1) * ey) / lengthSquared));
  const px = x1 + ex * t;
  const py = y1 + ey * t;
  const reach = half + ball.radius;
  const dx = ball.x - px;
  const dy = ball.y - py;
  const distanceSquared = dx * dx + dy * dy;
  if (distanceSquared >= reach * reach) return false;
  const distance = Math.sqrt(distanceSquared) || 0.0001;
  const nx = dx / distance;
  const ny = dy / distance;
  ball.x = px + nx * reach;
  ball.y = py + ny * reach;
  const along = ball.vx * nx + ball.vy * ny;
  if (along < 0) {
    ball.vx -= (1 + restitution) * along * nx;
    ball.vy -= (1 + restitution) * along * ny;
  }
  return true;
}

/** Push `ball` back inside the walls of the playfield. */
function bounceWalls(ball) {
  if (ball.x - ball.radius < PLAY.left) {
    ball.x = PLAY.left + ball.radius;
    if (ball.vx < 0) ball.vx = -ball.vx * RESTITUTION;
  } else if (ball.x + ball.radius > PLAY.right) {
    ball.x = PLAY.right - ball.radius;
    if (ball.vx > 0) ball.vx = -ball.vx * RESTITUTION;
  }
  if (ball.y - ball.radius < PLAY.top) {
    ball.y = PLAY.top + ball.radius;
    if (ball.vy < 0) ball.vy = -ball.vy * RESTITUTION;
  }
}

/**
 * Advance the ball one physics step. `held` says which flippers are up ({ left, right }), and
 * `litRamp` whether the ramp pays. Returns the EVENT_* flags for what the ball touched.
 */
export function stepBall(ball, dt, held, state) {
  let events = 0;
  if (!ball.active) return events;

  ball.vy += GRAVITY * dt;

  // One step, split so a fast ball never moves further than it could tunnel through a shape.
  const speed = Math.hypot(ball.vx, ball.vy);
  const parts = Math.max(1, Math.ceil((speed * dt) / MAX_MOVE));
  const slice = dt / parts;
  for (let index = 0; index < parts; index += 1) {
    ball.x += ball.vx * slice;
    ball.y += ball.vy * slice;

    bounceWalls(ball);

    for (const wall of WALLS) bounceSegment(ball, wall.x1, wall.y1, wall.x2, wall.y2, 4);

    for (const pin of PINS) bounceCircle(ball, pin.x, pin.y, pin.radius);

    for (const bumper of BUMPERS) {
      if (!bounceCircle(ball, bumper.x, bumper.y, bumper.radius)) continue;
      // The bumper kicks the ball away from its centre, so a hit always sends it back into play.
      const dx = ball.x - bumper.x;
      const dy = ball.y - bumper.y;
      const distance = Math.hypot(dx, dy) || 0.0001;
      ball.vx = (dx / distance) * bumper.kick;
      ball.vy = (dy / distance) * bumper.kick;
      events |= EVENT_BUMPER;
      state.lastBumper = bumper.id;
    }

    for (const sling of SLINGSHOTS) {
      if (!bounceSegment(ball, sling.ax, sling.ay, sling.bx, sling.by, 2)) continue;
      // The face kicks the ball along its inward normal, up and toward the middle.
      const ex = sling.bx - sling.ax;
      const ey = sling.by - sling.ay;
      const length = Math.hypot(ex, ey) || 0.0001;
      const nx = ey / length;
      const ny = -ex / length;
      const side = Math.sign((ball.x - sling.ax) * nx + (ball.y - sling.ay) * ny) || 1;
      ball.vx = nx * side * sling.kick;
      ball.vy = ny * side * sling.kick;
      events |= EVENT_SLINGSHOT;
    }

    for (const target of TARGETS) {
      if (!bounceCircle(ball, target.x, target.y, target.radius)) continue;
      if (!state.targetsDown.has(target.id)) {
        state.targetsDown.add(target.id);
        events |= EVENT_TARGET;
      }
    }

    // The ramp mouth: a ball entering it is taken out of play and sent back down the left lane.
    if (
      ball.x + ball.radius > RAMP.x && ball.x - ball.radius < RAMP.x + RAMP.width
      && ball.y + ball.radius > RAMP.y && ball.y - ball.radius < RAMP.y + RAMP.height
    ) {
      events |= EVENT_RAMP;
      // Send the ball out of the ramp's top back into the middle of the playfield, not into the
      // top corner: a corner is a wall pocket the ball would circle in forever.
      ball.x = 640;
      ball.y = PLAY.top + 90;
      ball.vx = 90;
      ball.vy = 40;
    }

    // The live flippers, whose angles this step's swing has already moved, never the constants:
    // only the live copies carry `angle`, and their tips are where the ball actually bounces.
    for (const flipper of [state.flippers.left, state.flippers.right]) {
      const tip = flipperTip(flipper);
      if (bounceSegment(ball, flipper.px, flipper.py, tip.x, tip.y, flipper.width / 2, 0.86)) {
        // A swinging flipper adds to the bounce, which is what makes a shot feel like a shot.
        if (held.left || held.right) {
          const boost = flipper.px < FIELD.width / 2 ? 1 : -1;
          ball.vx += boost * 220;
          ball.vy -= 420;
        }
      }
    }
  }

  // A ball that has slowed to a crawl is nudged off its spot, so it never rests mid-table.
  const nowSpeed = Math.hypot(ball.vx, ball.vy);
  if (nowSpeed < MIN_SPEED) {
    const angle = Math.atan2(ball.vy, ball.vx) || -Math.PI / 2;
    ball.vx = Math.cos(angle) * MIN_SPEED;
    ball.vy = Math.sin(angle) * MIN_SPEED;
  }

  // This table has no outlanes: the sloping side walls carry a ball back onto a flipper, so the
  // only way out is through the gap between the flippers.
  const lost = ball.y - ball.radius > DRAIN.y;
  if (lost) {
    ball.active = false;
    events |= EVENT_DRAIN;
  }
  return events;
}
