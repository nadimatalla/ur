// Self-play tests of candidate rules for ancient race games. Run: node simulate.js [games]
// Each side is either 'plan' (looks one move ahead) or 'rand' (picks any legal move).
const N = +process.argv[2] || 5000;
let s = 12345; const R = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const bits = n => { let c = 0; for (let i = 0; i < n; i++) if (R() < .5) c++; return c; };
const dice4 = () => bits(4);                       // 0-4, as at Ur
const sticks = () => bits(4) || 5;                 // 1-4, none = 5
const die4 = () => 1 + (R() * 4 | 0);
const CAP = 3000;

function play(g, agents) {
  const st = g.init(); let p = 0, turns = 0, choice = 0, hits = 0, lead = 0, changes = 0;
  while (turns < CAP) {
    const roll = g.roll(); turns++;
    const ms = g.moves(st, p, roll); if (ms.length > 1) choice++;
    let again = false;
    if (ms.length) {
      let m = ms[0];
      if (agents[p] === 'rand') m = ms[R() * ms.length | 0];
      else { let b = -1e9; for (const x of ms) { const c = structuredCloneFast(st); const r = g.apply(c, p, x, roll); const v = g.value(c, p) + (r.again ? 3 : 0) + R() * .01; if (v > b) { b = v; m = x; } } }
      const r = g.apply(st, p, m, roll); again = r.again; if (r.hit) hits++;
      if (g.won(st, p)) return { w: p, turns, choice, hits, changes };
    } else again = g.againOnPass ? g.againOnPass(roll) : false;
    const d = Math.sign(g.prog(st, 0) - g.prog(st, 1)); if (d && d !== lead) { if (lead) changes++; lead = d; }
    if (!again) p = 1 - p;
  }
  return { w: -1, turns, choice, hits, changes };
}
const structuredCloneFast = a => [a[0].slice(), a[1].slice()];

// Race on a list of squares per player. position -1 = off board, L = home.
function race({ paths, rosettes, pieces, roll, extra = true, safe = true }) {
  const L = paths[0].length, ros = new Set(rosettes);
  const sq = (p, i) => paths[p][i], shared = paths.map((a, p) => new Set(a.filter(x => paths[1 - p].includes(x))));
  const g = {
    roll, init: () => [Array(pieces).fill(-1), Array(pieces).fill(-1)],
    moves(st, p, r) { if (!r) return []; const out = [], seen = new Set();
      st[p].forEach((x, i) => { if (x === L || seen.has(x)) return; seen.add(x); const t = x + r; if (t > L) return;
        if (t < L) { const q = sq(p, t); if (st[p].some((y, j) => j !== i && y >= 0 && y < L && sq(p, y) === q)) return;
          if (safe && ros.has(q) && st[1 - p].some(y => y >= 0 && y < L && sq(1 - p, y) === q)) return; }
        out.push([i, t]); }); return out; },
    apply(st, p, [i, t]) { st[p][i] = t; let hit = false; if (t < L) { const q = sq(p, t), o = st[1 - p]; for (let j = 0; j < o.length; j++) if (o[j] >= 0 && o[j] < L && sq(1 - p, o[j]) === q) { o[j] = -1; hit = true; } }
      return { hit, again: extra && t < L && ros.has(sq(p, t)) }; },
    won: (st, p) => st[p].every(x => x === L), prog: (st, p) => st[p].reduce((a, x) => a + x + 1, 0),
    value(st, p) { let v = this.prog(st, p) - this.prog(st, 1 - p); for (const x of st[p]) if (x >= 0 && x < L) { const q = sq(p, x); if (shared[p].has(q) && !(safe && ros.has(q))) { const k = paths[1 - p].indexOf(q); for (const y of st[1 - p]) if (y < k && k - y <= 4) v -= .25 * (x + 1); } } return v; }
  }; return g;
}
const own = p => p ? 2 : 0, k = (r, c) => r * 20 + c, rng = (a, b) => a <= b ? Array.from({ length: b - a + 1 }, (_, i) => a + i) : rng(b, a).reverse();
const entry = p => rng(3, 0).map(c => k(own(p), c));
const urR = [k(0, 0), k(2, 0), k(1, 3), k(0, 6), k(2, 6)];
const bell = p => [...entry(p), ...rng(0, 7).map(c => k(1, c)), k(own(p), 7), k(own(p), 6)];
const masters = p => [...entry(p), ...rng(0, 6).map(c => k(1, c)), k(own(p), 6), k(own(p), 7), k(1, 7), k(own(1 - p), 7), k(own(1 - p), 6)];
const murray = p => [...masters(p), ...rng(6, 0).map(c => k(1, c)), ...rng(0, 3).map(c => k(own(p), c))];
const late = p => [...entry(p), ...rng(0, 11).map(c => k(1, c))], lateR = [k(0, 0), k(2, 0), k(1, 3), k(1, 7), k(1, 11)];
const two = f => [f(0), f(1)];

