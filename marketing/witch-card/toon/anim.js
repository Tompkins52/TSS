// The skit, animated. Every frame is drawn from the same parts as the keyframes (toon.js), so a
// character is the same drawing in every shot, an arm keeps its length, and a thing moves only when
// something moves it. drawShot(name, t) draws one frame; t is seconds from the start of the shot.

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const mix = (p, q, k) => [lerp(p[0], q[0], k), lerp(p[1], q[1], k)];
const ease = (k) => { k = clamp(k, 0, 1); return k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
// 0 before a, 1 after b, eased in between.
const span = (t, a, b) => ease((t - a) / (b - a));
// 1 between a and b, with a ramp of r seconds at each end.
const during = (t, a, b, r) => clamp(Math.min((t - a) / r, (b - t) / r), 0, 1);
// There and back: rises from a to b, holds, falls from c to d.
const visit = (t, a, b, c, d) => span(t, a, b) * (1 - span(t, c, d));
const bez = (p0, c, p1, k) => [(1 - k) * (1 - k) * p0[0] + 2 * (1 - k) * k * c[0] + k * k * p1[0], (1 - k) * (1 - k) * p0[1] + 2 * (1 - k) * k * c[1] + k * k * p1[1]];
// Eyes closed for a blink at each of the given seconds.
const blinks = (t, at) => at.some((b) => t >= b && t < b + .12) ? 1 : 0;
// Settles on 1 with one small overshoot, for things that pop onto a screen.
const pop = (t, a, len) => { const k = clamp((t - a) / len, 0, 1); return k <= 0 ? 0 : 1 + .14 * Math.sin(k * Math.PI) * (1 - k) - Math.pow(1 - k, 3); };

// ---------- bodies ----------
// Arm bones, in a character's own units. The same for everyone, in every shot.
const UPPER = 58, FORE = 54;
const SHOULDER = { L: [-56, 60], R: [56, 60] };

// Where the elbow goes for a shoulder and a hand. The two bones never change length: a hand asked
// to go too far stops at full reach. Of the two ways to bend, the elbow that hangs lower is used.
function reach(S, H, k) {
  const L1 = UPPER * k, L2 = FORE * k;
  let dx = H[0] - S[0], dy = H[1] - S[1], d = Math.hypot(dx, dy) || 1;
  const want = clamp(d, Math.abs(L1 - L2) + .5, L1 + L2 - .5);
  if (want !== d) { H = [S[0] + dx * want / d, S[1] + dy * want / d]; dx = H[0] - S[0]; dy = H[1] - S[1]; d = want; }
  const a = Math.atan2(dy, dx), b = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
  const e1 = [S[0] + L1 * Math.cos(a + b), S[1] + L1 * Math.sin(a + b)], e2 = [S[0] + L1 * Math.cos(a - b), S[1] + L1 * Math.sin(a - b)];
  return { elbow: e1[1] >= e2[1] ? e1 : e2, hand: H };
}
// A place in a character's own units as a place on the screen.
const at = (o, p) => [o.x + o.scale * p[0], o.y + o.scale * p[1]];
// Draws one arm of character o to a hand place on the screen and returns where the hand ended up.
function arm(o, side, H) {
  const r = reach(at(o, SHOULDER[side]), H, o.scale), w = 6 * o.scale;
  el('line', { x1: at(o, SHOULDER[side])[0], y1: at(o, SHOULDER[side])[1], x2: r.elbow[0], y2: r.elbow[1], class: 'ink', 'stroke-width': w });
  el('line', { x1: r.elbow[0], y1: r.elbow[1], x2: r.hand[0], y2: r.hand[1], class: 'ink', 'stroke-width': w });
  return r.hand;
}
function hand(H, k) { el('circle', { cx: H[0], cy: H[1], r: 13 * k, fill: SKIN, class: 'ink', 'stroke-width': 5 * k }); }

// A person, drawn like person() in toon.js, with a head that can tip, eyes that can move and close,
// and a mouth that can change. Arms are drawn by the shot, so they can pass in front of things.
//   look: [x, y] the eyes shift; shut: a blink; glad: eyes closed in a smile; lids: half closed
//   brows: two lines [x1, y1, x2, y2]; mouth: { smile: depth, w } | { wavy: height } | { open: 0..1 }
function actor(o) {
  const k = o.scale;
  const p = g({ transform: `translate(${o.x} ${o.y}) scale(${k})` });
  if (!o.noLegs) {
    el('line', { x1: -22, y1: 150, x2: -26, y2: 250, class: 'ink' }, p);
    el('line', { x1: 22, y1: 150, x2: 26, y2: 250, class: 'ink' }, p);
    el('ellipse', { cx: -30, cy: 254, rx: 24, ry: 10, fill: INK }, p);
    // a tapping foot lifts at the toe and stays down at the heel
    el('ellipse', { cx: 30, cy: 254, rx: 24, ry: 10, fill: INK, transform: `rotate(${-(o.tap || 0)} 8 260)` }, p);
  }
  el('path', { d: 'M -62 40 Q -70 160 -40 160 L 40 160 Q 70 160 62 40 Q 0 20 -62 40 Z', fill: o.shirt, class: 'ink' }, p);
  const head = g({ transform: `translate(0 ${o.bob || 0}) rotate(${o.tilt || 0} 0 28)` }, p);
  el('ellipse', { cx: 0, cy: -60, rx: 78, ry: 92, fill: SKIN, class: 'ink' }, head);
  o.hair(head);
  const look = o.look || [0, 0], ey = o.eyeY + look[1], ex = look[0];
  if (o.glad) {
    el('path', { d: `M ${-36 + ex} ${ey + 2} q 10 -11 20 0`, fill: 'none', class: 'ink', 'stroke-width': 5 }, head);
    el('path', { d: `M ${16 + ex} ${ey + 2} q 10 -11 20 0`, fill: 'none', class: 'ink', 'stroke-width': 5 }, head);
  } else if (o.shut) {
    el('line', { x1: -35 + ex, y1: ey, x2: -17 + ex, y2: ey, class: 'ink', 'stroke-width': 5 }, head);
    el('line', { x1: 17 + ex, y1: ey, x2: 35 + ex, y2: ey, class: 'ink', 'stroke-width': 5 }, head);
  } else {
    el('circle', { cx: -26 + ex, cy: ey, r: 7, fill: INK }, head);
    el('circle', { cx: 26 + ex, cy: ey, r: 7, fill: INK }, head);
    if (o.lids) {   // half closed: the top of each eye is covered and a lid line sits across it
      el('rect', { x: -40 + ex, y: ey - 20, width: 28, height: 16, fill: SKIN }, head);
      el('rect', { x: 12 + ex, y: ey - 20, width: 28, height: 16, fill: SKIN }, head);
      el('line', { x1: -40 + ex, y1: ey - 4, x2: -12 + ex, y2: ey - 4, class: 'ink' }, head);
      el('line', { x1: 12 + ex, y1: ey - 4, x2: 40 + ex, y2: ey - 4, class: 'ink' }, head);
    }
  }
  const up = o.browUp || 0;
  (o.brows || []).forEach((b) => el('line', { x1: b[0], y1: b[1] - up, x2: b[2], y2: b[3] - up, class: 'ink' }, head));
  const m = o.mouth || { smile: 8, w: 14 }, my = o.mouthY == null ? -18 : o.mouthY;
  if (m.open > .08) el('ellipse', { cx: 0, cy: my + 2, rx: 5 + 7 * m.open, ry: 2 + 11 * m.open, fill: '#5a1f1a', class: 'ink', 'stroke-width': 5 }, head);
  else if (m.wavy != null) el('path', { d: `M -18 ${my + 2} Q -9 ${my + 2 - m.wavy} 0 ${my + 2} Q 9 ${my + 2 + m.wavy} 18 ${my + 2}`, fill: 'none', class: 'ink' }, head);
  else { const w = m.w || 14; el('path', { d: `M ${-w} ${my - 2} Q 0 ${my - 2 + 1.5 * (m.smile || 0)} ${w} ${my - 2}`, fill: 'none', class: 'ink' }, head); }
  return p;
}
// A point on a character's head (in its own units) as a place on the screen, allowing for the tip of the head.
function onHead(o, x, y) {
  const a = (o.tilt || 0) * Math.PI / 180, dx = x, dy = y - 28;
  return [o.x + o.scale * (dx * Math.cos(a) - dy * Math.sin(a)), o.y + o.scale * (28 + (o.bob || 0) + dx * Math.sin(a) + dy * Math.cos(a))];
}

// ---------- the cast: one drawing each, the same in every shot ----------
const WORRIED = [[-44, -92, -16, -104], [16, -104, 44, -92]], CALM = [[-44, -98, -16, -100], [16, -100, 44, -98]];
const CAST = {
  dave: { x: 800, y: 520, scale: 1.2, shirt: '#3d79d8', hair: hairShort('#8a4b22'), eyeY: -66, brows: WORRIED, mouth: { wavy: 10 } },
  cashier: { x: 1700, y: 420, scale: 1.15, shirt: '#2f6f6b', hair: hairBun('#2b1b12'), eyeY: -66, lids: true, mouth: { smile: 0, w: 14 } },
  woman: { x: 560, y: 520, scale: 1.15, shirt: '#c96bd1', hair: hairBun('#d8842a'), eyeY: -66, brows: [[-42, -92, -14, -100], [14, -100, 42, -92]], mouth: { smile: 0, w: 14 } },
  man: { x: 300, y: 470, scale: 1.25, shirt: '#e06b2f', hair: hairCap('#2d3f6b'), eyeY: -66, brows: [[-42, -96, -14, -92], [14, -92, 42, -96]], mouth: { smile: 0, w: 12 } },
  kid: { x: 120, y: 640, scale: .8, shirt: '#e2473b', hair: hairKid(INK), eyeY: -62, mouth: { smile: 6, w: 8 } },
};
const who = (name, pose) => Object.assign({}, CAST[name], pose || {});
// Hands at rest, in each character's own units.
const REST = { dave: { L: [-76, 164] }, cashier: { L: [-104, 152], R: [88, 158] }, man: { L: [-96, 150], R: [96, 150] }, kid: { L: [-70, 150], R: [70, 150] }, woman: { L: [-5, 112], R: [5, 126] } };   // hers are folded in front of her
function standing(name, pose, hands) {
  const o = who(name, pose); actor(o);
  ['L', 'R'].forEach((s) => { if (REST[name][s]) hand(arm(o, s, (hands && hands[s]) || at(o, REST[name][s])), o.scale); });
  return o;
}

// ---------- things ----------
const CARDS = ['#2d5bd1', '#2f9e5a', '#d9a521', '#8d8d94', '#d14b3a'];
// One card held at H, its long side pointing along angle a (degrees; 0 is right, -90 is up). k is the holder's scale.
function card(H, a, color, k) {
  const c = g({ transform: `translate(${H[0]} ${H[1]}) rotate(${a + 90}) scale(${k})` });
  el('rect', { x: -32, y: -104, width: 64, height: 104, rx: 7, fill: color, class: 'ink' }, c);
  el('rect', { x: -22, y: -94, width: 22, height: 16, rx: 3, fill: '#f3d27a', class: 'ink', 'stroke-width': 3 }, c);
}
// Five cards fanned from the hand at H. turn leans the whole fan; step is the angle between two cards
// (20 fully spread). The cards only ever turn about the hand that holds them.
function fan(H, k, turn, step) {
  if (step == null) step = 20;
  const f = g({ transform: `translate(${H[0]} ${H[1]}) rotate(${turn || 0}) scale(${k})` });
  CARDS.forEach((c, i) => {
    const one = g({ transform: `rotate(${(i - 2) * step})` }, f);
    el('rect', { x: -32, y: -104, width: 64, height: 104, rx: 7, fill: c, class: 'ink' }, one);
    el('rect', { x: -22, y: -94, width: 22, height: 16, rx: 3, fill: '#f3d27a', class: 'ink', 'stroke-width': 3 }, one);
  });
}
// A drop of sweat. It beads at the temple, runs down the side of the face, lets go at the jaw and falls.
function sweatDrop(o, t, t0, side, floorY) {
  const u = t - t0; if (u < 0) return;
  const s = side === 'L' ? -1 : 1, grow = clamp(u / .3, 0, 1), run = span(u, .3, .9), fall = Math.max(0, u - .9);
  const a = lerp(-.35, .95, run);                                  // angle around the head, from temple to jaw
  let p = onHead(o, s * (80 * Math.cos(a) + 4), -60 + 94 * Math.sin(a));
  p = [p[0], p[1] + 1500 * fall * fall];                           // then gravity
  if (p[1] > floorY) return;
  el('path', { d: 'M 0 -26 Q 16 0 0 18 Q -16 0 0 -26 Z', fill: '#8fd3f4', class: 'ink', transform: `translate(${p[0]} ${p[1]}) scale(${(.5 + .5 * grow) * o.scale * .8})` });
}
function star(x, y, r, fill, parent) {
  if (r <= .5) return;
  el('path', { d: `M ${x} ${y - r} L ${x + r * .27} ${y - r * .27} L ${x + r} ${y} L ${x + r * .27} ${y + r * .27} L ${x} ${y + r} L ${x - r * .27} ${y + r * .27} L ${x - r} ${y} L ${x - r * .27} ${y - r * .27} Z`, fill: fill || '#C4A3FF', class: 'ink', 'stroke-width': 3 }, parent);
}

// ---------- the checkout, wide: the set and everyone in it ----------
// poses: what each person is doing this frame. The shot draws Dave's arms and what he holds afterwards.
function checkout(poses, hands) {
  wallAndFloor(); checkoutBack();
  standing('cashier', poses.cashier, hands && hands.cashier);
  counter();
  standing('woman', poses.woman, hands && hands.woman);
  standing('man', poses.man, hands && hands.man);
  standing('kid', poses.kid, hands && hands.kid);
  basket(915, 770);
  const d = who('dave', poses.dave); actor(d);
  return d;
}
function camera(from, to, k) { svg.setAttribute('viewBox', from.map((v, i) => lerp(v, to[i], k)).join(' ')); }
const FULL = [0, 0, 1920, 1080];

const SHOTS = {
  // "So this is Dave. Dave has five credit cards. Dave has no idea what any of them do."
  k1(t) {
    const seesFan = span(t, .5, .8), toCashier = visit(t, 4.5, 4.75, 5.15, 5.4), toLine = visit(t, 5.45, 5.7, 6.1, 6.35);
    const watch = visit(t, 3.3, 3.75, 4.9, 5.3);      // the man checks his watch
    const man = who('man');
    const d = checkout({
      dave: { look: [10 * seesFan + 5 * visit(t, 2.6, 3.3, 3.5, 3.8) + 4 * toCashier - 20 * toLine, 2 * seesFan], shut: blinks(t, [1.5, 3.9, 6.5]), browUp: 5 * span(t, 4.2, 4.6), tilt: -2 * toLine },
      cashier: { shut: blinks(t, [1.1, 4.9]), look: [-8 * span(t, 5.2, 5.6), 0] },
      woman: { shut: blinks(t, [2.4, 5.9]), tap: 16 * during(t, 4.6, 6.7, .2) * Math.max(0, Math.sin(t * 2 * Math.PI * 2.6)) },
      man: { shut: blinks(t, [.8, 5.6]), look: [6 * watch, 7 * watch], tilt: 3 * watch },
      kid: { shut: blinks(t, [3.0]), look: [8 * visit(t, 1.9, 2.2, 3.4, 3.7), -5 * visit(t, 1.9, 2.2, 3.4, 3.7)] },
    }, { man: { L: mix(at(man, REST.man.L), at(man, [-34, 66]), watch) } });
    hand(arm(d, 'L', at(d, REST.dave.L)), d.scale);
    // the fan: he spreads the cards wide on "five credit cards", and his hand shakes a little when he has no idea
    const H = arm(d, 'R', at(d, [150, 34]));
    fan(H, d.scale, 1.5 * during(t, 4.3, 6.9, .4) * Math.sin(t * 2 * Math.PI * 4), lerp(12, 20, span(t, 2.55, 3.05)));
    hand(H, d.scale);
    sweatDrop(d, t, .45, 'R', 838); sweatDrop(d, t, 3.2, 'L', 838); sweatDrop(d, t, 4.6, 'R', 838);
    camera(FULL, [440, 196, 1160, 652.5], span(t, 4.15, 6.7));
  },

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
    const DX = 560;                                    // where Dave sits
    el('rect', { x: DX - 180, y: 430, width: 40, height: 400, rx: 6, fill: '#8a5a2b', class: 'ink' });
    el('rect', { x: DX - 180, y: 700, width: 300, height: 34, rx: 6, fill: '#8a5a2b', class: 'ink' });

    // The spoonful: [leaves the bowl, reaches the lips, starts back, is back in the bowl].
    const up0 = .40, up1 = 1.05, dn0 = 1.40, dn1 = 2.05;
    const IN_BOWL = [748, 540], BOWL_ANGLE = 135, AT_LIPS_ANGLE = 190, VIA = [735, 440], SPOON = 98;
    const tilt = 5 * span(t, up0 + .3, up1) * (1 - span(t, dn0 + .05, dn0 + .45));          // he leans to meet the spoon
    const open = span(t, up0 + .38, up1 - .03) * (1 - span(t, up1 + .15, dn0));
    const glad = during(t, up1 + .08, dn0 + .5, .06) > .5;
    const food = t >= up0 && t < up1 + .13 ? 1 - span(t, up1 + .02, up1 + .13) : 0;        // the cereal goes in
    const chew = during(t, dn0 + .02, dn1 + .9, .05) > .5, bite = chew && Math.floor(t / .17) % 2 === 0;
    const d = who('dave', { x: DX, y: 480, scale: 1.25, noLegs: true, brows: CALM, tilt, look: [6, 0], shut: blinks(t, [.18]), glad, browUp: glad ? 4 : 0,
      bob: bite ? 1.5 : 0, mouth: open > .08 ? { open } : chew ? (bite ? { smile: 5, w: 11 } : { smile: 2, w: 8 }) : { smile: 8, w: 14 } });
    actor(d);
    hand(arm(d, 'L', at(d, [-30, 150])), d.scale);                                          // his other hand, in his lap
    el('line', { x1: DX - 20, y1: 760, x2: DX - 40, y2: 1000, class: 'ink' });
    el('line', { x1: DX + 60, y1: 760, x2: DX + 80, y2: 1000, class: 'ink' });
    el('ellipse', { cx: DX - 50, cy: 1006, rx: 42, ry: 14, fill: INK });
    el('ellipse', { cx: DX + 90, cy: 1006, rx: 42, ry: 14, fill: INK });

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
    // At the lips the tip of the spoon reaches the middle of his open mouth and no further, and it
    // slides back out 19 px as the lips close.
    const u = AT_LIPS_ANGLE * Math.PI / 180, lips = onHead(d, 2, -16), out = SPOON + 19 * span(t, up1 + .15, dn0);
    const atLips = [lips[0] - out * Math.cos(u), lips[1] - out * Math.sin(u)];
    const k = t < up0 ? 0 : t < dn0 ? span(t, up0, up1) : 1 - span(t, dn0, dn1);
    const H = arm(d, 'R', bez(IN_BOWL, VIA, atLips, k)), a = lerp(BOWL_ANGLE, AT_LIPS_ANGLE, k);
    const s = g({ transform: `translate(${H[0]} ${H[1]}) rotate(${a})` });
    el('line', { x1: 0, y1: 0, x2: 62, y2: 0, class: 'ink', 'stroke-width': 8 }, s);
    el('ellipse', { cx: 78, cy: 0, rx: 20, ry: 12, fill: '#c9c4cf', class: 'ink', 'stroke-width': 4 }, s);
    if (food > .02) el('ellipse', { cx: H[0] + 78 * Math.cos(a * Math.PI / 180), cy: H[1] + 78 * Math.sin(a * Math.PI / 180) - 7, rx: 13 * food, ry: 7 * food, fill: '#e9c074', class: 'ink', 'stroke-width': 3 });
    hand(H, d.scale);
    el('path', { d: `M ${BX - 100} 580 Q ${BX} 670 ${BX + 100} 580`, fill: '#f5f2f8', class: 'ink' });

    // the picture moves to the booklet as the narrator gets to it
    camera(FULL, [880, 415, 1040, 585], span(t, 2.2, 3.4));
  },

  // "So Dave grabs the blue one. The blue one earns one percent on groceries. The green one earns
  // five. Dave will never know this." He holds the card to the reader; it never goes into or through it.
  k3(t) {
    wallAndFloor(700);
    const RX = 1000;                                     // the reader's left side
    const out = visit(t, 1.15, 1.75, 2.55, 3.05);        // the blue card goes out to the reader and comes back
    const shown = t >= 3.2;                              // the reader says what the card earned
    const lookBlue = visit(t, .1, .28, .4, .55) + span(t, .78, .95), lookGreen = visit(t, .45, .6, .7, .85);
    const smug = t >= 3.42;
    const d = who('dave', { x: 700, y: 500, scale: 1.35, noLegs: true,
      look: [10 * lookBlue - 10 * lookGreen + 2 * out, 0], shut: blinks(t, [3.3, 5.6, 7.75]),
      brows: smug ? CALM : WORRIED, mouth: smug ? { smile: 8, w: 14 } : { wavy: 10 }, glad: t > 7.87 && t < 8.6 });
    actor(d);
    // his left hand and the green card, lowered and forgotten once he has chosen
    const down = span(t, .8, 1.25);
    const HL = arm(d, 'L', mix(at(d, [-100, 44]), [560, 612], down));
    card(HL, lerp(-90, -118, down), CARDS[1], d.scale); hand(HL, d.scale);

    // the counter and the reader on it
    el('rect', { x: 0, y: 700, width: 1920, height: 380, fill: '#c98f3a', class: 'ink' });
    el('rect', { x: 0, y: 700, width: 1920, height: 34, fill: '#e0ad5c' });
    const r = g({ transform: `translate(${RX} 300)` });
    el('rect', { x: 0, y: 0, width: 360, height: 400, rx: 24, fill: '#2b2b30', class: 'ink' }, r);
    el('rect', { x: 36, y: 40, width: 288, height: 160, rx: 12, fill: '#9fe3a1' }, r);
    if (shown) {
      const z = pop(t, 3.2, .4);
      el('text', { x: 180, y: 162, 'text-anchor': 'middle', 'font-size': 120, fill: INK, transform: `translate(180 120) scale(${z}) translate(-180 -120)` }, r).textContent = '1%';
    } else if (t >= 1.78) {                              // reading the card: three dots, one after another
      for (let i = 0; i < 3; i++) el('circle', { cx: 130 + i * 50, cy: 120, r: 13, fill: INK, opacity: Math.floor((t - 1.78) / .22) % 3 === i ? 1 : .28 }, r);
    } else el('text', { x: 180, y: 150, 'text-anchor': 'middle', 'font-size': 84, fill: INK, opacity: .75 }, r).textContent = 'TAP';
    for (let i = 0; i < 9; i++) el('rect', { x: 50 + (i % 3) * 92, y: 230 + Math.floor(i / 3) * 52, width: 72, height: 40, rx: 8, fill: '#55555e', class: 'ink', 'stroke-width': 4 }, r);
    // the beep, as three arcs off the top of the reader, right after the card touches
    const beep = during(t, 1.78, 2.3, .08);
    if (beep > 0) [0, 1, 2].forEach((i) => el('path', { d: `M ${RX + 140 - i * 22} ${272 - i * 20} Q ${RX + 180} ${244 - i * 26} ${RX + 220 + i * 22} ${272 - i * 20}`, fill: 'none', class: 'ink', 'stroke-width': 6, opacity: beep * (.9 - i * .22) }));

    // his right arm and the blue card: held up, out to the reader's face, held there, and back
    const HR = arm(d, 'R', mix(at(d, [100, 44]), [912, 600], out));
    card(HR, lerp(-90, -10, out), CARDS[0], d.scale); hand(HR, d.scale);
    sweatDrop(d, t, .15, 'L', 690);

    // the five percent the green card would have earned, rising off it like a ghost and gone
    const gh = (t - 5.0) / 2.3;
    if (gh > 0 && gh < 1) {
      const txt = el('text', { x: lerp(500, 440, ease(gh)) + 10 * Math.sin(gh * 7), y: lerp(470, 235, gh), 'text-anchor': 'middle', 'font-size': lerp(96, 150, ease(gh)), fill: '#2f9e5a',
        opacity: .62 * Math.min(1, gh / .15) * (1 - span(gh, .6, 1)) });
      txt.textContent = '5%';
    }
    camera([330, 150, 1200, 675], [392, 176, 1090, 613.125], span(t, 6.9, 8.57));
  },

  // "His money app wanted to help. It offered him a sixth card."
  k4(t) { moneyApp(t, false); },
  // "Nobody was going to tell Dave which card to use. Well. Almost nobody."
  k5(t) { moneyApp(t, true); },
};

