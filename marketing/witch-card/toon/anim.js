// The skit, animated. Every frame is drawn from the same parts as the keyframes (toon.js), so a
// character is the same drawing in every shot, an arm keeps its length, and a thing moves only when
// something moves it. drawShot(name, t) draws one frame; t is seconds from the start of the shot.

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (k) => { k = clamp(k, 0, 1); return k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
// 0 before a, 1 after b, eased in between.
const span = (t, a, b) => ease((t - a) / (b - a));
// 1 between a and b, with a short ramp of r seconds at each end.
const during = (t, a, b, r) => clamp(Math.min((t - a) / r, (b - t) / r), 0, 1);
const bez = (p0, c, p1, k) => [(1 - k) * (1 - k) * p0[0] + 2 * (1 - k) * k * c[0] + k * k * p1[0], (1 - k) * (1 - k) * p0[1] + 2 * (1 - k) * k * c[1] + k * k * p1[1]];

// Arm lengths, in a character's own units (taken from the keyframe of Dave at the table).
const UPPER = 124.5, FORE = 72.8;

// Where the elbow goes for a shoulder and a hand. The two bones never change length: a hand asked
// to go too far stops at full reach. Of the two ways to bend, the elbow that hangs lower is used.
function reach(S, H, k) {
  const L1 = UPPER * k, L2 = FORE * k;
  let dx = H[0] - S[0], dy = H[1] - S[1], d = Math.hypot(dx, dy) || 1;
  const far = L1 + L2 - .5, near = Math.abs(L1 - L2) + .5;
  const want = clamp(d, near, far);
  if (want !== d) { H = [S[0] + dx * want / d, S[1] + dy * want / d]; dx = H[0] - S[0]; dy = H[1] - S[1]; d = want; }
  const a = Math.atan2(dy, dx), b = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
  const e1 = [S[0] + L1 * Math.cos(a + b), S[1] + L1 * Math.sin(a + b)], e2 = [S[0] + L1 * Math.cos(a - b), S[1] + L1 * Math.sin(a - b)];
  return { elbow: e1[1] >= e2[1] ? e1 : e2, hand: H };
}
function arm(S, H, k, parent) {
  const r = reach(S, H, k), w = 6 * k;
  el('line', { x1: S[0], y1: S[1], x2: r.elbow[0], y2: r.elbow[1], class: 'ink', 'stroke-width': w }, parent);
  el('line', { x1: r.elbow[0], y1: r.elbow[1], x2: r.hand[0], y2: r.hand[1], class: 'ink', 'stroke-width': w }, parent);
  return r;
}
function hand(H, k, parent) { el('circle', { cx: H[0], cy: H[1], r: 13 * k, fill: SKIN, class: 'ink', 'stroke-width': 5 * k }, parent); }

// Dave's head and body, drawn like person() in toon.js with a head that can tip, eyes that can close
// and a mouth that can open. Arms are drawn by the shot, so they can pass in front of things.
function daveBody(o) {
  const k = o.scale || 1;
  const p = g({ transform: `translate(${o.x} ${o.y}) scale(${k})` });
  el('path', { d: 'M -62 40 Q -70 160 -40 160 L 40 160 Q 70 160 62 40 Q 0 20 -62 40 Z', fill: '#3d79d8', class: 'ink' }, p);
  if (o.behind) o.behind(p);
  const head = g({ transform: `translate(0 ${o.bob || 0}) rotate(${o.tilt || 0} 0 28)` }, p);
  el('ellipse', { cx: 0, cy: -60, rx: 78, ry: 92, fill: SKIN, class: 'ink' }, head);
  hairShort('#8a4b22')(head);
  const ey = -66, ex = o.eyeShift || 0, shut = o.shut || 0, glad = o.glad || 0;
  if (glad > .5) {          // eyes closed in a smile
    el('path', { d: `M ${-36 + ex} ${ey + 2} q 10 -11 20 0`, fill: 'none', class: 'ink', 'stroke-width': 5 }, head);
    el('path', { d: `M ${16 + ex} ${ey + 2} q 10 -11 20 0`, fill: 'none', class: 'ink', 'stroke-width': 5 }, head);
  } else if (shut > .5) {   // a blink
    el('line', { x1: -34 + ex, y1: ey, x2: -18 + ex, y2: ey, class: 'ink', 'stroke-width': 5 }, head);
    el('line', { x1: 18 + ex, y1: ey, x2: 34 + ex, y2: ey, class: 'ink', 'stroke-width': 5 }, head);
  } else {
    el('circle', { cx: -26 + ex, cy: ey, r: 7, fill: INK }, head);
    el('circle', { cx: 26 + ex, cy: ey, r: 7, fill: INK }, head);
  }
  const up = o.browUp || 0;
  el('line', { x1: -44, y1: -98 - up, x2: -16, y2: -100 - up, class: 'ink' }, head);
  el('line', { x1: 16, y1: -100 - up, x2: 44, y2: -98 - up, class: 'ink' }, head);
  const open = o.open || 0;
  if (open > .08) el('ellipse', { cx: 0, cy: -16, rx: 5 + 7 * open, ry: 2 + 11 * open, fill: '#5a1f1a', class: 'ink', 'stroke-width': 5 }, head);
  else el('path', { d: o.mouth || 'M -14 -20 Q 0 -8 14 -20', fill: 'none', class: 'ink' }, head);
  return p;
}
// A point on Dave's head (in his own units) as a place on the screen, allowing for the tip of his head.
function onHead(o, x, y) {
  const k = o.scale || 1, a = (o.tilt || 0) * Math.PI / 180, dx = x, dy = y - 28;
  return [o.x + k * (dx * Math.cos(a) - dy * Math.sin(a)), o.y + k * (28 + (o.bob || 0) + dx * Math.sin(a) + dy * Math.cos(a))];
}

// A spoon held at H and pointing along angle a (degrees, 0 is to the right, 90 is down). Its tip is 98 from the hand.
const SPOON = 98;
function spoon(H, a, food, parent) {
  const s = g({ transform: `translate(${H[0]} ${H[1]}) rotate(${a})` }, parent);
  el('line', { x1: 0, y1: 0, x2: 62, y2: 0, class: 'ink', 'stroke-width': 8 }, s);
  el('ellipse', { cx: 78, cy: 0, rx: 20, ry: 12, fill: '#c9c4cf', class: 'ink', 'stroke-width': 4 }, s);
  if (food > .02) {   // cereal riding on the spoon: it sits on top, whatever way the spoon points
    const r = a * Math.PI / 180, cx = H[0] + 78 * Math.cos(r), cy = H[1] + 78 * Math.sin(r) - 7;
    el('ellipse', { cx, cy, rx: 13 * food, ry: 7 * food, fill: '#e9c074', class: 'ink', 'stroke-width': 3 }, parent);
  }
}

const SHOTS = {
  // The forty-seven page booklet. Dave eats his cereal; the picture then moves to the table leg and
  // the booklet under it. One spoonful: out of the bowl, up to the lips, back to the bowl. The table
  // stands level, because the narrator says the booklet leveled it.
  k2(t) {
    const defs = el('defs', {});
    const grad = el('radialGradient', { id: 'kw', cx: '50%', cy: '30%', r: '80%' }, defs);
    el('stop', { offset: '0', 'stop-color': '#f7e9c8' }, grad);
    el('stop', { offset: '1', 'stop-color': '#d9c49a' }, grad);
    el('rect', { x: 0, y: 0, width: 1920, height: 1080, fill: 'url(#kw)' });
    el('rect', { x: 0, y: 700, width: 1920, height: 380, fill: '#b07a46' });
    for (let x = 0; x < 2200; x += 240) el('line', { x1: x, y1: 700, x2: x - 80, y2: 1080, stroke: '#945f32', 'stroke-width': 6 });
    el('rect', { x: 1380, y: 110, width: 400, height: 300, rx: 8, fill: '#bfe3f2', class: 'ink' });
    el('line', { x1: 1580, y1: 110, x2: 1580, y2: 410, class: 'ink' });
    el('line', { x1: 1380, y1: 260, x2: 1780, y2: 260, class: 'ink' });
    el('rect', { x: 300, y: 430, width: 40, height: 400, rx: 6, fill: '#8a5a2b', class: 'ink' });
    el('rect', { x: 300, y: 700, width: 300, height: 34, rx: 6, fill: '#8a5a2b', class: 'ink' });

    // The spoonful: [leaves the bowl, reaches the lips, starts back, is back in the bowl]. One is enough:
    // a second would be half out of the picture once it moves to the booklet.
    const BITES = [[.40, 1.05, 1.40, 2.05]];
    const IN_BOWL = [765, 540], BOWL_ANGLE = 135, AT_LIPS_ANGLE = 190, VIA = [722, 432];
    let hold = IN_BOWL, angle = BOWL_ANGLE, food = 0, open = 0, tilt = 0, glad = 0, chew = 0;
    for (const [up0, up1, dn0, dn1] of BITES) {
      tilt = Math.max(tilt, 5 * span(t, up0 + .3, up1) * (1 - span(t, dn0 + .05, dn0 + .45)));   // he leans to meet the spoon
      open = Math.max(open, span(t, up0 + .38, up1 - .03) * (1 - span(t, up1 + .15, dn0)));
      glad = Math.max(glad, during(t, up1 + .08, dn0 + .5, .06));
      if (t >= up0 && t < up1 + .13) food = 1 - span(t, up1 + .02, up1 + .13);                   // the cereal goes in
      chew = Math.max(chew, during(t, dn0 + .02, dn1 + .9, .05));
    }
    for (const [up0, up1, dn0, dn1] of BITES) {
      if (t < up0 || t > dn1) continue;
      // At the lips the tip of the spoon reaches the middle of his open mouth and no further, and it
      // slides back out 19 px as the lips close.
      const u = AT_LIPS_ANGLE * Math.PI / 180, lips = onHead({ x: 480, y: 480, scale: 1.25, tilt }, 2, -16);
      const out = SPOON + 19 * span(t, up1 + .15, dn0);
      const atLips = [lips[0] - out * Math.cos(u), lips[1] - out * Math.sin(u)];
      const k = t < dn0 ? span(t, up0, up1) : 1 - span(t, dn0, dn1);
      hold = bez(IN_BOWL, VIA, atLips, k);
      angle = lerp(BOWL_ANGLE, AT_LIPS_ANGLE, k);
    }
    const blink = during(t, .18, .30, .03);
    const chewing = chew > .5 && Math.floor(t / .17) % 2 === 0;
    const d = { x: 480, y: 480, scale: 1.25, tilt, eyeShift: 6, shut: blink, glad, open, browUp: 4 * glad,
      bob: chew > .5 ? (chewing ? 1.5 : 0) : 0,
      mouth: chew > .5 ? (chewing ? 'M -11 -19 Q 0 -12 11 -19' : 'M -8 -17 Q 0 -14 8 -17') : null,
      // his other arm, down in his lap, behind nothing
      behind: (p) => { el('line', { x1: -56, y1: 60, x2: -20, y2: 150, class: 'ink' }, p); } };
    daveBody(d);
    el('line', { x1: 460, y1: 760, x2: 440, y2: 1000, class: 'ink' });
    el('line', { x1: 540, y1: 760, x2: 560, y2: 1000, class: 'ink' });
    el('ellipse', { cx: 430, cy: 1006, rx: 42, ry: 14, fill: INK });
    el('ellipse', { cx: 570, cy: 1006, rx: 42, ry: 14, fill: INK });

    // the table, level: the long leg stands on the floor, the short one on the booklet
    const tb = g({ transform: 'translate(1100 600)' });
    el('rect', { x: -480, y: -30, width: 960, height: 54, rx: 10, fill: '#d9a521', class: 'ink' }, tb);
    el('rect', { x: -440, y: 24, width: 40, height: 335, fill: '#c98f3a', class: 'ink' }, tb);
    el('rect', { x: 400, y: 24, width: 40, height: 255, fill: '#c98f3a', class: 'ink' }, tb);
    const b = g({ transform: 'translate(1520 925)' });
    el('rect', { x: -110, y: -36, width: 220, height: 70, rx: 5, fill: '#f5f2f8', class: 'ink' }, b);
    for (let i = 0; i < 12; i++) el('line', { x1: -104, y1: -24 + i * 4.6, x2: 104, y2: -24 + i * 4.6, stroke: '#c9c4cf', 'stroke-width': 2 }, b);
    el('rect', { x: -110, y: -46, width: 220, height: 16, rx: 4, fill: '#2d5bd1', class: 'ink' }, b);
    el('circle', { cx: -80, cy: -38, r: 5, fill: '#f3d27a' }, b);

    // the coffee, and its steam drifting
    el('path', { d: 'M 1180 580 L 1180 470 L 1290 470 L 1290 580 Z', fill: '#e2473b', class: 'ink' });
    el('path', { d: 'M 1290 490 Q 1350 525 1290 560', fill: 'none', class: 'ink' });
    const sw = 7 * Math.sin(t * 2.1), sw2 = 7 * Math.sin(t * 2.1 + 1.3);
    el('path', { d: `M 1215 450 Q ${1200 + sw} 420 ${1220 + sw} 400 Q ${1240 + sw2} 380 ${1225 + sw2} 350`, fill: 'none', class: 'ink', 'stroke-width': 5, opacity: .6 });
    el('path', { d: `M 1255 450 Q ${1240 + sw2} 420 ${1260 + sw2} 400 Q ${1280 + sw} 380 ${1265 + sw} 350`, fill: 'none', class: 'ink', 'stroke-width': 5, opacity: .6 });

    // the bowl: its opening and the cereal, then the arm and spoon, then the bowl's near side over the spoon
    const BX = 730;
    el('ellipse', { cx: BX, cy: 580, rx: 100, ry: 28, fill: '#f5f2f8', class: 'ink' });
    el('ellipse', { cx: BX, cy: 579, rx: 84, ry: 19, fill: '#f0deb0' });
    const S = [480 + 56 * 1.25, 480 + 60 * 1.25];
    const r = arm(S, hold, 1.25);
    spoon(r.hand, angle, food);
    hand(r.hand, 1.25);
    el('path', { d: `M ${BX - 100} 580 Q ${BX} 670 ${BX + 100} 580`, fill: '#f5f2f8', class: 'ink' });

    // the picture moves to the booklet as the narrator gets to it
    const c = span(t, 2.2, 3.4);
    svg.setAttribute('viewBox', `${lerp(0, 880, c)} ${lerp(0, 415, c)} ${lerp(1920, 1040, c)} ${lerp(1080, 585, c)}`);
  },
};

function drawShot(name, t) {
  while (svg.firstChild) svg.removeChild(svg.firstChild);
  svg.setAttribute('viewBox', '0 0 1920 1080');
  SHOTS[name](t);
}
window.drawShot = drawShot;