// Fifty-eight Holes: private 29-hole tracks, goal = 30, start = 0.
function holes({ links, extra = [15, 25], roll = sticks, duel = [], exact = true, n = 5 }) {
  const g = { roll, init: () => [Array(n).fill(0), Array(n).fill(0)],
    moves(st, p, r) { const out = [], seen = new Set(); st[p].forEach((x, i) => { if (x === 30 || seen.has(x)) return; seen.add(x); let t = x + r; if (t > 30) { if (exact) return; t = 30; } const f = links[t] || t; const busy = q => q < 30 && st[p].some((y, j) => j !== i && y === q); if (busy(t) || busy(f)) return; out.push([i, f, t]); }); return out; },
    apply(st, p, [i, f, t]) { st[p][i] = f; let hit = false; if (duel.includes(f)) { const o = st[1 - p]; for (let j = 0; j < n; j++) if (o[j] === f) { o[j] = 0; hit = true; } } return { hit, again: extra.includes(t) || extra.includes(f) }; },
    won: (st, p) => st[p].every(x => x === 30), prog: (st, p) => st[p].reduce((a, x) => a + x, 0), value(st, p) { return this.prog(st, p) - this.prog(st, 1 - p); } }; return g;
}
// Senet: shared 30-square track; 31 = off. Optional pair protection and three-block.
function senet({ n = 5, capture = 'swap', pairs = true, back = true, water = 'house15' }) {
  const occ = (st, q) => st[0].includes(q) ? 0 : st[1].includes(q) ? 1 : -1;
  const again = r => r === 1 || r >= 4;
  const rebirth = st => { let q = 15; while (q > 0 && occ(st, q) >= 0) q--; return q || 1; };
  const ok = (st, p, x, t) => { const o = occ(st, t); if (o === p) return false;
    if (o === 1 - p) { if (t >= 26) { if (t >= 28 || t === 26) return false; } if (pairs && ((t > 1 && occ(st, t - 1) === o) || (t < 30 && occ(st, t + 1) === o))) return false; }
    if (pairs) { let run = 0; for (let q = Math.min(x, t) + 1; q < Math.max(x, t); q++) { run = occ(st, q) === 1 - p ? run + 1 : 0; if (run >= 3) return false; } } return true; };
  const g = { roll: sticks, againOnPass: again, init: () => two(p => Array.from({ length: n }, (_, i) => 2 * i + 1 + p)),
    moves(st, p, r) { const f = [], b = []; st[p].forEach((x, i) => { if (x === 31) return;
        if (x >= 28) { if (r === 31 - x) f.push([i, 31]); return; }
        if (x === 26 && r === 5) { f.push([i, 31]); return; }
        const t = x + r; if (x < 26 && t > 26) return; if (t <= 30 && ok(st, p, x, t)) f.push([i, t]);
        const u = x - r; if (back && x < 26 && u >= 1 && ok(st, p, x, u) && occ(st, u) < 0) b.push([i, u]); });
      return f.length ? f : b; },
    apply(st, p, [i, t], r) { const x = st[p][i]; let hit = false; if (t <= 30) { const j = st[1 - p].indexOf(t); if (j >= 0) { hit = true; st[1 - p][j] = 0; st[p][i] = t; if (capture === 'swap') st[1 - p][j] = x; else { let q = 1; while (occ(st, q) >= 0) q++; st[1 - p][j] = q; } } }
      st[p][i] = t; if (t === 27) { st[p][i] = 0; st[p][i] = rebirth(st); } return { hit, again: again(r) }; },
    won: (st, p) => st[p].every(x => x === 31), prog: (st, p) => st[p].reduce((a, x) => a + x, 0), value(st, p) { let v = this.prog(st, p) - this.prog(st, 1 - p); if (pairs) for (const x of st[p]) if (x < 26 && (st[p].includes(x + 1))) v += 1; return v; } }; return g;
}
const med = (a, q) => a.sort((x, y) => x - y)[a.length * q | 0];
function report(name, g) {
  const t = []; let first = 0, done = 0, ch = 0, hit = 0, lc = 0, tt = 0;
  for (let i = 0; i < N; i++) { const r = play(g, ['plan', 'plan']); if (r.w < 0) continue; done++; if (!r.w) first++; t.push(r.turns); tt += r.turns; ch += r.choice; hit += r.hits; lc += r.changes; }
  let sk = 0, sd = 0; for (let i = 0; i < N; i++) { const a = i % 2; const r = play(g, a ? ['rand', 'plan'] : ['plan', 'rand']); if (r.w < 0) continue; sd++; if (r.w === a) sk++; }
  console.log(name.padEnd(46), 'finish', (100 * done / N).toFixed(1), '| throws med', med(t, .5), 'p90', med(t, .9), '| first', (100 * first / done).toFixed(1), '| planner beats random', (100 * sk / sd).toFixed(1), '| real choice', (100 * ch / tt).toFixed(0) + '%', '| hits', (hit / done).toFixed(1), '| lead changes', (lc / done).toFixed(1));
}
// Mehen: hide 1-5 marbles, opponent guesses.
const mix = w => { let x = R(), i = 0; while ((x -= w[i]) > 0 && i < 4) i++; return i + 1; };
function stage(retreat) { // solve the hide/guess stage game by fictitious play
  const pay = (h, q) => h === q ? (retreat ? -h : 0) : h; const H = Array(5).fill(0), G = Array(5).fill(0); H[4] = 1; G[4] = 1;
  for (let i = 0; i < 400000; i++) { let b = -1e9, bi = 0, c = 1e9, ci = 0; for (let a = 0; a < 5; a++) { let u = 0, v = 0; for (let j = 0; j < 5; j++) { u += G[j] * pay(a + 1, j + 1); v += H[j] * pay(j + 1, a + 1); } if (u > b) { b = u; bi = a; } if (v < c) { c = v; ci = a; } } H[bi]++; G[ci]++; }
  const n = a => { const z = a.reduce((x, y) => x + y); return a.map(x => x / z); }; return [n(H), n(G)]; }
