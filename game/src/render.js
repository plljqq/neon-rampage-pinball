// Drawing only: the world's state and the current screen in, pixels out. The 1280x720 playfield
// is scaled to fit the window and centred, the margin filled with the backdrop colour. The table
// is drawn from the same layout the physics reads (table.js), so what is seen is what is hit.
import { FIELD, FONT, MONO, PALETTE } from './config.js';
import { BUMPERS, FLIPPERS, PINS, PLAY, RAMP, SHOOTER, SLINGSHOTS, TARGETS, WALLS } from './table.js';
import { flipperTip } from './physics.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const PANEL = { width: 620, top: 150, line: 34, bottom: 74 };

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    const scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.scale = scale;
    view.x = (width - FIELD.width * scale) / 2;
    view.y = (height - FIELD.height * scale) / 2;
  }
  window.addEventListener('resize', resize);
  resize();

  function drawCabinet() {
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);

    // The cabinet: a dark slab with a lighter rail, then the playfield inside it.
    context.fillStyle = PALETTE.cabinet;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.strokeStyle = PALETTE.rail;
    context.lineWidth = 8;
    context.strokeRect(4, 4, FIELD.width - 8, FIELD.height - 8);

    const field = context.createLinearGradient(0, PLAY.top, 0, PLAY.bottom);
    field.addColorStop(0, PALETTE.playfield);
    field.addColorStop(1, PALETTE.playfieldDeep);
    context.fillStyle = field;
    context.fillRect(PLAY.left, PLAY.top, PLAY.right - PLAY.left, PLAY.bottom - PLAY.top);

    // A faint grid over the playfield, the way a real table's playfield art breaks up the space.
    context.strokeStyle = 'rgba(79,195,247,0.05)';
    context.lineWidth = 1;
    context.beginPath();
    for (let x = PLAY.left + 60; x < PLAY.right; x += 60) {
      context.moveTo(x, PLAY.top);
      context.lineTo(x, PLAY.bottom);
    }
    for (let y = PLAY.top + 60; y < PLAY.bottom; y += 60) {
      context.moveTo(PLAY.left, y);
      context.lineTo(PLAY.right, y);
    }
    context.stroke();

    // The playfield's own glow: a soft inner border, so the table looks lit rather than flat.
    const glow = context.createLinearGradient(0, PLAY.top, 0, PLAY.top + 120);
    glow.addColorStop(0, 'rgba(79,195,247,0.10)');
    glow.addColorStop(1, 'rgba(79,195,247,0)');
    context.fillStyle = glow;
    context.fillRect(PLAY.left, PLAY.top, PLAY.right - PLAY.left, 120);
  }

  function drawWalls() {
    context.strokeStyle = PALETTE.rail;
    context.lineWidth = 8;
    context.lineCap = 'round';
    context.beginPath();
    for (const wall of WALLS) {
      context.moveTo(wall.x1, wall.y1);
      context.lineTo(wall.x2, wall.y2);
    }
    context.stroke();
    context.lineCap = 'butt';
  }

  function drawPins() {
    for (const pin of PINS) {
      context.beginPath();
      context.arc(pin.x, pin.y, pin.radius, 0, Math.PI * 2);
      context.fillStyle = PALETTE.rail;
      context.fill();
      context.beginPath();
      context.arc(pin.x, pin.y, pin.radius * 0.5, 0, Math.PI * 2);
      context.fillStyle = PALETTE.muted;
      context.fill();
    }
  }

  function drawBumpers(state) {
    for (const bumper of BUMPERS) {
      const hit = state.lastBumper === bumper.id ? state.bumperFlash : 0;
      const radius = bumper.radius + hit * 8;

      context.beginPath();
      context.arc(bumper.x, bumper.y, radius + 10, 0, Math.PI * 2);
      context.fillStyle = hit > 0 ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.04)';
      context.fill();

      context.beginPath();
      context.arc(bumper.x, bumper.y, radius, 0, Math.PI * 2);
      const glow = context.createRadialGradient(bumper.x, bumper.y - radius * 0.3, radius * 0.1, bumper.x, bumper.y, radius);
      glow.addColorStop(0, '#ffffff');
      glow.addColorStop(0.45, bumper.colour);
      glow.addColorStop(1, hit > 0 ? '#ffffff' : bumper.colour);
      context.fillStyle = glow;
      context.fill();

      context.beginPath();
      context.arc(bumper.x, bumper.y, radius * 0.42, 0, Math.PI * 2);
      context.fillStyle = PALETTE.playfieldDeep;
      context.fill();
    }
  }

  function drawSlingshots(state) {
    for (const sling of SLINGSHOTS) {
      context.beginPath();
      context.moveTo(sling.ax, sling.ay);
      context.lineTo(sling.bx, sling.by);
      context.lineTo(sling.cx, sling.cy);
      context.closePath();
      context.fillStyle = state.slingshotFlash > 0 ? '#ff8a80' : PALETTE.slingshot;
      context.fill();
      context.strokeStyle = PALETTE.rail;
      context.lineWidth = 4;
      context.stroke();
    }
  }

  function drawTargets(state) {
    for (const target of TARGETS) {
      const down = state.targetsDown.has(target.id);
      context.beginPath();
      context.arc(target.x, target.y, target.radius + (state.targetFlash > 0 ? 6 : 0), 0, Math.PI * 2);
      context.fillStyle = down ? PALETTE.rail : state.rampLit > 0 ? PALETTE.gold : PALETTE.target;
      context.fill();
      if (!down) {
        context.beginPath();
        context.arc(target.x, target.y, target.radius * 0.45, 0, Math.PI * 2);
        context.fillStyle = PALETTE.playfieldDeep;
        context.fill();
      }
    }
  }

  function drawRamp(state) {
    const lit = state.rampLit > 0;
    context.save();
    context.globalAlpha = lit ? 0.55 + 0.45 * Math.sin(Date.now() / 160) : 0.35;
    context.fillStyle = lit ? PALETTE.ramp : PALETTE.lane;
    context.fillRect(RAMP.x, RAMP.y, RAMP.width, RAMP.height);
    context.restore();
    context.strokeStyle = lit ? PALETTE.ramp : PALETTE.rail;
    context.lineWidth = 3;
    context.strokeRect(RAMP.x, RAMP.y, RAMP.width, RAMP.height);

    context.fillStyle = lit ? PALETTE.ramp : PALETTE.muted;
    context.font = `600 13px ${MONO}`;
    context.textAlign = 'center';
    context.fillText(lit ? 'LIT' : 'RAMP', RAMP.x + RAMP.width / 2, RAMP.y + RAMP.height + 18);
  }

  function drawShooter() {
    // The shooter lane: a channel up the right side with an arrow, so the table reads as a
    // machine with a plunger rather than a box the ball appears in.
    context.fillStyle = PALETTE.lane;
    context.fillRect(SHOOTER.x, SHOOTER.y, SHOOTER.width, SHOOTER.height);
    context.strokeStyle = PALETTE.rail;
    context.lineWidth = 3;
    context.strokeRect(SHOOTER.x, SHOOTER.y, SHOOTER.width, SHOOTER.height);
    context.fillStyle = PALETTE.muted;
    context.font = `600 12px ${MONO}`;
    context.textAlign = 'center';
    context.fillText('SHOOTER', SHOOTER.x + SHOOTER.width / 2, SHOOTER.y + SHOOTER.height + 20);
    // The plunger: a spring at the bottom of the lane.
    context.strokeStyle = PALETTE.gold;
    context.lineWidth = 3;
    context.beginPath();
    const cx = SHOOTER.x + SHOOTER.width / 2;
    for (let i = 0; i < 5; i += 1) {
      const y = SHOOTER.y + SHOOTER.height - 20 - i * 9;
      context.moveTo(cx - 14, y);
      context.lineTo(cx + 14, y + 5);
    }
    context.stroke();
  }

  function drawDrain() {
    // The apron between and below the flippers, so the gap the ball falls through reads as a gap.
    context.fillStyle = PALETTE.cabinet;
    context.beginPath();
    context.moveTo(PLAY.left, 700);
    context.lineTo(PLAY.right, 700);
    context.lineTo(PLAY.right, FIELD.height);
    context.lineTo(PLAY.left, FIELD.height);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.muted;
    context.font = `600 12px ${MONO}`;
    context.textAlign = 'center';
    context.fillText('DRAIN', 640, 716);
  }

  function drawFlippers(state) {
    for (const side of ['left', 'right']) {
      const flipper = state.flippers[side];
      const tip = flipperTip(flipper);
      context.lineCap = 'round';
      context.strokeStyle = PALETTE.flipperEdge;
      context.lineWidth = flipper.width + 6;
      context.beginPath();
      context.moveTo(flipper.px, flipper.py);
      context.lineTo(tip.x, tip.y);
      context.stroke();

      const gradient = context.createLinearGradient(flipper.px, flipper.py, tip.x, tip.y);
      gradient.addColorStop(0, PALETTE.flipper);
      gradient.addColorStop(1, PALETTE.bumperLeft);
      context.strokeStyle = gradient;
      context.lineWidth = flipper.width;
      context.beginPath();
      context.moveTo(flipper.px, flipper.py);
      context.lineTo(tip.x, tip.y);
      context.stroke();
      context.lineCap = 'butt';

      context.beginPath();
      context.arc(flipper.px, flipper.py, flipper.width / 2 + 3, 0, Math.PI * 2);
      context.fillStyle = PALETTE.rail;
      context.fill();
    }
  }

  function drawBall(state) {
    const ball = state.ball;
    if (!ball.active) return;
    context.beginPath();
    context.arc(ball.x, ball.y, ball.radius + 5, 0, Math.PI * 2);
    context.fillStyle = 'rgba(244,247,251,0.12)';
    context.fill();

    const sheen = context.createRadialGradient(
      ball.x - ball.radius * 0.35, ball.y - ball.radius * 0.4, ball.radius * 0.1,
      ball.x, ball.y, ball.radius,
    );
    sheen.addColorStop(0, '#ffffff');
    sheen.addColorStop(0.7, PALETTE.ball);
    sheen.addColorStop(1, PALETTE.ballShade);
    context.beginPath();
    context.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
    context.fillStyle = sheen;
    context.fill();
  }

  function drawPops(state) {
    // Score pops: the last few points scored, floating up and fading, so a hit reads on screen.
    if (!state.pops) return;
    context.textAlign = 'center';
    for (const pop of state.pops) {
      if (pop.life <= 0) continue;
      const alpha = Math.min(1, pop.life / 0.5);
      context.globalAlpha = alpha;
      context.fillStyle = PALETTE.gold;
      context.font = `700 ${16 + (1 - alpha) * 6}px ${MONO}`;
      context.fillText(`+${pop.points}`, pop.x, pop.y - (1 - pop.life) * 60);
    }
    context.globalAlpha = 1;
  }

  function drawHud(state, best) {
    // A panel behind the score, so the numbers never sit on top of a table part.
    context.fillStyle = 'rgba(11,13,18,0.82)';
    context.fillRect(44, 56, 210, 140);
    context.fillRect(1050, 56, 190, 76);
    context.textAlign = 'left';
    context.fillStyle = PALETTE.muted;
    context.font = `600 13px ${MONO}`;
    context.fillText('SCORE', 56, 78);
    context.fillStyle = PALETTE.text;
    context.font = `700 34px ${MONO}`;
    context.fillText(String(state.score), 56, 114);

    context.fillStyle = PALETTE.muted;
    context.font = `600 13px ${MONO}`;
    context.fillText('BEST', 56, 152);
    context.fillStyle = PALETTE.gold;
    context.font = `700 20px ${MONO}`;
    context.fillText(String(Math.max(best, state.score)), 56, 178);

    // Balls left, drawn as small balls rather than counted in words.
    context.fillStyle = PALETTE.muted;
    context.font = `600 13px ${MONO}`;
    context.textAlign = 'right';
    context.fillText('BALLS', 1224, 78);
    for (let index = 0; index < state.ballsLeft; index += 1) {
      context.beginPath();
      context.arc(1224 - index * 26 - 8, 104, 9, 0, Math.PI * 2);
      context.fillStyle = PALETTE.ball;
      context.fill();
    }

    if (state.multiplier > 1) {
      context.textAlign = 'right';
      context.fillStyle = PALETTE.ramp;
      context.font = `700 26px ${MONO}`;
      context.fillText(`${state.multiplier}x`, 1224, 158);
    }
  }

  function drawPanel(screen, state, best) {
    if (screen === SCREEN_PLAY) return;
    const lines = [];
    if (screen === SCREEN_TITLE) {
      lines.push(['NEON RAMPAGE', 44, PALETTE.text]);
      lines.push(['Flippers Z and M. Hold to swing, let go to drop.', 18, PALETTE.muted]);
      lines.push(['Space to start', 18, PALETTE.gold]);
    } else if (screen === SCREEN_PAUSED) {
      lines.push(['PAUSED', 44, PALETTE.text]);
      lines.push(['Press P or Space to resume', 18, PALETTE.muted]);
    } else {
      lines.push(['GAME OVER', 44, PALETTE.text]);
      lines.push([`Score ${state.score}`, 26, PALETTE.gold]);
      lines.push([`Best ${Math.max(best, state.score)}`, 18, PALETTE.muted]);
      lines.push(['Space to play again', 18, PALETTE.muted]);
    }

    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    context.fillStyle = 'rgba(10,12,18,0.82)';
    context.fillRect(x, PANEL.top, PANEL.width, height);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.strokeRect(x, PANEL.top, PANEL.width, height);

    let y = PANEL.top + 72;
    for (const [text, size, colour] of lines) {
      context.textAlign = 'center';
      context.fillStyle = colour;
      context.font = `${size >= 40 ? 700 : 600} ${size}px ${size >= 40 ? FONT : MONO}`;
      context.fillText(text, FIELD.width / 2, y);
      y += PANEL.line;
    }
  }

  function draw(state, screen, best) {
    context.save();
    context.translate(view.x, view.y);
    context.scale(view.scale, view.scale);

    drawCabinet();
    drawWalls();
    drawPins();
    drawRamp(state);
    drawTargets(state);
    drawBumpers(state);
    drawSlingshots(state);
    drawShooter();
    drawDrain();
    drawFlippers(state);
    drawBall(state);
    drawPops(state);
    drawHud(state, best);
    drawPanel(screen, state, best);

    context.restore();
  }

  return { draw, resize };
}