// The two shots at the checkout with Dave's phone. The big phone is a close-up of the one in his
// hand: it grows out of it and two lines tie them together.
function moneyApp(t, second) {
  const sigh = second ? 1 : span(t, 3.0, 3.5);
  // k5: Dave looks to the cashier, then to the line, and gets nothing from either
  const toCashier = second ? visit(t, .9, 1.1, 1.55, 1.75) : 0, toLine = second ? visit(t, 1.8, 2.0, 2.5, 2.7) : 0;
  const shrug = second ? visit(t, 2.75, 2.92, 3.0, 3.2) : 0;
  const sees = second ? span(t, 3.75, 4.05) : 0;         // everyone sees the witch
  const happy = second && t >= 4.62;
  const man = who('man'), watch = second ? visit(t, 1.9, 2.2, 2.6, 2.9) : 0;
  const d = checkout({
    dave: { look: [8 * (1 - toCashier - toLine) + 14 * toCashier - 14 * toLine + 2 * sees, 3 - 9 * sees], tilt: 3 * toCashier - 3 * toLine,
      shut: blinks(t, second ? [.3, 4.5] : [1.38]), lids: !second && t > 1.5 || (second && t < .3),
      brows: happy ? CALM : WORRIED, browUp: 6 * sees, mouth: happy ? { smile: 9, w: 15 } : second && t >= .36 ? { wavy: 9 } : { smile: 0, w: 14 } },
    cashier: { shut: blinks(t, second ? [2.2] : [.8, 2.9]), look: [12 * toCashier - 14 * sees, -6 * toCashier - 6 * sees], tilt: 4 * toCashier, lids: !sees },
    woman: { bob: 5 * sigh * (1 - sees), lids: sigh > .5 && sees < .5, tilt: -4 * toLine, look: [-10 * toLine + 12 * sees, -6 * toLine - 7 * sees], shut: blinks(t, second ? [3.4] : [.5]) },
    man: { bob: 5 * sigh * (1 - sees), lids: sigh > .5 && sees < .5 && watch < .3, look: [6 * watch + 14 * sees * (1 - watch), 7 * watch - 7 * sees], tilt: 3 * watch, shut: blinks(t, second ? [.9] : [2.2]) },
    kid: { look: [6 * sigh * (1 - toLine) * (1 - sees) + 12 * sees, -5 * sigh * (1 - toLine) * (1 - sees) + 6 * toLine - 8 * sees], shut: blinks(t, second ? [3.0] : [1.9]) },
  }, { man: { L: mix(at(man, REST.man.L), at(man, [-34, 66]), watch) } });

  // the five cards he already has, drooping from his other hand
  const HL = arm(d, 'L', [at(d, [-72, 152])[0], at(d, [-72, 152])[1] - 8 * shrug]);
  fan(HL, d.scale * .9, 172, 14); hand(HL, d.scale);
  // his phone, in his right hand; it buzzes before the offer shows
  const HR = arm(d, 'R', [at(d, [96, 30])[0], at(d, [96, 30])[1] - 8 * shrug]);
  const buzz = second ? -5 * Math.sin(Math.PI * clamp((t - .36) / .4, 0, 1)) : during(t, .05, .45, .05) * 6 * Math.sin(t * 2 * Math.PI * 22);   // k5: the flick of the thumb that swipes the offer away
  const PW = 46 * d.scale, PH = 80 * d.scale, px = HR[0] - PW / 2, py = HR[1] - PH + 10;
  const small = g({ transform: `rotate(${buzz} ${HR[0]} ${HR[1]})` });
  el('rect', { x: px, y: py, width: PW, height: PH, rx: 8, fill: '#2b2b30', class: 'ink' }, small);
  el('rect', { x: px + 5, y: py + 6, width: PW - 10, height: PH - 12, rx: 5, fill: '#f5f2f8' }, small);
  if (!second && t > .03 && t < .5) [[-1, 0], [-1, 1], [1, 0], [1, 1]].forEach(([sx, row]) => el('line', { x1: HR[0] + sx * (PW / 2 + 12), y1: py + 14 + row * 30, x2: HR[0] + sx * (PW / 2 + 34), y2: py + 6 + row * 30, class: 'ink', 'stroke-width': 6 }));
  hand(HR, d.scale);

  // the close-up of his phone
  const grow = second ? 1 : span(t, .4, .85);
  if (grow > 0) {
    const X = 1100, Y = 250, W = 300, Hh = 600, z = lerp(PW / W, 1, grow), ox = lerp(px, X, grow), oy = lerp(py, Y, grow);
    if (grow > .98) [[px + PW, py, X, Y], [px + PW, py + PH, X, Y + Hh]].forEach((l) => el('line', { x1: l[0], y1: l[1], x2: l[2], y2: l[3], stroke: INK, 'stroke-width': 4, 'stroke-dasharray': '2 14', 'stroke-linecap': 'round', opacity: .55 }));
    const ph = g({ transform: `translate(${ox} ${oy}) scale(${z})` });
    el('rect', { x: 0, y: 0, width: W, height: Hh, rx: 36, fill: '#2b2b30', class: 'ink' }, ph);
    el('rect', { x: 18, y: 24, width: 264, height: 552, rx: 24, fill: '#f5f2f8' }, ph);
    const cp = el('clipPath', { id: 'scr' }, ph); el('rect', { x: 18, y: 24, width: 264, height: 552, rx: 24 }, cp);
    const scr = g({ 'clip-path': 'url(#scr)' }, ph);
    // the offer: a notification that pops up, and a sixth card that slides up from the bottom of the screen
    const gone = second ? span(t, .4, .8) : 0;           // k5: he swipes it away
    if (gone < 1 && (second || t >= .95)) {
      const off = g({ transform: `translate(${330 * gone} 0)` }, scr);
      const z2 = second ? 1 : pop(t, .95, .4);
      const n = g({ transform: `translate(150 165) scale(${z2}) translate(-122 -95)` }, off);
      el('rect', { x: 0, y: 0, width: 244, height: 190, rx: 18, fill: '#fff', class: 'ink', 'stroke-width': 4 }, n);
      el('circle', { cx: 34, cy: 36, r: 18, fill: '#e2473b' }, n);
      el('rect', { x: 62, y: 26, width: 120, height: 18, rx: 9, fill: '#c9c4cf' }, n);
      el('text', { x: 122, y: 92, 'text-anchor': 'middle', 'font-size': 34, fill: INK }, n).textContent = "YOU'RE";
      el('text', { x: 122, y: 134, 'text-anchor': 'middle', 'font-size': 34, fill: '#e2473b' }, n).textContent = 'PRE-';
      el('text', { x: 122, y: 176, 'text-anchor': 'middle', 'font-size': 34, fill: '#e2473b' }, n).textContent = 'APPROVED!';
      const rise = second ? 1 : span(t, 2.75, 3.2);
      const sixth = g({ transform: `translate(0 ${lerp(300, 0, rise)}) rotate(-8 150 380)` }, off);
      el('rect', { x: 70, y: 330, width: 160, height: 100, rx: 10, fill: '#c96bd1', class: 'ink' }, sixth);
      el('rect', { x: 90, y: 350, width: 36, height: 24, rx: 4, fill: '#f3d27a', class: 'ink', 'stroke-width': 3 }, sixth);
      const glint = second ? -1 : (t - 3.22) / .35;       // one streak of light across the new card as it lands
      if (glint > 0 && glint < 1) {
        const cg = el('clipPath', { id: 'six' }, sixth); el('rect', { x: 70, y: 330, width: 160, height: 100, rx: 10 }, cg);
        const gl = g({ 'clip-path': 'url(#six)' }, sixth), gx = lerp(50, 250, glint);
        el('rect', { x: gx - 12, y: 300, width: 24, height: 160, fill: '#fff', opacity: .55, transform: `rotate(20 ${gx} 380)` }, gl);
      }
    }
    // k5: the plain screen he is left with, then Witch Card arriving on it
    if (second && gone > 0) {
      const icon = pop(t, 4.5, .4);
      if (icon <= 0) { el('rect', { x: 60, y: 120, width: 180, height: 22, rx: 11, fill: '#c9c4cf', opacity: gone }, scr); el('rect', { x: 60, y: 160, width: 120, height: 22, rx: 11, fill: '#dcd8e2', opacity: gone }, scr); }
      else {
        el('image', { x: 40, y: 110, width: 220, height: 220, href: 'icon-512.png', transform: `translate(150 220) scale(${icon}) translate(-150 -220)` }, scr);
        el('rect', { x: 60, y: 370, width: 180, height: 22, rx: 11, fill: '#5B2E86', opacity: clamp(icon, 0, 1) }, scr);
        el('rect', { x: 80, y: 410, width: 140, height: 16, rx: 8, fill: '#c9c4cf', opacity: clamp(icon, 0, 1) }, scr);
      }
    }
  }
  if (!second) return;

  // "Well." A twinkle, up and to the left, where she will come from.
  const tw = during(t, 3.25, 3.75, .2);
  star(70, 96, 40 * tw, '#FFD67E');
  // "Almost nobody." She flies in on one curve and stops over Dave's shoulder, by the phone.
  const fly = span(t, 3.6, 4.5);
  if (t > 3.55) {
    const c = bez([-260, 130], [330, -120], [860, 176], fly), bob = 8 * Math.sin(t * 2 * Math.PI * 1.1) * fly;
    for (let i = 1; i <= 7; i++) {                       // gold dust behind her, thinning out
      const kk = fly - i * .045; if (kk <= 0 || fly >= 1 && i * .045 < (t - 4.5) * .6) continue;
      const q = bez([-260, 130], [330, -120], [860, 176], kk);
      el('circle', { cx: q[0] - 120 + 14 * Math.sin(i * 2.3), cy: q[1] + 70 + 10 * Math.cos(i * 1.7), r: 9 - i, fill: '#FFD67E', opacity: .85 - i * .1 });
    }
    el('image', { x: c[0] - 160, y: c[1] - 176 + bob, width: 320, height: 352, href: 'witch-fly.webp', transform: `rotate(${lerp(-10, 0, fly)} ${c[0]} ${c[1]})` });
  }
  // sparkles off the phone as the icon lands
  const sp = pop(t, 4.52, .35);
  if (sp > 0) [[1075, 330], [1425, 300], [1425, 560], [1075, 600]].forEach(([x, y], i) => star(x, y, 22 * clamp(sp, 0, 1.2) * (i % 2 ? 1 : .8)));
}

function drawShot(name, t) {
  while (svg.firstChild) svg.removeChild(svg.firstChild);
  svg.setAttribute('viewBox', FULL.join(' '));
  SHOTS[name](t);
}
window.drawShot = drawShot;