function mehen(name, L, mode, first) {
  const [H, G] = stage(mode === 'retreat' || mode === 'shield'), U = Array(5).fill(.2);
  const run = (hs, gs) => { const pos = [0, 0], lions = [3, 3]; let p = 0, t = 0, right = 0, lead = 0, lc = 0; for (;;) { t++; const h = mix(hs[p]), q = mix(gs[1 - p]);
      if (h !== q) pos[p] += h; else { right++; if (mode === 'retreat') pos[p] = Math.max(0, pos[p] - h); if (mode === 'shield') { if (h >= 4 && lions[p]) lions[p]--; else pos[p] = Math.max(0, pos[p] - h); } if (mode === 'lions' && !--lions[p]) { lions[p] = 3; pos[p] = 0; } }
      const d = Math.sign(pos[0] - pos[1]); if (d && d !== lead) { if (lead) lc++; lead = d; } if (pos[p] >= L) return { w: p, t, right, lc }; p = 1 - p; } };
  let f = 0, sk = 0, r = 0, tt = 0, lc = 0; const ts = []; for (let i = 0; i < N; i++) { const a = run([H, H], [G, G]); ts.push(a.t); tt += a.t; r += a.right; lc += a.lc; if (!a.w) f++; const b = i % 2; const c = run(b ? [U, H] : [H, U], b ? [U, G] : [G, U]); if (c.w === b) sk++; }
  console.log(name.padEnd(46), '| turns med', med(ts, .5), 'p90', med(ts, .9), '| first', (100 * f / N).toFixed(1), '| solver beats uniform', (100 * sk / N).toFixed(1), '| right guesses', (100 * r / tt).toFixed(0) + '%', '| lead changes', (lc / N).toFixed(1), '| hide', H.map(x => x.toFixed(2)).join(' '), 'guess', G.map(x => x.toFixed(2)).join(' '));
}
console.log('--- Ur, 7 pieces, throws 0-4');
for (const [n, f] of [['Bell/Finkel path 14', bell], ['Masters path 16', masters], ['Murray path 27', murray]]) report(n, race({ paths: two(f), rosettes: urR, pieces: 7, roll: dice4 }));
console.log('--- Later Twenty Squares, 5 pieces');
for (const [e, sa] of [[1, 1], [1, 0], [0, 1], [0, 0]]) report(`rosette extra=${e} safe=${sa}`, race({ paths: two(late), rosettes: lateR, pieces: 5, roll: dice4, extra: !!e, safe: !!sa }));
console.log('--- Shahr-i Sokhta core, 10 runners, no blockers');
for (const n of [10, 7]) report(`${n} runners, path 12, die 1-4`, race({ paths: two(p => [...entry(p), ...rng(0, 7).map(c => k(1, c))]), rosettes: urR, pieces: n, roll: die4 }));
console.log('--- Fifty-eight Holes, 5 pegs, throws 1-5');
report('no links', holes({ links: {} }));
report('all retreats (Carter)', holes({ links: { 20: 6, 10: 8 } }));
report('all shortcuts', holes({ links: { 6: 20, 8: 10 } }));
report('both directions', holes({ links: { 6: 20, 20: 6, 8: 10, 10: 8 } }));
report('retreats + duels at 8,10', holes({ links: { 20: 6 }, duel: [8, 10] }));
report('both directions + duels at 6,8,10,20', holes({ links: { 6: 20, 20: 6, 8: 10, 10: 8 }, duel: [6, 8, 10, 20] }));
report('both directions, non-exact finish', holes({ links: { 6: 20, 20: 6, 8: 10, 10: 8 }, exact: false }));
console.log('--- Senet, throws 1-5');
for (const n of [5, 7]) for (const c of ['swap', 'restart']) for (const pr of [true, false]) report(`${n} pieces ${c} pairs=${pr}`, senet({ n, capture: c, pairs: pr }));
report('5 pieces swap pairs, no backward moves', senet({ back: false }));
console.log('--- Mehen');
for (const L of [40, 70]) for (const m of ['stay', 'retreat', 'shield', 'lions']) mehen(`${L} spaces, right guess: ${m}`, L, m);
