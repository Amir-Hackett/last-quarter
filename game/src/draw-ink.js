// The comic-ink renderer: the dark comb lit only where warden beams fall, the cast on top, then the
// HUD (BANKED, the 60-second clock, PATROL xN.NN and its stage) and the title and game-over screens.
import { AMBER, GOLD, INK, PAPER, RED, drawAnt, drawBee, drawComb, drawCrewAnt, drawDrop, drawEyes, drawJellyCell } from './ink-characters.js';
import { CONE, coneRange, conePolygon } from './guard-cones.js';
import { EXIT, FIELD, VIEW, WARDENS, WAX_PILLARS } from './hive-map.js';
import { PATROL_STAGES, RUN_SECONDS, carrying, glowRadius, rankFor, secondsLeft } from './stealth-run.js';

const FONT = '"Arial Black", "Arial Bold", Impact, "Helvetica Neue", sans-serif';
const HEX = 30;
const STAGE_COLOR = { HUM: '#ffd45e', BUZZ: '#ffab2e', STIR: '#ff7a22', SWARM: '#ff3b2a' };

function hexGrid(ctx, w, h, fill, line, lineWidth) {
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = line;
  ctx.lineWidth = lineWidth;
  const dx = HEX * 1.5;
  const dy = HEX * Math.sqrt(3);
  for (let col = -1; col * dx < w + dx; col += 1) {
    for (let row = -1; row * dy < h + dy; row += 1) {
      const cx = col * dx;
      const cy = row * dy + (col % 2 ? dy / 2 : 0);
      ctx.beginPath();
      for (let i = 0; i < 6; i += 1) {
        const a = (Math.PI / 3) * i;
        const px = cx + Math.cos(a) * (HEX - 2);
        const py = cy + Math.sin(a) * (HEX - 2);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }
  }
}

function halftone(ctx, w, h, color, step, size) {
  ctx.fillStyle = color;
  for (let y = 0; y < h; y += step) {
    for (let x = (y / step) % 2 ? step / 2 : 0; x < w; x += step) {
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function pillar(ctx, w, lit) {
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const a = Math.PI / 6 + (Math.PI / 3) * i;
    const px = w.x + Math.cos(a) * w.r * 1.08;
    const py = w.y + Math.sin(a) * w.r * 1.08;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = lit ? '#c27a26' : '#6a3e15';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(w.x - w.r * 0.08, w.y - w.r * 0.1, w.r * 0.72, 0, Math.PI * 2);
  ctx.fillStyle = lit ? '#f0b54e' : '#8d561d';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(w.x - w.r * 0.3, w.y - w.r * 0.32, w.r * 0.2, Math.PI * 1.1, Math.PI * 1.7);
  ctx.strokeStyle = lit ? '#fff0c0' : '#b07a35';
  ctx.lineWidth = 5;
  ctx.stroke();
}

function crack(ctx) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, EXIT.y - 120);
  ctx.lineTo(34, EXIT.y - 84);
  ctx.lineTo(20, EXIT.y - 40);
  ctx.lineTo(46, EXIT.y + 6);
  ctx.lineTo(24, EXIT.y + 52);
  ctx.lineTo(40, EXIT.y + 96);
  ctx.lineTo(0, EXIT.y + 130);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, 0, 50, 0);
  g.addColorStop(0, '#0b1430');
  g.addColorStop(1, '#1d2c5c');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.fillStyle = '#dfe8ff';
  for (const [sx, sy] of [[10, -70], [22, 10], [12, 70], [8, -20]]) {
    ctx.beginPath();
    ctx.arc(sx, EXIT.y + sy, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function makeLayer(lit) {
  const c = document.createElement('canvas');
  c.width = VIEW.width;
  c.height = VIEW.height;
  const ctx = c.getContext('2d');
  if (lit) hexGrid(ctx, c.width, c.height, '#f4b13a', '#c47a1c', 4);
  else {
    hexGrid(ctx, c.width, c.height, '#33200f', '#1c1108', 4);
    halftone(ctx, c.width, c.height, 'rgba(0,0,0,0.28)', 9, 2.1);
  }
  if (lit) halftone(ctx, c.width, c.height, 'rgba(255,248,215,0.22)', 11, 2.4);
  crack(ctx);
  for (const w of WAX_PILLARS) pillar(ctx, w, lit);
  return c;
}

function polyPath(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.closePath();
}

function outlinedText(ctx, text, x, y, size, fill, opts = {}) {
  const { align = 'left', stroke = INK, width = Math.max(4, size * 0.16), base = 'alphabetic', shadow = 0 } = opts;
  ctx.font = `900 ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = base;
  ctx.lineJoin = 'round';
  if (shadow) {
    ctx.fillStyle = INK;
    ctx.strokeStyle = INK;
    ctx.lineWidth = width;
    ctx.strokeText(text, x + shadow, y + shadow);
    ctx.fillText(text, x + shadow, y + shadow);
  }
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

/** A drip of honey hanging from the title's letters. */
function drip(ctx, x, y, len) {
  ctx.beginPath();
  ctx.moveTo(x - 11, y - 14);
  ctx.lineTo(x - 8, y + len - 10);
  ctx.arc(x, y + len - 6, 10, Math.PI, 0, true);
  ctx.lineTo(x + 8, y - 14);
  ctx.closePath();
  ctx.fillStyle = '#f39a16';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,248,210,0.85)';
  ctx.beginPath();
  ctx.ellipse(x - 3, y + len - 9, 2.5, 4, 0, 0, Math.PI * 2);
  ctx.fill();
}

function money(n) {
  return Math.round(n).toLocaleString('en-US');
}

function beeMood(run, i) {
  if (run.player.seenBy === i) return 'angry';
  if (run.stage === 'SWARM') return 'angry';
  if (run.stage === 'HUM') return 'sleepy';
  return 'alert';
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const dark = makeLayer(false);
  const lit = makeLayer(true);

  /** One warden's beam: where it may sweep (dashed), the lit wedge that catches, its ink edge. */
  function drawBeam(run, w, i, range) {
    const def = WARDENS[i];
    const swarm = run.stage === 'SWARM';
    ctx.save();
    ctx.globalAlpha = w.arrive;
    // Where the beam is about to sweep: the whole arc it swings through.
    const span = def.kind === 'sentry' ? 0.9 : def.amp + CONE.halfAngle;
    const centre = def.kind === 'sentry' ? w.look + 0.45 : w.heading;
    ctx.setLineDash([10, 12]);
    ctx.strokeStyle = swarm ? 'rgba(255,120,90,0.55)' : 'rgba(255,220,140,0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(w.x, w.y, range, centre - span, centre + span);
    ctx.stroke();
    ctx.setLineDash([]);
    const pts = conePolygon(w, range, WAX_PILLARS);
    ctx.save();
    polyPath(ctx, pts);
    ctx.clip();
    ctx.drawImage(lit, 0, 0);
    const g = ctx.createRadialGradient(w.x, w.y, 10, w.x, w.y, range);
    g.addColorStop(0, swarm ? 'rgba(255,240,200,0.7)' : 'rgba(255,250,225,0.75)');
    g.addColorStop(0.6, swarm ? 'rgba(255,110,60,0.22)' : 'rgba(255,215,120,0.15)');
    g.addColorStop(1, swarm ? 'rgba(255,60,30,0.35)' : 'rgba(255,190,80,0.05)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.restore();
    polyPath(ctx, pts);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.strokeStyle = swarm ? '#ffb199' : '#fff0c0';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  function drawCrew(run, t) {
    const cheer = run && run.player.carry.length > 0 ? Math.sin(t * 9) : Math.sin(t * 2);
    drawCrewAnt(ctx, 52, EXIT.y - 92, 22, { bandana: '#3d7bd9', mood: 'sly', wave: cheer, look: 0 });
    drawCrewAnt(ctx, 40, EXIT.y + 96, 20, { bandana: '#2fa36b', mood: 'sly', wave: -cheer, look: 0 });
    outlinedText(ctx, 'CREW', 70, EXIT.y + 150, 18, PAPER, { align: 'center', width: 6 });
  }

  /** The comb, the loot, the beams and the cast for one moment of a run. */
  function drawWorld(run, t) {
    ctx.save();
    if (run.shake > 0) ctx.translate(Math.sin(t * 90) * run.shake * 9, Math.cos(t * 77) * run.shake * 9);
    ctx.drawImage(dark, 0, 0);
    // The bank zone at the crack.
    ctx.save();
    ctx.beginPath();
    ctx.arc(EXIT.x, EXIT.y, EXIT.r, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(90,150,255,0.16)';
    ctx.fill();
    ctx.setLineDash([12, 9]);
    ctx.strokeStyle = 'rgba(170,200,255,0.8)';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
    const range = coneRange(run.patrol);
    run.wardens.forEach((w, i) => { if (w.active) drawBeam(run, w, i, range); });
    const j = run.jelly;
    drawJellyCell(ctx, j.x, j.y, 40, Math.min(1, j.chew / 3.2), j.ready, t);
    for (const l of run.loot) {
      const bob = Math.sin(t * 3 + l.id) * 3;
      if (l.kind === 'comb') drawComb(ctx, l.x, l.y + bob, 20);
      else drawDrop(ctx, l.x, l.y + bob, 15);
    }
    drawCrew(run, t);
    // Pip, with the glow a beam can catch drawn as a ring.
    const p = run.player;
    const gr = glowRadius(p.weight);
    if (p.weight > 0) {
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, gr + 14);
      g.addColorStop(0, 'rgba(255,214,94,0.55)');
      g.addColorStop(1, 'rgba(255,214,94,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, gr + 14, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = p.seenBy >= 0 ? RED : 'rgba(255,214,94,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, gr, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    const scared = p.suspicion > 0.05 || run.endReason === 'caught';
    drawAnt(ctx, p.x, p.y, p.facing, 27, { walk: p.walk, mood: scared ? 'scared' : 'sly', sack: p.weight, look: p.facing, head: 1.25 });
    if (p.suspicion > 0) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(p.x, p.y, gr + 9, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p.suspicion);
      ctx.stroke();
      ctx.strokeStyle = RED;
      ctx.lineWidth = 5;
      ctx.stroke();
      outlinedText(ctx, '!', p.x + 26, p.y - 34, 40, RED, { align: 'center', width: 8 });
    }
    run.wardens.forEach((w, i) => {
      if (!w.active) return;
      ctx.save();
      ctx.globalAlpha = w.arrive;
      drawBee(ctx, w.x, w.y, w.heading, w.look, 30, { flap: w.flap, mood: beeMood(run, i), alarm: run.patrol - 1 });
      ctx.restore();
    });
    for (const pp of run.popups) {
      if (pp.tone === 'stage') continue;
      const rise = pp.age * 46;
      const a = Math.min(1, 2.2 - pp.age * 1.4);
      ctx.save();
      ctx.globalAlpha = Math.max(0, a);
      const size = pp.tone === 'risk' ? 34 : pp.tone === 'bank' ? 38 : 30;
      const fill = pp.tone === 'risk' ? '#ffe36b' : pp.tone === 'bank' ? '#9cc4ff' : pp.tone === 'close' ? '#ff8a6b' : GOLD;
      const x = Math.max(200, Math.min(VIEW.width - 200, pp.x));
      outlinedText(ctx, pp.text, x, pp.y - rise, size, fill, { align: 'center', width: 9 });
      ctx.restore();
    }
    ctx.restore();
    // Stage banner.
    const stagePop = run.popups.find((pp) => pp.tone === 'stage');
    if (stagePop && run.time > 1) {
      const a = Math.max(0, Math.min(1, 1.6 - stagePop.age));
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(20,12,7,0.72)';
      ctx.fillRect(0, 300, VIEW.width, 110);
      outlinedText(ctx, `${stagePop.text}!  PATROL x${run.patrol.toFixed(2)}`, 640, 375, 58, STAGE_COLOR[stagePop.text], { align: 'center', width: 12 });
      ctx.restore();
    }
    // The last ten seconds: the comb throbs red at the edges.
    const left = secondsLeft(run);
    if (left <= 10 && !run.over) {
      const pulse = 0.35 + 0.25 * Math.sin(t * 10);
      const v = ctx.createRadialGradient(640, 408, 260, 640, 408, 760);
      v.addColorStop(0, 'rgba(255,40,20,0)');
      v.addColorStop(1, `rgba(255,40,20,${pulse})`);
      ctx.fillStyle = v;
      ctx.fillRect(0, FIELD.top, VIEW.width, VIEW.height - FIELD.top);
    }
    if (run.flash > 0) {
      ctx.fillStyle = `rgba(255,245,210,${run.flash * 0.45})`;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    }
  }

  /** The HUD band: BANKED and what's in the sack, the clock, PATROL xN.NN with its named stage. */
  function drawHud(run, best, t) {
    ctx.fillStyle = INK;
    ctx.fillRect(0, 0, VIEW.width, FIELD.top);
    ctx.fillStyle = AMBER;
    ctx.fillRect(0, FIELD.top - 6, VIEW.width, 6);
    outlinedText(ctx, 'BANKED', 24, 30, 20, AMBER, { width: 0.1 });
    outlinedText(ctx, money(run.banked), 22, 84, 56, GOLD, { width: 2, stroke: INK });
    const sack = carrying(run);
    ctx.font = `900 56px ${FONT}`;
    const bw = ctx.measureText(money(run.banked)).width;
    if (sack > 0) {
      drawDrop(ctx, 50 + bw, 62, 13, 0.6);
      outlinedText(ctx, `+${money(sack)} IN THE SACK`, 74 + bw, 76, 26, '#ffe9a8', { width: 0.1 });
    }
    // The 60-second clock.
    const left = secondsLeft(run);
    const urgent = left <= 10;
    const secs = Math.ceil(left);
    const clock = `0:${String(Math.min(59, secs)).padStart(2, '0')}`;
    const cs = urgent ? 74 + Math.max(0, Math.sin(t * 10)) * 6 : 70;
    outlinedText(ctx, secs >= 60 ? '1:00' : clock, 640, 76, cs, urgent ? '#ff5a3a' : PAPER, { align: 'center', width: 2 });
    ctx.strokeStyle = urgent ? '#ff5a3a' : AMBER;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(520, 50, 26, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (left / RUN_SECONDS));
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,214,94,0.25)';
    ctx.beginPath();
    ctx.arc(520, 50, 26, 0, Math.PI * 2);
    ctx.lineWidth = 2;
    ctx.stroke();
    // Patrol speed and stage.
    const col = STAGE_COLOR[run.stage];
    outlinedText(ctx, 'PATROL', 812, 30, 20, AMBER, { width: 0.1 });
    outlinedText(ctx, `x${run.patrol.toFixed(2)}`, 810, 84, 56, col, { width: 2 });
    const sx = 1040;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.roundRect(sx, 20, 220, 58, 12);
    ctx.fill();
    ctx.strokeStyle = PAPER;
    ctx.lineWidth = 3;
    ctx.stroke();
    outlinedText(ctx, run.stage, sx + 110, 66, 44, INK, { align: 'center', width: 0.1 });
    PATROL_STAGES.forEach((s, i) => {
      ctx.fillStyle = run.patrol >= s.from ? STAGE_COLOR[s.name] : 'rgba(255,214,94,0.2)';
      ctx.beginPath();
      ctx.arc(sx + 56 + i * 36, 88, 5, 0, Math.PI * 2);
      ctx.fill();
    });
    if (best > 0) outlinedText(ctx, `BEST ${money(best)}`, 24, FIELD.top + 30, 20, 'rgba(255,214,94,0.85)', { width: 5 });
  }

  /** The title screen: the job's own comb and beams behind, Pip and a warden large, the title, the hook, one key. */
  function drawTitle(run, t) {
    ctx.drawImage(dark, 0, 0);
    const range = coneRange(run.patrol);
    run.wardens.forEach((w, i) => { if (w.active) drawBeam(run, w, i, range); });
    ctx.fillStyle = 'rgba(16,9,4,0.62)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // The giant warden's beam slashing down across the frame.
    const bx = 1060;
    const by = 205;
    const look = 2.55 + Math.sin(t * 0.9) * 0.05;
    const big = { x: bx, y: by, look };
    const pts = conePolygon(big, 900, [], 40);
    ctx.save();
    polyPath(ctx, pts);
    ctx.clip();
    ctx.drawImage(lit, 0, 0);
    const g = ctx.createRadialGradient(bx, by, 20, bx, by, 900);
    g.addColorStop(0, 'rgba(255,252,230,0.9)');
    g.addColorStop(0.45, 'rgba(255,210,110,0.25)');
    g.addColorStop(1, 'rgba(255,170,60,0.1)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.restore();
    polyPath(ctx, pts);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 9;
    ctx.stroke();
    ctx.strokeStyle = '#fff0c0';
    ctx.lineWidth = 3;
    ctx.stroke();
    // Loot glinting in the beam.
    drawDrop(ctx, 800, 450, 26);
    drawComb(ctx, 700, 620, 32);
    drawDrop(ctx, 930, 560, 20);
    // Pip, sack bulging, tiptoeing off with the haul and looking back up at the warden.
    const pipX = 470 + Math.sin(t * 1.4) * 4;
    const pipY = 560;
    drawAnt(ctx, pipX, pipY, Math.PI + 0.25, 84, { walk: t * 0.8, mood: 'scared', sack: 8, look: -0.5, head: 1.3 });
    // The warden, huge, eyes on Pip.
    drawBee(ctx, bx, by, 2.55, Math.atan2(pipY - by, pipX - bx), 100, { flap: t * 40, mood: 'angry', alarm: 1, head: 1.3 });
    // The title, dripping honey.
    outlinedText(ctx, 'A 60-SECOND STEALTH HEIST', 52, 64, 26, AMBER, { width: 7 });
    outlinedText(ctx, 'THE ROYAL', 46, 136, 70, PAPER, { width: 16, shadow: 7 });
    for (const [dx, len] of [[92, 34], [228, 58], [402, 26], [560, 46], [690, 30]]) drip(ctx, 40 + dx, 262, len);
    const tg = ctx.createLinearGradient(0, 150, 0, 275);
    tg.addColorStop(0, '#fff2a8');
    tg.addColorStop(0.5, '#ffc23a');
    tg.addColorStop(1, '#f08a12');
    outlinedText(ctx, 'JELLY JOB', 40, 268, 132, tg, { width: 22, shadow: 10 });
    outlinedText(ctx, 'Every drop you carry glows.', 52, 322, 32, PAPER, { width: 9 });
    outlinedText(ctx, 'Bank it before the hive wakes.', 52, 362, 32, GOLD, { width: 9 });
    // One key prompt.
    const pulse = 1 + Math.sin(t * 5) * 0.04;
    ctx.save();
    ctx.translate(1010, 640);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.roundRect(-230, -44, 460, 82, 20);
    ctx.fill();
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.roundRect(-222, -50, 452, 78, 18);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.stroke();
    outlinedText(ctx, 'PRESS SPACE', 4, 6, 50, INK, { align: 'center', width: 0.1 });
    ctx.restore();
    outlinedText(ctx, 'ARROWS / WASD sneak  ·  M mute', 1010, 706, 22, PAPER, { align: 'center', width: 6 });
  }

  /** Game over: this run's story in big tiles over the frozen final moment. */
  function drawGameOver(run, best, isNewBest, t) {
    drawWorld(run, t);
    drawHud(run, best, t);
    ctx.fillStyle = 'rgba(16,9,4,0.78)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const caught = run.endReason === 'caught';
    // The face of the run's end: Pip's mugshot under the warden's beam (or under the moon, if the
    // clock ran out), the height chart behind, the placard naming who did it.
    const fx = 270;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(40, 96, 460, 520, 18);
    ctx.fillStyle = caught ? '#4a2c12' : '#16224a';
    ctx.fill();
    ctx.clip();
    ctx.strokeStyle = caught ? 'rgba(255,214,94,0.35)' : 'rgba(170,200,255,0.35)';
    ctx.lineWidth = 3;
    for (let y = 150; y < 600; y += 48) {
      ctx.beginPath();
      ctx.moveTo(40, y);
      ctx.lineTo(500, y);
      ctx.stroke();
    }
    const g = ctx.createRadialGradient(fx, 300, 20, fx, 330, 300);
    g.addColorStop(0, caught ? 'rgba(255,245,210,0.95)' : 'rgba(170,200,255,0.55)');
    g.addColorStop(1, 'rgba(255,200,90,0)');
    ctx.fillStyle = g;
    ctx.fillRect(40, 96, 460, 520);
    drawAnt(ctx, fx, 560, -Math.PI / 2, 150, { mood: caught ? 'scared' : 'sly', sack: 0, look: caught ? -2.3 : -1.4, walk: 0.4, head: 1.15 });
    ctx.restore();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.roundRect(40, 96, 460, 520, 18);
    ctx.stroke();
    if (caught) drawBee(ctx, 452, 150, 2.5, 2.4, 52, { flap: t * 40, mood: 'angry', alarm: 1, head: 1.25 });
    // The placard.
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.roundRect(70, 530, 400, 120, 10);
    ctx.fill();
    ctx.strokeStyle = PAPER;
    ctx.lineWidth = 4;
    ctx.stroke();
    outlinedText(ctx, caught ? 'CAUGHT BY' : "TIME'S UP", fx, 576, 30, caught ? '#ff6a4a' : GOLD, { align: 'center', width: 0.1 });
    outlinedText(ctx, caught ? run.caughtBy : 'THE HIVE WOKE', fx, 630, 44, PAPER, { align: 'center', width: 0.1 });
    outlinedText(ctx, caught ? 'CAUGHT!' : 'OUT OF TIME!', fx, 90, 66, caught ? '#ff5a3a' : GOLD, { align: 'center', width: 14, shadow: 6 });
    // Tiles.
    const tile = (x, y, w, h, label, value, color, size) => {
      ctx.fillStyle = '#2a190b';
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 16);
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
      ctx.stroke();
      outlinedText(ctx, label, x + 20, y + 36, 22, AMBER, { width: 0.1 });
      outlinedText(ctx, value, x + 18, y + h - 22, size, color, { width: 3 });
    };
    tile(540, 60, 700, 170, 'HAUL BANKED', money(run.banked), GOLD, 96);
    tile(540, 250, 340, 124, 'BEST', money(Math.max(best, run.banked)), isNewBest ? '#7dffb0' : PAPER, 54);
    tile(900, 250, 340, 124, 'CLOSE CALLS', String(run.closeCalls), '#ff8a6b', 54);
    tile(540, 394, 340, 124, 'STAGE REACHED', run.stageReached, STAGE_COLOR[run.stageReached], 50);
    tile(900, 394, 340, 124, 'LOST IN THE SACK', run.lost > 0 ? `-${money(run.lost)}` : '0', run.lost > 0 ? '#ff5a3a' : PAPER, 50);
    if (isNewBest) outlinedText(ctx, 'NEW BEST!', 860, 290, 26, '#7dffb0', { align: 'right', width: 7 });
    // The rank stamp.
    ctx.save();
    ctx.translate(890, 580);
    ctx.rotate(-0.05);
    ctx.strokeStyle = RED;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.roundRect(-350, -46, 700, 80, 10);
    ctx.stroke();
    outlinedText(ctx, `RANK: ${rankFor(run.banked)}`, 0, 16, 46, '#ff6a4a', { align: 'center', width: 8 });
    ctx.restore();
    const pulse = 0.75 + 0.25 * Math.sin(t * 5);
    ctx.save();
    ctx.globalAlpha = pulse;
    outlinedText(ctx, 'PRESS SPACE FOR ANOTHER JOB', 890, 690, 38, GOLD, { align: 'center', width: 9 });
    ctx.restore();
  }

  return { ctx, drawWorld, drawHud, drawTitle, drawGameOver, drawEyes: (...a) => drawEyes(ctx, ...a) };
}
