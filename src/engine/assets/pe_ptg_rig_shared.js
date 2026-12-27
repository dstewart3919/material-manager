/* =====================================================================
   MORE TEXTURES FOR THE PARALLAX TEXTURE GENERATOR: wraps and grips, machine detail, ship hulls, organic detail, blade and metal finishes (PTG_RIG). v223.   @after engine/assets/pe_matlib_shared.js
   Made for the Rig & Motion Lab, to take the place of small modelled parts. Same form as the generator's own: def(id, about, setup), setup gives a function
   for one texel. They join its list through PTG.more, so its normals, shade, worker threads and settings all work on them.
   Beside colour, height and roughness these give three more numbers a texel: o.m metal, o.e glow, o.t how much of the colour is the tint.
   Everything wraps in both directions. about.mm is the true width of a tile, about.dep the true depth of its relief, both in millimetres; about.tint the colour
   that o.t stands for. The shapes, scrolls and signs are made up here from arithmetic: nothing is copied, and the signs are no known alphabet.
   ===================================================================== */
const PTG_RIG = function (T, self, postMessage) {
  const { ss, cl, mix, hash, rng, vn, fbm, def, REG, META } = T, NAMES = new Set(), PI = Math.PI, TAU = PI * 2;
  /* depth as a share of the tile's width, from the true sizes; where a real one would be too shallow to see (big hulls) or fine as dust (finishes), a little more */
  const slope = a => Math.max(a.dep / a.mm, a.mm >= 1000 ? .03 : a.mm === 500 ? .003 : a.dep < .1 ? .0011 : a.dep < 1 ? .014 : .02);
  const add = (id, name, a, setup) => {
    NAMES.add(id);
    def(id, { name, g: a.g, look: { depth: slope(a), puddle: 0, tile: a.lay || 1.2 }, p: a.p || [], sel: a.sel || [], mm: a.mm, dep: a.dep, tint: a.tint, rig: 1 }, setup);
  };
  const fr = x => x - Math.floor(x), tri = x => 1 - Math.abs(2 * fr(x) - 1), dome = c => Math.sqrt(Math.max(0, 1 - 4 * c * c)), md = (a, n) => ((a % n) + n) % n;
  /* one texel: colour c times k; t tint share; m metal; ro roughness; h height */
  const put = (o, c, k, h, ro, m, t) => {
    o.r = c[0] * k;
    o.g = c[1] * k;
    o.b = c[2] * k;
    o.h = h;
    o.ro = ro;
    o.m = m;
    o.t = t;
  };
  const over = (o, c, a, t, m, ro) => {
    if (a <= 0)
      return;
    o.r += (c[0] - o.r) * a;
    o.g += (c[1] - o.g) * a;
    o.b += (c[2] - o.b) * a;
    o.t += (t - o.t) * a;
    if (m != null)
      o.m += (m - o.m) * a;
    if (ro != null)
      o.ro += (ro - o.ro) * a;
  };
  /* distance to a rounded box, a six-sided bar, a stadium */
  const box = (x, y, w, h, r) => {
    const a = Math.abs(x) - w + r, b = Math.abs(y) - h + r;
    return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - r;
  };
  const hex = (x, y, r) => {
    x = Math.abs(x);
    y = Math.abs(y);
    return Math.max(x * .8660254 + y * .5, y) - r;
  };
  const wrapd = (a, b, n) => {
    let d = a - b;
    return d - n * Math.round(d / n);
  };
  /* cells with a border distance; answers in W */
  const W = { d1: 0, d2: 0, id: 0, x: 0, y: 0, e: 0 };
  const vo = (x, y, nx, ny, s, j) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    let d1 = 9, d2 = 9, id = 0, gx = 0, gy = 0;
    for (let b = -1; b <= 1; b++)
      for (let a = -1; a <= 1; a++) {
        const cx = md(xi + a, nx), cy = md(yi + b, ny), px = xi + a + .5 + (hash(cx, cy, s) - .5) * j - x, py = yi + b + .5 + (hash(cx, cy, s + 77) - .5) * j - y, d = px * px + py * py;
        if (d < d1) {
          d2 = d1;
          d1 = d;
          id = cy * nx + cx;
          gx = px;
          gy = py;
        }
        else if (d < d2)
          d2 = d;
      }
    W.d1 = Math.sqrt(d1);
    W.d2 = Math.sqrt(d2);
    W.id = id;
    W.x = gx;
    W.y = gy;
    W.e = W.d2 - W.d1;
  };
  const wn = (u, v, s) => fbm(u, v, 14, 4, s) * 1.15 - .02;
  const DIRT = [.07, .06, .05], STEEL = [.62, .63, .65], BARE = [.72, .72, .73];
  /* painted or bare metal plate: small unevenness, worn specks; k and rough come back in Q */
  const Q = { k: 1, n: 0, f: 0 };
  const plate = (u, v, s) => {
    Q.n = fbm(u, v, 5, 4, s);
    Q.f = vn(u * 256, v * 256, 256, 256, s + 5);
    Q.k = .88 + .16 * Q.n + .05 * (Q.f - .5);
  };
  /* ================= A. wraps and grips ================= */
  add('rigwire', 'Twisted wire wrap', { g: 3, mm: 24, dep: 1.2, tint: [.83, .62, .24], p: [['wires', 'Wires per tile', 6, 20, 2, 12], ['twist', 'Twists per tile', 6, 30, 1, 15]], sel: [['metal', 'Metal', [['gold', 'Gold'], ['steel', 'Steel']]]] }, (P, s) => {
    const n = P.wires | 0, K = P.twist | 0, c0 = P.metal === 'steel' ? [.66, .67, .69] : [.83, .62, .24];
    return (u, v, o) => {
      const r = v * n + u * 2, i = Math.floor(r), c = r - i - .5, d = dome(c * .97), a = Math.asin(cl(c * 1.94, -1, 1)) / PI, dir = md(i, 2) ? 1 : -1, st = fr(u * K * 2 + dir * a * 1.6), sd = dome((st - .5) * .98);
      const h = .15 + d * (.42 + .43 * sd), g = fbm(u, v, 32, 3, s), cav = ss(.75, .25, h);
      put(o, c0, (.8 + .25 * sd) * (.92 + .14 * g), h, .24 + .12 * g, 1, 1);
      over(o, DIRT, cav * .75, 0, .3, .7);
    };
  });
  add('rigstrip', 'Leather strip wrap', { g: 13, mm: 60, dep: 1.8, tint: [.36, .2, .11], p: [['turns', 'Turns per tile', 2, 8, 1, 4], ['worn', 'Wear', 0, 1, .01, .4]] }, (P, s) => {
    const n = P.turns | 0;
    return (u, v, o) => {
      const wob = (fbm(u, v, 5, 2, s + 9) - .5) * .09, r = v * n + u + wob, c = fr(r), lip = ss(0, .05, c), roll = ss(1, .93, c);
      vo(u * 64, v * 64, 64, 64, s, .9);
      const peb = ss(.02, .4, W.e), cr = Math.pow(1 - Math.abs(vn(u * 18 + 3 * wob, v * 60, 18, 60, s + 3) * 2 - 1), 6), n1 = fbm(u, v, 9, 4, s + 4), rise = Math.pow(1 - c, .8);
      const h = .12 + (.3 + .5 * rise) * lip * (.85 + .15 * roll) + .05 * peb - .035 * cr + .03 * n1;
      put(o, [.36, .2, .11], (.72 + .2 * peb + .25 * (n1 - .3)) * (1 - .25 * cr), h, .62 - .12 * peb + .1 * n1, 0, 1);
      const edge = ss(.1, .045, c) * lip;
      over(o, [.55, .37, .23], edge * (.35 + P.worn * .6) * (.5 + n1), .3, 0, .75);
      over(o, DIRT, (1 - lip) * .9 + ss(.9, 1, c) * .55, 0, 0, .9);
    };
  });
  add('rigcord', 'Flat cord wrap, diamond gaps', { g: 13, mm: 45, dep: 2.6, tint: [.09, .1, .14], p: [['cross', 'Crossings per tile', 2, 6, 1, 3], ['gap', 'Gap', .15, .5, .01, .36]] }, (P, s) => {
    const n = P.cross | 0, g = P.gap, tape = (q, al) => {
      const c = (fr(q) - .5) / (1 - g), a = Math.abs(c) * 2;
      return a > 1 ? -1 : a;
    };
    return (u, v, o) => {
      const p = (u + v) * n, q = (u - v) * n, a = tape(p), b = tape(q), even = md(Math.floor(p) + Math.floor(q), 2) === 0;
      const top = a >= 0 && (b < 0 || even) ? 1 : b >= 0 ? 2 : 0;
      if (!top) {
        vo(u * 42, v * 42, 42, 42, s, .55);
        const big = .5 + .5 * hash(W.id, 3, s), k = dome(cl(W.d1 / .56, 0, 1) * .5) * big;
        put(o, [.82, .79, .7], .62 + .42 * k, .06 + .17 * k, .5, 0, 0);
        const near = Math.min(Math.abs(fr(p) - .5), Math.abs(fr(q) - .5));
        return;
      }
      const e = top === 1 ? a : b, al = top === 1 ? q : p, ac = (top === 1 ? fr(p) : fr(q)) - .5, both = a >= 0 && b >= 0;
      const th = tri(ac * 18), rib = tri(al * 14 + (Math.floor(ac * 18) & 1) * .5), hump = both ? .22 * Math.cos((fr(al) - .5) * PI) : -.02, f = vn(u * 200, v * 200, 200, 200, s);
      const h = .5 + hump + .1 * Math.sqrt(1 - Math.min(1, e * e) * .9) + .035 * rib * th;
      put(o, [.09, .1, .14], .75 + .4 * rib * (.4 + .6 * th) + .2 * f, h, .86, 0, 1);
      if (e > .9)
        over(o, DIRT, (e - .9) * 6, .5);
    };
  });
  add('rigpara', 'Paracord wrap', { g: 13, mm: 32, dep: 2, tint: [.29, .31, .19], p: [['turns', 'Turns per tile', 4, 12, 1, 8], ['fleck', 'Flecks', 0, 1, .01, .6]] }, (P, s) => {
    const n = P.turns | 0, K = 16;
    return (u, v, o) => {
      const r = v * n + u, c = fr(r) - .5, d = dome(c * .97), a = Math.asin(cl(c * 1.94, -1, 1)) / PI, x = u * K, p = x + a * 3, q = x - a * 3, ip = Math.floor(p), iq = Math.floor(q), up = md(ip + iq, 2) === 0;
      const st = up ? fr(p) : fr(q), oth = up ? fr(q) : fr(p), b = dome((st - .5) * .95) * (.7 + .3 * dome((oth - .5) * .9)), th = .7 + .3 * tri(st * 3), f = vn(u * 220, v * 220, 220, 220, s);
      const h = .1 + d * (.72 + .16 * b), cav = ss(.5, .15, h), fl = md(up ? ip : iq, 8) === 2 ? P.fleck : 0;
      put(o, [.29, .31, .19], (.62 + .42 * b) * th * (.9 + .2 * f), h, .82, 0, 1);
      over(o, [.6, .53, .38], fl * b, 0);
      over(o, DIRT, cav * .85, 0);
    };
  });
  add('rigstipple', 'Stippled polymer grip', { g: 3, mm: 30, dep: .8, tint: [.085, .087, .09], p: [['dots', 'Dots across', 20, 60, 1, 38]] }, (P, s) => {
    const n = P.dots | 0;
    return (u, v, o) => {
      vo(u * n, v * n, n, n, s, .85);
      const r = .34 + .16 * hash(W.id, 1, s), d = W.d1 / r, pk = d < 1 ? 1 - d * d * .9 : 0, rim = Math.exp(-Math.pow((d - 1.12) / .18, 2)), hgt = .55 + .45 * hash(W.id, 2, s), f = fbm(u, v, 90, 2, s + 2);
      put(o, [.085, .087, .09], .8 + .3 * pk * hgt + .25 * f, .25 + .62 * pk * hgt + .1 * rim + .05 * f, .74 - .14 * pk + .1 * f, 0, 1);
    };
  });
  add('rigchecker', 'Checkered wood grip', { g: 12, mm: 30, dep: .9, tint: [.36, .19, .09], p: [['lines', 'Lines per tile', 12, 32, 1, 20]] }, (P, s) => {
    const n = P.lines | 0, m = Math.round(n / 2);
    return (u, v, o) => {
      const a = tri(u * n + v * m), b = tri(u * n - v * m), py = Math.min(a, b), tip = Math.min(py, .84), w = fbm(u, v, 3, 3, s), gr = vn(u * 90 + 0, v * 4, 90, 4, s + 2) * .6 + vn(u * 180, v * 7, 180, 7, s + 3) * .4, band = tri(u * 3 + (w - .5) * 2.4);
      const k = .72 + .3 * gr + .2 * (band - .5);
      put(o, [.36, .19, .09], k * (.72 + .36 * tip), .06 + .9 * tip + .04 * (gr - .5), .42 + .2 * (1 - tip) + .08 * gr, 0, 1);
      over(o, DIRT, ss(.22, .02, py) * .7, 0, 0, .85);
    };
  });
  add('rigrubber', 'Ribbed rubber grip', { g: 3, mm: 40, dep: 2.2, tint: [.075, .076, .08], p: [['ribs', 'Ribs per tile', 4, 14, 2, 8]] }, (P, s) => {
    const n = P.ribs | 0, m = 4;
    return (u, v, o) => {
      const y = v * n, j = Math.floor(y), c = Math.abs(fr(y) - .5) * 2, x = fr(u * m + (j & 1) * .5) - .5, cut = ss(.035, .075, Math.abs(x) - .0), rib = ss(.78, .5, c) * cut, f = fbm(u, v, 80, 2, s), n1 = fbm(u, v, 6, 3, s + 1), mic = rib > .9 ? tri(u * 60) * tri(v * 60) : 0;
      put(o, [.075, .076, .08], .82 + .22 * n1 + .2 * rib, .12 + .74 * rib + .05 * mic + .03 * f, .84 - .16 * rib + .08 * f, 0, 1);
      over(o, [.2, .19, .17], (1 - rib) * .28 * n1, 0, 0, .95);
    };
  });
  /* ================= B. machine detail ================= */
  const GUN = [.2, .21, .23];
  const bolts = kind => (P, s) => {
    const n = 4;
    return (u, v, o) => {
      const X = u * n, Y = v * n, i = md(Math.floor(X), n), j = md(Math.floor(Y), n), x = (fr(X) - .5) * 30, y = (fr(Y) - .5) * 30, r = Math.hypot(x, y);
      plate(u, v, s);
      /* a raised strap under each row */
      const sb = Math.abs(y) - 11.5, strap = ss(.5, -.5, sb);
      let h = .22 + .16 * strap + .012 * (Q.n - .5), k = Q.k, m = .15, ro = .5 + .15 * Q.n, t = 1, c = [.36, .38, .4], cav = ss(1.6, 0, Math.abs(sb)) * (sb > 0 ? 1 : .15), wear = ss(.8, .1, Math.abs(sb + .5)) * (sb < 0 ? 1 : 0) * ss(.45, .7, wn(u, v, s + 8));
      const a = hash(i, j, s) * TAU, ca = Math.cos(a), sa = Math.sin(a), xr = x * ca - y * sa, yr = x * sa + y * ca;
      if (kind === 'hex') {
        const w = r - 9.4, hd = hex(xr, yr, 6.6);
        if (w < 0) {
          h = Math.max(h, .38 + .1 * ss(0, -.6, w));
          k = .95 + .1 * Q.f;
          m = 1;
          ro = .38;
          t = 0;
          c = STEEL;
        }
        else
          cav = Math.max(cav, ss(1.8, 0, w));
        if (hd < 0) {
          const cham = ss(-.1, -1, -(7.6 - r) * 1);
          h = .92 - .16 * ss(6.4, 7.8, r) + .02 * ss(5.6, 5.2, r) * (Math.abs(r - 5) < .3 ? -1 : 0);
          h = mix(.55, h, ss(0, -.5, hd));
          k = .98 + .12 * vn(u * 300, v * 300, 300, 300, s + 3) - .1 * ss(.5, 0, Math.abs(r - 4.6));
          ro = .32 + .1 * Q.f;
        }
        else if (w < 0)
          cav = Math.max(cav, ss(1.2, 0, hd) * .8);
      }
      else if (kind === 'socket') {
        const w = r - 7.6, hd = hex(xr, yr, 3.6);
        if (w < 0) {
          h = mix(.5, .95, ss(0, -.7, w)) - .05 * ss(6.2, 7.5, r);
          c = [.17, .17, .18];
          k = 1 + .15 * Q.f;
          m = 1;
          t = 0;
          ro = .36;
          if (w > -1.1 && tri(Math.atan2(y, x) / TAU * 36) > .5)
            h -= .07;
          if (hd < 0) {
            h = mix(.8, .3, ss(0, -.5, hd));
            k = .45;
            ro = .6;
          }
          else if (hd < .5)
            k = 1.5;
        }
        else
          cav = Math.max(cav, ss(2.2, 0, w));
      }
      else {
        const w = r - 7.4, cr = Math.min(Math.max(Math.abs(xr) - 3.6, Math.abs(yr) - .85), Math.max(Math.abs(yr) - 3.6, Math.abs(xr) - .85));
        if (w < 0) {
          h = .36 - .12 * ss(-.6, 0, w);
          c = STEEL;
          k = .85 + .1 * vn(r * 6, 0, 512, 4, s) + .1 * Q.f;
          m = 1;
          t = 0;
          ro = .34;
          if (cr < 0) {
            h = .36 - .3 * ss(0, -.5, cr) * ss(4.2, 1, r);
            k *= .5;
          }
        }
        else {
          h -= .14 * ss(.8, 0, w);
          cav = Math.max(cav, ss(1, 0, w));
        }
      }
      put(o, c, k, h, ro, m, t);
      over(o, BARE, wear * .8, 0, 1, .35);
      over(o, DIRT, cav * .6, t * .4, .1, .85);
    };
  };
  add('righex', 'Hex bolt rows', { g: 3, mm: 120, dep: 9, tint: [.36, .38, .4] }, bolts('hex'));
  add('rigsocket', 'Socket screw rows', { g: 3, mm: 120, dep: 10, tint: [.36, .38, .4] }, bolts('socket'));
  add('rigflush', 'Flush screw rows', { g: 3, mm: 120, dep: 3, tint: [.36, .38, .4] }, bolts('flush'));
  add('rigslats', 'Vent slats', { g: 3, mm: 160, dep: 16, tint: [.3, .32, .34], p: [['slats', 'Slats per tile', 4, 16, 1, 8]] }, (P, s) => {
    const n = P.slats | 0;
    return (u, v, o) => {
      const y = fr(v * n), x = Math.abs(fr(u * 2) - .5) * 80, post = ss(35.4, 36.4, x);
      plate(u, v, s);
      /* a blade leaning back: high at its lower edge, then the dark gap */
      const bl = ss(0, .04, y) * ss(.72, .69, y), h0 = bl * (.3 + .55 * y / .7) + .03;
      let h = Math.max(h0, post * .95), k = Q.k * (post > .5 ? 1 : .8 + .3 * y);
      put(o, [.3, .32, .34], k, h, .46 + .16 * Q.n, .2, 1);
      const dark = (1 - bl) * (1 - post);
      over(o, [.012, .012, .014], dark, 0, 0, .95);
      over(o, BARE, ss(.6, .68, y) * bl * (1 - post) * ss(.4, .7, wn(u, v, s + 4)) * .7, 0, 1, .34);
      over(o, DIRT, ss(.2, 0, y) * (1 - post) * .5 * bl + ss(33, 35.4, x) * (1 - post) * .5, .3);
      const sx = 40 - x, sy = (fr(v * 4) - .5) * 40, sr = Math.hypot(sx, sy);
      if (post > .9 && sr < 2.2) {
        o.h -= .04 * ss(2.2, 1.7, sr) * (Math.abs(sy) < .5 ? 2 : .2);
        over(o, STEEL, .8, 0, 1, .35);
      }
    };
  });
  add('riglouvre', 'Pressed louvres', { g: 3, mm: 160, dep: 11, tint: [.42, .43, .41], p: [['rows', 'Rows per tile', 4, 12, 1, 8]] }, (P, s) => {
    const n = P.rows | 0, H = 160 / n;
    return (u, v, o) => {
      const x = (fr(u * 2) - .5) * 80, y = fr(v * n) * H - H * .5;
      plate(u, v, s);
      /* a scoop: rises from the top, ends in a lip with a slit under it */
      const wd = 32, dx = Math.max(0, Math.abs(x) - wd + 7), top = -H * .34, lip = H * .26, inY = (y - top) / (lip - top), prof = inY > 0 && inY < 1 ? Math.sin(inY * PI * .5) : 0, side = Math.sqrt(Math.max(0, 1 - (dx / 7) ** 2)), up = Math.pow(prof, .8) * side;
      let h = .2 + .72 * up + .01 * Q.n, k = Q.k;
      const slit = y >= lip && y < lip + H * .13 && Math.abs(x) < wd - 1 ? ss(lip + H * .13, lip + H * .06, y) : 0;
      h -= slit * .18;
      put(o, [.42, .43, .41], k * (1 + .1 * up), h, .44 + .15 * Q.n, .15, 1);
      over(o, [.015, .015, .016], slit, 0, 0, .95);
      over(o, BARE, up > .75 && y > lip - 1.6 ? ss(.35, .65, wn(u, v, s + 6)) * .85 : 0, 0, 1, .33);
      over(o, DIRT, ss(H * .3, H * .13, y - lip) * (y > lip ? 1 : 0) * .35 * side, .4);
    };
  });
  const shroud = slot => (P, s) => {
    const nx = 4, ny = slot ? 6 : 4, S = slot ? 96 : 60;
    return (u, v, o) => {
      const cy = v * ny, j = Math.floor(cy), y = (fr(cy) - .5) * S / ny, m = slot ? 2 : nx, x = (fr(u * m + (j & 1) * .5) - .5) * S / m, d = slot ? box(x, y, 17, 4.2, 4.2) : Math.hypot(x, y) - 4.6;
      plate(u, v, s);
      const br = vn(u * 6, v * 300, 6, 300, s + 2);
      const ch = ss(0, 1.5, d), inn = ss(.1, -.5, d);
      let h = .72 + .2 * ch - inn * .68;
      put(o, GUN, Q.k * (.9 + .2 * br), h, .36 + .12 * br, .9, 1);
      over(o, BARE, ss(.9, .3, Math.abs(d - .5)) * ss(.42, .7, wn(u, v, s + 7)) * .7, 0, 1, .3);
      if (d < 0) {
        /* the barrel seen through the hole */
        const b = .5 + .5 * Math.cos((fr(v) - .5) * TAU);
        o.h = Math.min(o.h, .06);
        over(o, [.05, .05, .055], inn, 0, .6, .5);
      }
    };
  };
  add('righoles', 'Barrel shroud, round holes', { g: 3, mm: 60, dep: 3.5, tint: GUN }, shroud(false));
  add('rigslots', 'Barrel shroud, slots', { g: 3, mm: 96, dep: 4, tint: GUN }, shroud(true));
  add('rigfins', 'Cooling fins', { g: 3, mm: 60, dep: 12, tint: [.44, .45, .47], p: [['fins', 'Fins per tile', 5, 20, 1, 10]] }, (P, s) => {
    const n = P.fins | 0;
    return (u, v, o) => {
      const c = Math.abs(fr(v * n) - .5) * 2, cut = ss(.012, .02, Math.abs(fr(u * 2) - .5) * .5), t = ss(.52, .36, c), f = t * cut, br = vn(u * 4, v * 400, 4, 400, s), n1 = fbm(u, v, 6, 3, s + 1);
      const deep = 1 - ss(.36, 1, c);
      put(o, [.44, .45, .47], (.8 + .2 * br) * (.35 + .65 * Math.max(f, deep * .5)), .04 + .9 * f + .1 * deep * (1 - f), .36 + .14 * n1 + .25 * (1 - f), .95, 1);
      over(o, BARE, ss(.2, .36, c) * f * .5 * ss(.4, .7, n1 + .1), 0, 1, .3);
      over(o, DIRT, (1 - f) * (.45 + .4 * n1), 0, .3, .85);
    };
  });
  add('rigrail', 'Accessory rail slots', { g: 3, mm: 60, dep: 5, tint: [.14, .145, .15] }, (P, s) => (u, v, o) => {
    const y = Math.abs(fr(v * 2) - .5) * 30, x = Math.abs(fr(u * 6) - .5) * 10;
    plate(u, v, s);
    /* across: the bed, the slope up to the rail, a shallow channel in the middle; along: a slot between every pair of teeth */
    const rail = ss(12.2, 10, y), slot = ss(2.35, 2.75, x), br = vn(u * 5, v * 320, 5, 320, s + 2);
    let h = .18 + rail * (.32 + .46 * slot);
    h -= .1 * ss(2.6, 2.1, y) * rail * slot;
    const edge = rail * (ss(.5, .1, Math.abs(x - 2.9)) * (y < 10 ? 1 : 0) + ss(.5, .1, Math.abs(y - 9.8)) * slot), flat = y > 12.2 ? ss(12.2, 13, y) : 0;
    h += flat * .05;
    put(o, [.14, .145, .15], Q.k * (.9 + .2 * br), h, .5 + .12 * Q.n, .75, 1);
    over(o, BARE, cl(edge, 0, 1) * ss(.38, .68, wn(u, v, s + 5)) * .8, 0, 1, .32);
    over(o, DIRT, rail * (1 - slot) * .4 + ss(1.4, 0, Math.abs(y - 12.6)) * .6, .4, .2, .85);
  });
  add('rigbraid', 'Braided steel hoses', { g: 3, mm: 48, dep: 7, tint: [.6, .61, .63], p: [['hoses', 'Hoses per tile', 1, 4, 1, 3]] }, (P, s) => {
    const n = P.hoses | 0, K = 10;
    return (u, v, o) => {
      const c = fr(v * n) - .5, d = dome(c * 1.03), a = Math.asin(cl(c * 2.06, -1, 1)) / PI, x = u * K, p = x + a * 4, q = x - a * 4, ip = Math.floor(p), iq = Math.floor(q), up = md(ip + iq, 2) === 0, st = up ? fr(p) : fr(q), ot = up ? fr(q) : fr(p);
      const wi = tri(st * 5), b = Math.sin(ot * PI), f = vn(u * 200, v * 200, 200, 200, s), gap = ss(.0, .09, Math.min(st, 1 - st)), h = d <= 0 ? .02 : .08 + d * .72 + (.1 * b + .05 * wi) * gap * ss(0, .4, d);
      put(o, [.6, .61, .63], (.55 + .4 * wi * gap + .12 * b) * (.92 + .16 * f), h, .3 + .1 * f + .2 * (1 - gap), 1, 1);
      over(o, DIRT, (1 - gap) * .75 + ss(.45, .1, d) * .8, 0, .2, .8);
    };
  });
  add('rigcables', 'Bundled cables', { g: 3, mm: 60, dep: 11, tint: [.07, .072, .076] }, (P, s) => {
    /* centre, half width (mm), colour, height of the middle */
    const L = [[4, 4.6, 0, .62], [12.5, 5.4, 1, .8], [21, 3.6, 0, .55], [27.5, 4.4, 2, .7], [36, 5.8, 0, .86], [44, 3.4, 3, .55], [50.5, 4.6, 0, .72], [57, 3.2, 4, .5], [16.6, 2, 5, .98], [32, 1.8, 5, .95], [40.6, 2, 2, 1]], C = [[.07, .072, .076], [.09, .092, .1], [.5, .08, .05], [.62, .44, .06], [.13, .2, .34], [.3, .31, .32]];
    return (u, v, o) => {
      let best = -1, hb = .02, cb = 0;
      for (let i = 0; i < L.length; i++) {
        const l = L[i], y = wrapd(v * 60, l[0] + 0.45 * Math.sin(TAU * (u + i * .37)) * ss(.03, .16, Math.abs(u - .5)), 60) / l[1];
        if (Math.abs(y) < 1) {
          const h = l[3] - (l[1] / 11) * (1 - Math.sqrt(1 - y * y)) * 1.6;
          if (h > hb) {
            hb = h;
            best = i;
            cb = y;
          }
        }
      }
      const f = fbm(u, v, 40, 2, s);
      if (best < 0)
        put(o, DIRT, .5, .02, .95, 0, 0);
      else {
        const c = L[best][2];
        put(o, C[c], (.85 + .25 * f) * (.6 + .4 * Math.sqrt(1 - cb * cb)), hb, .42 + .12 * f, 0, c < 2 ? 1 : 0);
      }
      /* a strap round the lot */
      const b = Math.abs(u - .5) * 60;
      if (b < 3.2) {
        const e = ss(3.2, 2.7, b), nb = tri(v * 60);
        o.h = mix(o.h, Math.max(.66, hb * .5 + .5) + .05 * nb * (b < 2 ? 1 : 0), e);
        over(o, [.045, .045, .048], e, 0, 0, .5);
      }
    };
  });
  add('rigbellows', 'Bellows joint', { g: 3, mm: 80, dep: 9, tint: [.1, .1, .105], p: [['folds', 'Folds per tile', 4, 16, 1, 8]] }, (P, s) => {
    const n = P.folds | 0;
    return (u, v, o) => {
      const w = (fbm(u, v, 6, 2, s) - .5) * .07, c = Math.abs(fr(v * n + w) - .5) * 2, pk = Math.pow(1 - c, .62), crease = Math.pow(1 - Math.abs(fbm(u, v, 14, 3, s + 1) * 2 - 1), 9) * .6 * ss(.1, .5, c), f = fbm(u, v, 70, 2, s + 2), n1 = fbm(u, v, 5, 3, s + 3), rim = ss(.16, .1, c);
      put(o, [.1, .1, .105], .75 + .35 * pk + .2 * (n1 - .5) + .1 * f, .05 + .82 * pk + .06 * rim - .05 * crease + .02 * f, .6 + .12 * f - .12 * rim, 0, 1);
      over(o, [.3, .28, .25], ss(.6, 1, c) * .35 * (.4 + n1), 0, 0, .95);
      over(o, [.26, .26, .27], rim * ss(.3, .8, n1) * .2, .4, 0, .5);
    };
  });
  /* cut a square into panels, always at the same places on its outer edge */
  const split = (R, min, out, x, y, w, h, d) => {
    if (d <= 0 || (w < min * 2 && h < min * 2) || (d < 3 && R() < .22)) {
      out.push([x, y, w, h, R(), R()]);
      return;
    }
    if (w > h ? w >= min * 2 || h < min * 2 : h < min * 2) {
      const c = Math.round(w * (.32 + .36 * R()));
      split(R, min, out, x, y, c, h, d - 1);
      split(R, min, out, x + c, y, w - c, h, d - 1);
    }
    else {
      const c = Math.round(h * (.32 + .36 * R()));
      split(R, min, out, x, y, w, c, d - 1);
      split(R, min, out, x, y + c, w, h - c, d - 1);
    }
  };
  /* things on a square, looked up by where they are */
  const bins = (L, S, n) => {
    const B = Array.from({ length: n * n }, () => []);
    L.forEach((b, i) => {
      const x0 = Math.floor((b.x - b.w - b.pad) / S * n), x1 = Math.floor((b.x + b.w + b.pad) / S * n), y0 = Math.floor((b.y - b.h - b.pad) / S * n), y1 = Math.floor((b.y + b.h + b.pad) / S * n);
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const q = B[md(y, n) * n + md(x, n)];
          if (!q.includes(b))
            q.push(b);
        }
    });
    return (u, v) => B[md(Math.floor(v * n), n) * n + md(Math.floor(u * n), n)];
  };
  add('righatch', 'Panel lines with hatches', { g: 3, mm: 1200, dep: 12, tint: [.55, .57, .58] }, (P, s) => {
    const S = 1200, R = rng(s + 40), A = [];
    split(R, 210, A, 0, 0, S, S, 4);
    const D = A.map(a => ({ x: a[0] + a[2] / 2, y: a[1] + a[3] / 2, w: a[2] / 2, h: a[3] / 2, r: a[4], q: a[5], pad: 10 })), H = [];
    for (const d of D)
      if (Math.min(d.w, d.h) > 95 && (d.q > .3 || H.length < 3)) {
        const w = Math.min(d.w - 45, 60 + 110 * d.r), h = Math.min(d.h - 45, 60 + 70 * d.q);
        H.push({ x: d.x + (d.w - w - 45) * (d.r - .5), y: d.y + (d.h - h - 45) * (d.q - .5), w, h, k: d.r, pad: 20 });
      }
    const at = bins(D, S, 24), ah = bins(H, S, 24);
    return (u, v, o) => {
      const x = u * S, y = v * S;
      plate(u, v, s);
      let e = 99, pk = .5, h = .6, cav = 0, wear = 0;
      for (const d of at(u, v)) {
        const q = box(wrapd(x, d.x, S), wrapd(y, d.y, S), d.w, d.h, 3);
        if (q < 0) {
          e = -q;
          pk = d.r;
        }
      }
      const line = ss(4.2, 2.6, e), str = vn(u * 90, v * 5, 90, 5, s + 9);
      h = .6 + .03 * (pk - .5) - .5 * line + .008 * Q.n;
      cav = ss(14, 2, e) * .5;
      wear = ss(6, 4, e) * (1 - line) * ss(.5, .75, wn(u, v, s + 6));
      put(o, [.55, .57, .58], Q.k * (.93 + .12 * pk) * (.94 + .1 * str), h, .45 + .14 * Q.n, .12, 1);
      for (const d of ah(u, v)) {
        const dx = wrapd(x, d.x, S), dy = wrapd(y, d.y, S), q = box(dx, dy, d.w, d.h, 22);
        if (q < 14) {
          const g = ss(3.4, 1.8, Math.abs(q));
          if (q < 0) {
            o.h = .66 + .06 * ss(0, -8, q);
            /* a shallow dish, two latches and a screw in each corner */
            const inn = box(dx, dy, d.w - 24, d.h - 24, 12);
            o.h -= .1 * ss(3, -3, inn);
            for (const sx of [-1, 1]) {
              const lx = dx - sx * d.w * .45, la = box(lx, dy - (d.h - 12), 13, 6, 3);
              if (la < 0) {
                o.h = .95 - .25 * ss(-1.5, 0, la);
                over(o, STEEL, .9, 0, 1, .35);
              }
              for (const sy of [-1, 1]) {
                const c = Math.hypot(dx - sx * (d.w - 13), dy - sy * (d.h - 13));
                if (c < 5) {
                  o.h += c < 3.6 ? .06 : -.08;
                  over(o, STEEL, c < 3.6 ? .9 : 0, 0, 1, .35);
                }
              }
            }
          }
          else
            o.h += .05 * ss(14, 9, q);
          o.h -= .4 * g;
          cav = Math.max(cav, g, ss(12, 2, Math.abs(q)) * .35);
          wear = Math.max(wear, ss(6, 4, Math.abs(q)) * (1 - g) * ss(.45, .7, wn(u, v, s + 7)));
        }
      }
      over(o, BARE, wear * .75, 0, 1, .34);
      over(o, DIRT, cl(Math.max(cav, line), 0, 1) * .8, .2, .05, .85);
    };
  });
  /* ================= C. ship hull ================= */
  /* dense machinery: blocks of many kinds, piled by height. Those that cross the tile's edge are the same in every variation, so any of the four fits beside any other */
  const HULL = [[.42, .44, .46], [.35, .37, .39], [.5, .51, .5], [.27, .29, .32], [.4, .37, .33]];
  add('rigmachine', 'Dense hull machinery', { g: 3, mm: 4000, dep: 260, tint: [.42, .44, .46], p: [['dense', 'Parts', 60, 260, 5, 170]], sel: [['part', 'Variation', [['a', 'A'], ['b', 'B'], ['c', 'C'], ['d', 'D']]]] }, (P, s) => {
    const S = 100, L = [], kind = ['plain', 'ribs', 'grid', 'tank', 'slots', 'round', 'step', 'tankv', 'dome', 'plain'];
    const make = (R, x, y, lim, lv) => {
      const big = lv === 0, w = big ? 7 + 9 * R() : lv === 1 ? 3 + 5 * R() : 1 + 2.4 * R(), h = big ? 6 + 9 * R() : lv === 1 ? 2.4 + 5 * R() : 1 + 2 * R(), t = kind[Math.floor(R() * kind.length)], b = { x: Math.round(x), y: Math.round(y), w: Math.round(w * 2) / 2, h: Math.round(h * 2) / 2, z: big ? .22 + .18 * R() : lv === 1 ? .42 + .22 * R() : .62 + .33 * R(), t, c: Math.floor(R() * 8), r: R(), pad: 1 };
      if (t === 'round' || t === 'dome')
        b.w = b.h = Math.min(b.w, b.h);
      if (lim && (b.x - b.w < 3 || b.x + b.w > S - 3 || b.y - b.h < 3 || b.y + b.h > S - 3))
        return;
      L.push(b);
    };
    const R0 = rng(9100 + s), R1 = rng(9200 + s * 7 + 'abcd'.indexOf(P.part) * 101), N = P.dense;
    /* on the edge: centres right on it, and clear of the corner of the neighbouring edge */
    for (const lv of [0, 1, 1, 2]) {
      const m = [4, 7, 7, 14][lv === 0 ? 0 : lv + 1];
      for (let i = 0; i < m; i++) {
        make(R0, (i + .2 + .6 * R0()) * S / m, (R0() - .5) * 4, false, lv);
        make(R0, (R0() - .5) * 4, (i + .2 + .6 * R0()) * S / m, false, lv);
      }
    }
    for (let i = 0; i < N; i++)
      make(R1, 4 + 92 * R1(), 4 + 92 * R1(), true, i < N * .14 ? 0 : i < N * .5 ? 1 : 2);
    const at = bins(L, S, 40);
    return (u, v, o) => {
      const x = u * S, y = v * S;
      plate(u, v, s);
      let h = .08 + .02 * tri(u * 25) * (tri(v * 25) > .1 ? 1 : 0), B = null, D = 0, BX = 0, BY = 0;
      for (const b of at(u, v)) {
        const dx = wrapd(x, b.x, S), dy = wrapd(y, b.y, S), round = b.t === 'round' || b.t === 'dome', d = round ? Math.hypot(dx, dy) - b.w : box(dx, dy, b.w, b.h, .35);
        if (d > 0)
          continue;
        let z = b.z - .07 * ss(-.45, 0, d);
        if (b.t === 'ribs')
          z -= .05 * ss(.45, .7, tri(b.w > b.h ? dx * .9 : dy * .9)) * ss(-.5, -.8, d);
        else if (b.t === 'grid')
          z -= .06 * ss(.75, .9, Math.max(1 - tri(dx * .55), 1 - tri(dy * .55))) * ss(-.4, -.7, d);
        else if (b.t === 'tank')
          z = b.z - .22 + .24 * dome(dy / b.h * .5) + (Math.abs(Math.abs(dx) - b.w * .6) < .35 ? .035 : 0);
        else if (b.t === 'tankv')
          z = b.z - .22 + .24 * dome(dx / b.w * .5) + (Math.abs(Math.abs(dy) - b.h * .6) < .35 ? .035 : 0);
        else if (b.t === 'slots')
          z -= .11 * ss(.4, .7, tri(dy * .8)) * (Math.abs(dx) < b.w - .9 ? 1 : 0) * ss(-.5, -.8, d);
        else if (b.t === 'round')
          z += (Math.abs(d + b.w * .4) < b.w * .1 ? -.07 : 0) + (d < -b.w * .75 ? .05 : 0);
        else if (b.t === 'dome')
          z = b.z - .15 + .2 * Math.sqrt(Math.max(0, 1 - (dx * dx + dy * dy) / (b.w * b.w)));
        else if (b.t === 'step')
          z += box(dx, dy, b.w * .6, b.h * .6, .2) < 0 ? .06 : 0;
        else if (Math.abs(b.w > b.h ? dx : dy) < .13)
          z -= .05;
        if (z > h) {
          h = z;
          B = b;
          D = d;
          BX = dx;
          BY = dy;
        }
      }
      const c = B ? HULL[B.c < 4 ? 0 : B.c - 3] || HULL[0] : HULL[3], same = c === HULL[0], n = vn(u * 120, v * 120, 120, 120, s + 3), str = vn(u * 150, v * 8, 150, 8, s + 4);
      put(o, c, Q.k * (B ? .9 + .2 * B.r : .7) * (.9 + .16 * str), h, .44 + .16 * Q.n, .35, same ? 1 : .35);
      if (B) {
        over(o, BARE, ss(-.4, -.1, D) * ss(.5, .72, n) * .7, 0, 1, .33);
        over(o, DIRT, ss(.5, .2, h) * .35, .3);
      }
      else
        over(o, DIRT, .55, .2, .1, .85);
    };
  });
  add('rigwindows', 'Lit window rows', { g: 3, mm: 24000, dep: 220, tint: [.4, .42, .45], p: [['decks', 'Decks per tile', 4, 40, 2, 8], ['lit', 'Lit', 0, 1, .01, .62]] }, (P, s) => {
    const n = P.decks | 0, m = n * 3;
    return (u, v, o) => {
      const Y = v * n, j = md(Math.floor(Y), n), y = fr(Y), X = u * m, i = md(Math.floor(X), m), x = fr(X);
      plate(u, v, s);
      const deck = ss(.035, .015, Math.min(y, 1 - y)), pan = ss(.05, .02, Math.min(fr(X / 6 + (j % 2) * .5), 1 - fr(X / 6 + (j % 2) * .5)) * 6), belt = hash(j, 5, s) < .3 && j % 2 === 0;
      /* stretches of windows with blank hull between them */
      const blk = hash(Math.floor(i / 4), j, s + 2), has = blk > .24, wide = hash(Math.floor(i / 4), j, s + 6) > .8;
      let h = .7 + .06 * (hash(Math.floor((i + (j % 2) * 3) / 6), j, s + 1) - .5) - .3 * deck - .2 * pan + (belt ? .1 * ss(.8, .86, y) : 0);
      put(o, [.4, .42, .45], Q.k * (.92 + .14 * hash(Math.floor((i + (j % 2) * 3) / 6), j, s + 4)), h, .46 + .14 * Q.n, .25, 1);
      over(o, DIRT, Math.max(deck, pan) * .8, .2, 0, .9);
      const d = wide ? box(x * 1.05 - .52, y - .5, .47, .15, .05) : box((x - .5) * .95, y - .5, .27, .17, .06), rim = ss(.07, .04, d) * (d > 0 ? 1 : 0);
      if (has && d < .07) {
        const lit = hash(i, j, s + 3) < P.lit, w = hash(i, j, s + 8), g = ss(0, -.03, d);
        o.h += .1 * rim;
        over(o, [.3, .31, .33], rim * .7, .4);
        if (d < 0) {
          o.h = mix(o.h, .22, g);
          const c = w < .72 ? [1, .83, .56] : w < .9 ? [.8, .9, 1] : [1, .68, .38], in1 = .65 + .35 * vn(u * m * 3, v * n * 4, m * 3, n * 4, s + 7), k = lit ? .5 + .5 * in1 : 0;
          over(o, lit ? [c[0] * .9, c[1] * .9, c[2] * .9] : [.03, .035, .045], g, 0, 0, .12);
          o.e = g * k * (.55 + .45 * hash(i, j, s + 9));
        }
      }
    };
  });
  add('rigarmour', 'Layered armour plates', { g: 3, mm: 8000, dep: 160, tint: [.47, .49, .5], p: [['rows', 'Rows per tile', 2, 8, 2, 4]] }, (P, s) => {
    const n = P.rows | 0, m = 3;
    return (u, v, o) => {
      const S = 100, H = S / n, Wd = S / m;
      plate(u, v, s);
      let h = .1, k = .5, e = 9, id = 0;
      /* two layers: a brick bond of cut-cornered plates, and smaller ones lying over some of the joints */
      const Y = v * n, j = Math.floor(Y), y = (fr(Y) - .5) * H, X = u * m + (md(j, 2)) * .5, i = Math.floor(X), x = (fr(X) - .5) * Wd, ii = md(i, m), jj = md(j, n), a = hash(ii, jj, s), cut = 3 + 4 * hash(ii, jj, s + 1);
      const oct = (x, y, w, h, c) => Math.max(Math.abs(x) - w, Math.abs(y) - h, (Math.abs(x) + Math.abs(y) - w - h + c) * .7071);
      let d = oct(x, y, Wd / 2 - .45, H / 2 - .45, cut);
      if (d < 0) {
        h = .36 + .14 * a + .08 * ss(0, -1.3, d) + .05 * (y / H);
        e = -d;
        id = a;
        const g = oct(x, y, Wd / 2 - 4, H / 2 - 4, cut * .8);
        if (Math.abs(g) < .22)
          h -= .04;
      }
      const Y2 = v * n + .5, j2 = Math.floor(Y2), X2 = u * m + md(j2, 2) * .5 + .25, i2 = Math.floor(X2), b = hash(md(i2, m), md(j2, n), s + 20);
      let top = 0;
      if (b > .42) {
        const x2 = (fr(X2) - .5) * Wd, y2 = (fr(Y2) - .5) * H, d2 = oct(x2, y2, Wd * (.2 + .16 * b), H * .26, 2.4);
        if (d2 < 0) {
          h = .74 + .16 * ss(0, -1.1, d2);
          e = -d2;
          id = b * .7;
          top = 1;
          const cx = Math.abs(x2) - Wd * (.2 + .16 * b) + 2.4, cy = Math.abs(y2) - H * .26 + 2.6, r = Math.hypot(cx, cy);
          if (r < .8)
            h -= .09 * ss(.8, .6, r);
        }
        else if (d2 < 1.6)
          e = Math.min(e, d2 * 1.2);
      }
      const n1 = vn(u * 70, v * 70, 70, 70, s + 3), str = vn(u * 120, v * 5, 120, 5, s + 4);
      put(o, [.47, .49, .5], Q.k * (.86 + .22 * id) * (.92 + .12 * str), h, .44 + .16 * Q.n, .3, 1);
      over(o, BARE, ss(1.3, .5, e) * (d < 0 || top ? 1 : 0) * ss(.5, .74, n1) * .8, 0, 1, .34);
      over(o, DIRT, h < .2 ? .8 : ss(1.2, 0, e) * .3, .2, .1, .85);
    };
  });
  add('rigpipes', 'Pipe and conduit runs', { g: 3, mm: 2000, dep: 170, tint: [.45, .46, .46] }, (P, s) => {
    const S = 100, R = rng(s + 300), L = [], C = [[.45, .46, .46], [.52, .5, .44], [.3, .32, .35], [.5, .24, .1], [.42, .44, .3]];
    let y = 1.5;
    while (y < 94) {
      const r = [5.6, 2, 3.4, 1.3, 1.3, 4.4, 2.4, 1.6][Math.floor(R() * 8)], g = .5 + 1.4 * R();
      if (y + r * 2 > 98.5)
        break;
      const F = [];
      for (let i = 0; i < 2; i++)
        F.push(R());
      L.push({ y: y + r, r, c: Math.floor(R() * R() * 5), z: .3 + .06 * r + .12 * R(), F, k: R() });
      y += r * 2 + g;
    }
    const box1 = [[22, 30, 9, 6], [70, 74, 7, 8]];
    return (u, v, o) => {
      const x = u * S, yy = v * S;
      plate(u, v, s);
      const seam = ss(.6, .3, Math.min(Math.abs(wrapd(x, 0, 50)), 99));
      put(o, [.3, .31, .33], Q.k * .8, .08 - .04 * seam, .6, .2, .5);
      over(o, DIRT, .45, .2);
      for (const p of L) {
        const d = wrapd(yy, p.y, S) / p.r;
        for (const f of p.F) {
          const a = Math.abs(wrapd(x, f * 100, S)), R1 = 1.22;
          if (a < p.r * .32 + .5 && Math.abs(d) < R1) {
            const h = p.z + .06 - .2 * p.r / 5.6 * (1 - Math.sqrt(1 - (d / R1) ** 2)) * 1.6;
            if (h > o.h) {
              put(o, STEEL, .8 + .2 * Q.f, h, .38, .9, 0);
              over(o, DIRT, ss(.6, 1, Math.abs(d) / R1) * .5, 0);
            }
          }
        }
        if (Math.abs(d) < 1) {
          const h = p.z - .2 * p.r / 5.6 * (1 - Math.sqrt(1 - d * d)) * 1.6, w = vn(u * 60, v * 60, 60, 60, s + p.y | 0);
          if (h > o.h) {
            put(o, C[p.c], Q.k * (.75 + .3 * Math.sqrt(1 - d * d)) * (.94 + .1 * p.k), h, .42 + .1 * Q.n, .35, p.c === 0 ? 1 : .2);
            over(o, BARE, ss(.72, .85, w) * .6, 0, 1, .35);
            over(o, DIRT, ss(.7, 1, Math.abs(d)) * .5, 0);
          }
        }
        else if (Math.abs(d) < 1.5 && o.h < .1)
          over(o, [.02, .02, .02], .5 * (1.5 - Math.abs(d)) * 2, 0);
      }
      /* two clamps across everything, two junction boxes */
      for (const cx of [12, 62]) {
        const a = Math.abs(wrapd(x, cx, S));
        if (a < 1.5 && o.h < .74) {
          put(o, [.26, .27, .29], Q.k, .74 - .05 * ss(1.1, 1.5, a), .45, .6, 0);
          const b = Math.abs(fr(v * 8) - .5) * 12.5, r = Math.hypot(a, b);
          if (r < .9) {
            o.h += .05;
            over(o, STEEL, .9, 0, 1, .35);
          }
        }
      }
      for (const [bx, by, w, h] of box1) {
        const dx = wrapd(x, bx + 20, S), dy = wrapd(yy, by, S), d = box(dx, dy, w, h, 1);
        if (d < 0) {
          put(o, [.45, .46, .46], Q.k, .92 - .08 * ss(-.7, 0, d) - (Math.abs(d + 1.6) < .22 ? .06 : 0), .46, .3, 1);
          const r = Math.hypot(Math.abs(dx) - w + 2.8, Math.abs(dy) - h + 2.8);
          if (r < .7)
            over(o, STEEL, .9, 0, 1, .35);
          if (box(dx, dy, w * .45, .8, .3) < 0) {
            o.h -= .03;
            over(o, [.05, .05, .05], .8, 0);
          }
        }
      }
    };
  });
  add('righangar', 'Hangar and docking-bay trim', { g: 3, mm: 6000, dep: 240, tint: [.5, .52, .54], sel: [['strip', 'Warning stripes', [['on', 'On'], ['off', 'Off']]]] }, (P, s) => (u, v, o) => {
    /* two bands a tile, each three metres: light strip, stripes, buttresses, guide rail */
    const y = fr(v * 2) * 100, x = u * 200, n1 = vn(u * 80, v * 80, 80, 80, s + 3);
    plate(u, v, s);
    put(o, [.5, .52, .54], Q.k, .55, .45 + .14 * Q.n, .25, 1);
    const line = a => ss(1, .5, Math.abs(y - a));
    if (y < 14) {
      /* a lamp in a trough, in sections */
      const a = Math.abs(fr(u * 4) - .5) * 50, d = Math.max(Math.abs(y - 7) - 2.6, a - 21.5), tr = ss(1.6, .6, Math.max(Math.abs(y - 7) - 3.8, a - 22.8));
      o.h = .8 - .4 * tr;
      if (d < 0) {
        o.h = .5;
        over(o, [.86, .95, 1], ss(0, -.5, d), 0, 0, .2);
        o.e = ss(0, -.6, d) * (.86 + .14 * tri(u * 120));
      }
      else
        over(o, DIRT, tr * .5, .2);
    }
    else if (y < 28) {
      o.h = .68;
      if (P.strip !== 'off') {
        const st = ss(.47, .53, tri(u * 14 + y * .0714)), w = ss(.62, .72, n1 * .6 + Q.n * .5);
        over(o, st > .5 ? [.86, .6, .06] : [.035, .035, .038], 1 - w, 0, 0, .55);
      }
    }
    else if (y < 82) {
      /* buttresses with a bevel, ribbed panels sunk between them */
      const c = Math.abs(fr(u * 6) - .5) * 33.3, b = ss(5.6, 4.4, c), taper = ss(28, 34, y) * ss(82, 76, y);
      if (b > 0)
        o.h = mix(.3, .7 + .25 * taper, b);
      if (b < 1 && c > 5.6) {
        const rb = tri(y / 4.5);
        o.h = .26 + .1 * ss(.35, .6, rb);
        o.r *= .72;
        o.g *= .72;
        o.b *= .72;
        over(o, DIRT, .3 + .4 * ss(.4, .1, rb), .4);
      }
      const r = Math.hypot(c, Math.abs(y - 55) - 14);
      if (r < 1.7) {
        o.h += r < 1.3 ? .05 : -.05;
        over(o, STEEL, r < 1.3 ? .9 : 0, 0, 1, .35);
      }
      over(o, BARE, ss(1.2, .3, Math.abs(c - 4.3)) * ss(.5, .72, n1) * .8, 0, 1, .33);
    }
    else {
      const g = Math.abs(y - 91), ch = ss(3, 2.2, g);
      o.h = .74 - .56 * ch + (g < .9 ? .2 : 0);
      over(o, DIRT, ch * .75, .1);
      over(o, STEEL, g < .9 ? .9 : ss(1, .3, Math.abs(g - 3.4)) * ss(.45, .7, n1), 0, 1, .3);
    }
    const sm = Math.max(line(14), line(28), line(82), ss(1, .5, Math.min(y, 100 - y)));
    o.h -= .3 * sm * (o.e > 0 ? 0 : 1);
    over(o, DIRT, sm * .8, .1, 0, .9);
  });
  /* ================= D. organic ================= */
  add('rigcarapace', 'Overlapping carapace plates', { g: 14, mm: 120, dep: 6, tint: [.2, .15, .1], p: [['rows', 'Rows per tile', 4, 10, 2, 6]] }, (P, s) => {
    const n = P.rows | 0, m = 3;
    return (u, v, o) => {
      const Y = v * n;
      let X = 0, t = 0, hit = 0, id = 0, edge = 0, jj = Math.floor(Y) - 2;
      /* the plate on top is the one from furthest up that still reaches down here */
      for (let j = jj; j <= jj + 3 && !hit; j++) {
        const cx = u * m + md(j, 2) * .5, i = Math.floor(cx), x = (cx - i - .5) * 2, wv = (vn(u * 24, v * 24, 24, 24, s + 5) - .5) * .06, low = 1.03 + .7 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(x), 2.4))) + wv, y = Y - j;
        if (y < low && y >= 0) {
          hit = 1;
          X = x;
          t = y / low;
          edge = low - y;
          id = hash(md(i, m), md(j, n), s);
        }
      }
      const grow = tri(t * 9 + Math.abs(X) * 1.4), n1 = fbm(u, v, 10, 4, s + 1), keel = Math.exp(-X * X * 14), pore = vn(u * 130, v * 130, 130, 130, s + 2), lip = ss(0, .07, edge);
      const h = .1 + .62 * t * lip + .16 * keel * t + .03 * grow * t + .1 * dome(X * .48) + .025 * n1;
      put(o, [.2, .15, .1], (.55 + .75 * t) * (.85 + .3 * n1) * (.9 + .14 * grow) * (.85 + .3 * id), h * (.4 + .6 * lip), .3 + .2 * (1 - t) + .12 * n1, 0, 1);
      over(o, [.5, .36, .2], ss(.2, .04, edge) * lip * .65, .2, 0, .4);
      over(o, [.06, .16, .14], ss(.45, .8, t) * .3 * (1 - keel) * n1, .5);
      over(o, DIRT, ss(.4, .05, t) * .75, 0, 0, .8);
      if (pore > .86)
        o.h -= .02;
    };
  });
  add('rigsinew', 'Ribbed sinew and tendon', { g: 14, mm: 80, dep: 4, tint: [.62, .3, .25], p: [['cords', 'Cords per tile', 3, 10, 1, 5]] }, (P, s) => {
    const n = P.cords | 0;
    return (u, v, o) => {
      const w = (fbm(u, v, 3, 2, s) - .5) * .9, r = v * n + w, i = md(Math.floor(r), n), c = fr(r) - .5, d = dome(c * .96), a = Math.asin(cl(c * 1.92, -1, 1)) / PI, fib = vn(u * 9, r * 26, 9, 26 * n, s + 2), f2 = vn(u * 26, r * 60, 26, 60 * n, s + 3), K = 12 + (i % 3) * 3, rb = Math.pow(tri(u * K + Math.abs(a) * .9 + hash(i, 1, s)), .6), n1 = fbm(u, v, 7, 3, s + 4);
      const h = .1 + d * (.55 + .16 * rb) + .1 * fib * d + .03 * f2;
      put(o, [.62, .3, .25], (.62 + .35 * fib + .15 * f2) * (.75 + .3 * rb), h, .3 + .16 * (1 - fib), 0, 1);
      over(o, [.84, .73, .6], cl((fib - .45) * 1.6 + (n1 - .5) * .8, 0, 1) * d * .75, .15, 0, .28);
      over(o, [.16, .02, .02], ss(.55, .1, d) * .85, .1, 0, .2);
    };
  });
  add('rigflesh', 'Veined wet flesh, glowing veins', { g: 14, mm: 100, dep: 5, tint: [.42, .12, .13], p: [['veins', 'Veins', 3, 9, 1, 5]] }, (P, s) => {
    const n = P.veins | 0;
    return (u, v, o) => {
      const wx = (fbm(u, v, 5, 3, s) - .5) * .28, wy = (fbm(u, v, 5, 3, s + 9) - .5) * .28;
      vo((u + wx) * n, (v + wy) * n, n, n, s + 1, .9);
      const a = W.e, th = .1 + .08 * vn(u * 7, v * 7, 7, 7, s + 2), v1 = ss(th, th * .15, a);
      vo((u + wx * .7) * n * 3, (v + wy * .7) * n * 3, n * 3, n * 3, s + 3, .9);
      const v2 = ss(.09, .01, W.e) * ss(.42, .62, fbm(u, v, 6, 2, s + 4));
      vo(u * 34, v * 34, 34, 34, s + 6, .9);
      const lump = dome(cl(W.d1, 0, 1) * .55), n1 = fbm(u, v, 6, 4, s + 5), f = vn(u * 160, v * 160, 160, 160, s + 7), vv = Math.max(v1, v2 * .7);
      put(o, [.42, .12, .13], .6 + .4 * lump * n1 + .35 * n1, .2 + .24 * n1 + .1 * lump * (1 - vv) + .34 * Math.sqrt(vv) + .012 * f, .14 + .14 * n1 + .08 * (1 - lump), 0, 1);
      over(o, [.2, .03, .06], ss(.3, 0, a) * .4 * (1 - v1), .4);
      over(o, [.95, .42, .12], vv * .8, 0, 0, .16);
      o.e = Math.pow(vv, 1.6) * (.6 + .4 * vn(u * 12, v * 12, 12, 12, s + 8));
    };
  });
  add('rigbone', 'Bone, pores and cracks', { g: 14, mm: 80, dep: 2, tint: [.8, .74, .61], p: [['age', 'Age', 0, 1, .01, .5]] }, (P, s) => (u, v, o) => {
    const n1 = fbm(u, v, 5, 4, s), n2 = fbm(u, v, 24, 3, s + 1), fib = vn(u * 90, v * 7, 90, 7, s + 2), wx = (fbm(u, v, 8, 3, s + 3) - .5) * .12;
    vo(u * 60, v * 30, 60, 30, s + 4, .95);
    const clus = ss(.4, .62, fbm(u, v, 4, 2, s + 5)), big = hash(W.id, 1, s), pore = big > .35 ? ss(.3 * big + .06, .04, W.d1) * clus : 0;
    vo((u + wx) * 9, (v + wx * .5) * 2, 9, 2, s + 6, .9);
    const cr = ss(.045, .008, W.e) * ss(.42 - .2 * P.age, .62 - .2 * P.age, fbm(u, v, 5, 2, s + 7)), near = ss(.22, 0, W.e) * cr;
    put(o, [.8, .74, .61], .8 + .16 * n1 + .1 * fib, .7 + .16 * n1 + .05 * n2 + .03 * fib - .5 * pore - .55 * cr, .5 + .2 * n2, 0, 1);
    over(o, [.45, .33, .2], ss(.5, .85, n1 + .1 * n2) * P.age * .55, .3, 0, .7);
    over(o, [.16, .1, .06], Math.max(pore * .85, cr * .95), 0, 0, .9);
  });
  add('rigspines', 'Rows of small spines', { g: 14, mm: 40, dep: 5, tint: [.24, .18, .16], p: [['rows', 'Rows per tile', 4, 14, 2, 8]] }, (P, s) => {
    const n = P.rows | 0;
    return (u, v, o) => {
      const n1 = fbm(u, v, 12, 3, s);
      vo(u * 70, v * 70, 70, 70, s + 1, .8);
      const skin = ss(.02, .3, W.e);
      let h = .1 + .06 * skin + .06 * n1, t = 0, side = 0, base = 9;
      /* each spine leans down the tile: a tapering ridge from its root to its tip */
      const Y = v * n;
      for (let j = Math.floor(Y) - 1; j <= Math.floor(Y); j++) {
        const cx = u * n + md(j, 2) * .5, i = Math.floor(cx), id = hash(md(i, n), md(j, n), s + 2), x = cx - i - .5 - (id - .5) * .2, y = (Y - j - .22) / (1.05 + .2 * id);
        base = Math.min(base, Math.hypot(x, (y - .08) * 1.1));
        if (y > -.12 && y < 1) {
          const w = .27 * Math.pow(1 - Math.max(0, y), .8), q = Math.abs(x) / w;
          if (q < 1) {
            const z = (.26 + .66 * Math.pow(Math.max(0, y), .75)) * ss(-.12, .06, y) - .2 * w / .27 * q * q;
            if (z > h) {
              h = z;
              t = Math.max(.01, y);
              side = q;
            }
          }
        }
      }
      if (t > 0) {
        put(o, [.24, .18, .16], .8 + .4 * t + .15 * n1, h, .32 + .12 * n1, 0, 1);
        over(o, [.86, .78, .62], ss(.3, .95, t) * .9, .1, 0, .26);
        over(o, DIRT, ss(.7, 1, side) * .4, .2);
      }
      else {
        put(o, [.24, .18, .16], .62 + .3 * skin + .2 * n1, h + .1 * ss(.42, .25, base), .5, 0, 1);
        over(o, [.32, .09, .08], ss(.5, .25, base) * .5, .2);
        over(o, DIRT, (1 - skin) * .5, .3);
      }
    };
  });
  add('rigsuckers', 'Rows of suckers', { g: 14, mm: 120, dep: 7, tint: [.46, .2, .24], p: [['rows', 'Rows per tile', 2, 8, 2, 4]] }, (P, s) => {
    const n = P.rows | 0;
    return (u, v, o) => {
      const n1 = fbm(u, v, 9, 4, s), f = vn(u * 90, v * 90, 90, 90, s + 1), Y = v * n, j = Math.floor(Y), cx = u * n + md(j, 2) * .5, i = Math.floor(cx), id = hash(md(i, n), md(j, n), s + 2), R = .34 + .09 * id, x = cx - i - .5, y = Y - j - .5, r = Math.hypot(x, y * (1 + .06 * (id - .5))) / R, an = Math.atan2(y, x) / TAU;
      let wr = Math.pow(1 - Math.abs(vn(u * 20, v * 44, 20, 44, s + 3) * 2 - 1), 4);
      put(o, [.46, .2, .24], .65 + .4 * n1, .22 + .1 * n1 - .05 * wr + .1 * ss(1.35, 1, r), .26 + .2 * n1, 0, 1);
      over(o, [.7, .42, .36], ss(.55, .75, f) * .3, .3);
      if (r < 1.12) {
        const rim = Math.exp(-Math.pow((r - .82) / .16, 2)), rad = tri(an * 22), cup = ss(.74, .2, r);
        o.h = .34 + .56 * rim + .05 * rad * rim * ss(.95, .7, r) - .28 * cup + .02 * n1;
        over(o, [.86, .66, .56], ss(1.12, .95, r) * (.65 + .3 * rad), .1, 0, .24);
        over(o, [.3, .08, .1], cup * .85, .2, 0, .2);
      }
      else
        over(o, [.14, .04, .05], ss(1.3, 1.12, r) * .5, .1);
    };
  });
  /* ================= E. blades and finishes ================= */
  /* lines as short pieces, each with a width; distance by looking only near by */
  const curves = (L, n) => {
    const B = Array.from({ length: n * n }, () => []), far = .06;
    for (const g of L) {
      const x0 = Math.floor((Math.min(g[0], g[2]) - far) * n), x1 = Math.floor((Math.max(g[0], g[2]) + far) * n), y0 = Math.floor((Math.min(g[1], g[3]) - far) * n), y1 = Math.floor((Math.max(g[1], g[3]) + far) * n);
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const ox = Math.floor(x / n), oy = Math.floor(y / n);
          B[md(y, n) * n + md(x, n)].push([g[0] - ox, g[1] - oy, g[2] - ox, g[3] - oy, g[4], g[5]]);
        }
    }
    /* least of (distance - half width) */
    return (u, v) => {
      let m = far;
      for (const g of B[Math.min(n - 1, v * n | 0) * n + Math.min(n - 1, u * n | 0)]) {
        const ax = g[2] - g[0], ay = g[3] - g[1], t = cl(((u - g[0]) * ax + (v - g[1]) * ay) / (ax * ax + ay * ay + 1e-12), 0, 1), d = Math.hypot(u - g[0] - ax * t, v - g[1] - ay * t) - mix(g[4], g[5], t);
        if (d < m)
          m = d;
      }
      return m;
    };
  };
  add('rigscroll', 'Engraved scrollwork', { g: 3, mm: 80, dep: .5, tint: [.7, .69, .66], sel: [['metal', 'Metal', [['steel', 'Steel'], ['brass', 'Brass']]]] }, (P, s) => {
    const L = [], line = (pts, w) => {
      for (let i = 1; i < pts.length; i++)
        L.push([pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], w(( i - 1) / (pts.length - 1)), w(i / (pts.length - 1))]);
    };
    /* a scroll winds in from (x, y) and throws off leaves on its outer side */
    const scroll = (cx, cy, R, a0, dir, turns) => {
      const at = t => {
        const r = R * Math.pow(1 - t, 1.15) + R * .05, a = a0 + dir * t * turns * TAU;
        return [cx + r * Math.cos(a), cy + r * Math.sin(a), a, r];
      }, pts = [];
      for (let i = 0; i <= 90; i++)
        pts.push(at(i / 90));
      line(pts, t => .0078 * (1 - .6 * t));
      const e = pts[90];
      line([[e[0], e[1]], [e[0] + .002, e[1]]], () => .011);
      for (let k = 0; k < 12; k++) {
        const t = .02 + k * .058, p = at(t), l = p[3] * (.62 - .015 * k), q = [], sw = p[2] + dir * PI * .5;
        for (let i = 0; i <= 14; i++) {
          const f = i / 14, a = p[2] - dir * (.35 + 1.25 * f), rr = l * Math.sin(f * PI * .62);
          q.push([p[0] + rr * Math.cos(a) * .9, p[1] + rr * Math.sin(a) * .9]);
        }
        line(q, f => .0125 * Math.sin(Math.min(1, f * .95 + .05) * PI) * (l / .11) + .0008);
      }
      return at(0);
    };
    /* four scrolls in turn round the middle, joined by stems that run on into the next tile */
    const ends = [];
    for (const [x, y, d] of [[.25, .25, 1], [.75, .25, -1], [.25, .75, -1], [.75, .75, 1]])
      ends.push([scroll(x, y, .19, d > 0 ? PI : 0, d, 2.1), d]);
    for (const [e, d] of ends) {
      const q = [], x1 = e[0] - d * .066, y1 = e[1] - .25 * 1;
      for (let i = 0; i <= 24; i++) {
        const f = i / 24;
        q.push([e[0] + (x1 - e[0]) * Math.sin(f * PI), e[1] - .5 * f]);
      }
      line(q, f => .0055 + .004 * Math.sin(f * PI));
    }
    /* small three-petal flowers where four scrolls meet */
    for (const [x, y] of [[.5, .5], [0, 0], [.5, 0], [0, .5]])
      for (let k = 0; k < 6; k++) {
        const a = k * TAU / 6 + PI / 6, q = [];
        for (let i = 0; i <= 8; i++)
          q.push([x + Math.cos(a) * (.01 + .052 * i / 8), y + Math.sin(a) * (.01 + .052 * i / 8)]);
        line(q, f => .012 * Math.sin(f * PI) + .001);
      }
    const dist = curves(L, 48), c0 = P.metal === 'brass' ? [.76, .58, .28] : [.7, .69, .66];
    return (u, v, o) => {
      const d = dist(u, v), cut = ss(.0012, -.0022, d), n1 = fbm(u, v, 6, 3, s), br = vn(u * 8, v * 420, 8, 420, s + 1);
      vo(u * 150, v * 150, 150, 150, s + 2, .7);
      const far = ss(.012, .02, d), dot = ss(.36, .2, W.d1) * far;
      put(o, c0, .9 + .1 * br + .08 * (n1 - .5), .86 - .72 * cut - .16 * dot + .01 * br, .22 + .1 * br + .1 * n1, 1, 1);
      over(o, [.05, .045, .04], cut * .82 + dot * .55, 0, .4, .6);
    };
  });
  add('rigrunes', 'Sign band, glowing', { g: 3, mm: 90, dep: 1.2, tint: [.3, .31, .34], p: [['bands', 'Bands per tile', 1, 3, 1, 2]] }, (P, s) => {
    /* made-up signs: bows, hooks, forks and dots. Points on a square from 0 to 1; an arc is [x, y, r, from, to], a dot [x, y, r] */
    const G = [{ a: [[.5, .55, .34, -.12, .55], [.5, .55, .17, .3, 1.02]], l: [[.16, .12, .5, .12]], d: [[.8, .14, .05]] }, { l: [[.2, .1, .2, .62], [.2, .62, .55, .62], [.55, .62, .55, .34], [.8, .3, .8, .92], [.8, .92, .36, .92]], d: [[.5, .1, .05]] }, { a: [[.36, .72, .2, .1, .88]], l: [[.3, .1, .3, .36], [.56, .1, .56, .5], [.82, .1, .82, .66]], d: [[.36, .72, .05]] }, { l: [[.84, .1, .36, .4], [.36, .4, .84, .7], [.12, .14, .12, .66], [.4, .94, .88, .94]], d: [[.8, .4, .05], [.14, .92, .05]] },
      { a: [[.42, .5, .36, .16, .84]], d: [[.5, .28, .05], [.62, .5, .05], [.5, .72, .05]], l: [[.86, .16, .86, .44], [.86, .6, .86, .84]] }, { l: [[.5, .06, .86, .4], [.86, .4, .6, .66], [.4, .66, .14, .4], [.14, .4, .32, .22], [.5, .34, .5, .94]], d: [[.24, .88, .05], [.76, .88, .05]] }, { a: [[.7, .26, .17, -.4, .42]], l: [[.52, .4, .2, .4], [.2, .4, .2, .66], [.2, .66, .66, .66], [.66, .66, .66, .94]], d: [[.24, .16, .05], [.38, .9, .05]] }, { a: [[.5, .3, .22, .55, .95], [.5, .3, .4, .56, .94]], l: [[.24, .5, .24, .92], [.24, .92, .76, .7], [.76, .7, .76, .5]], d: [[.5, .56, .05]] }];
    const n = P.bands | 0, m = n * 4, L = [], w = .0034 * 4 / m * 2, R = rng(s + 70), ord = [];
    for (let i = 0; i < n * m; i++)
      ord.push((i * 3 + Math.floor(i / 8)) % 8);
    for (let j = 0; j < n; j++)
      for (let i = 0; i < m; i++) {
        const g = G[ord[j * m + i]], sx = .7 / m, X = x => (i + .5) / m + (x - .5) * sx, Y = y => (j + .5) / n + (y - .5) * sx * 1.25;
        for (const [x, y, r, a, b] of g.a || []) {
          let q = null;
          for (let k = 0; k <= 22; k++) {
            const t = (a + (b - a) * k / 22) * TAU, p = [X(x + r * Math.cos(t)), Y(y + r * Math.sin(t))];
            if (q)
              L.push([...q, ...p, w, w]);
            q = p;
          }
        }
        for (const [x, y, x1, y1] of g.l || [])
          L.push([X(x), Y(y), X(x1), Y(y1), w, w * .55]);
        for (const [x, y, r] of g.d || [])
          L.push([X(x), Y(y), X(x) + 1e-4, Y(y), r * sx, r * sx]);
      }
    const dist = curves(L, 40);
    return (u, v, o) => {
      const d = dist(u, v), y = Math.abs(fr(v * n) - .5), n1 = fbm(u, v, 7, 4, s), br = vn(u * 6, v * 380, 6, 380, s + 1), f = vn(u * 200, v * 200, 200, 200, s + 2);
      const inn = ss(.34, .325, y), rail = ss(.012, .007, Math.abs(y - .36)) + ss(.009, .005, Math.abs(y - .415)), cut = ss(.0012, -.0016, d), halo = Math.exp(-Math.max(0, d) * 95);
      put(o, [.3, .31, .34], (.78 + .3 * n1 + .12 * br) * (1 - .18 * inn), .8 - .1 * inn - .3 * cl(rail, 0, 1) - .55 * cut + .015 * f, .34 + .16 * n1 + .08 * inn, .95, 1);
      over(o, DIRT, cl(rail, 0, 1) * .7, 0, .3, .7);
      over(o, [.55, .95, 1], cut, 0, 0, .3);
      o.e = cl(cut + halo * .13 * inn, 0, 1);
    };
  });
  add('rigblade', 'Blade, fuller and ground edge', { g: 3, mm: 50, dep: 2.4, tint: [.72, .73, .75] }, (P, s) => (u, v, o) => {
    /* the whole width of a blade: cutting edge at the top and bottom of the tile, the fuller along the middle */
    const y = Math.abs(v - .5) * 2, n1 = fbm(u, v, 4, 3, s), f = vn(u * 120, v * 120, 120, 120, s + 4), al = vn(u * 5, v * 460, 5, 460, s + 1), ac = vn(u * 420, v * 6, 420, 6, s + 2);
    const full = y < .3 ? Math.sqrt(Math.max(0, 1 - (y / .3) ** 2)) : 0, bev = ss(.62, 1, y), step = ss(.6, .625, y), hone = ss(.93, .945, y);
    let h = .82 - .42 * full + (y > .3 && y < .36 ? .05 * Math.sin((y - .3) / .06 * PI) : 0);
    if (y > .62)
      h = .82 - .62 * Math.pow((y - .62) / .38, 1.1) - .12 * ss(.93, 1, y);
    const gr = step > .5 ? ac : al;
    h += .006 * gr;
    put(o, [.72, .73, .75], .84 + .14 * gr + .08 * (n1 - .5) + .1 * step, h, (full > 0 ? .3 : step > .5 ? .2 : .26) + .14 * gr * (step > .5 ? .8 : 1) - .1 * hone, 1, 1);
    over(o, [.3, .27, .24], full * .22 * n1, .5, .9, .4);
    over(o, [.4, .33, .27], ss(.66, .8, fbm(u, v, 9, 3, s + 6)) * (1 - step) * .35, .3, .8, .5);
  });
  add('rigblued', 'Gun finish: polished blue', { g: 3, mm: 50, dep: .015, tint: [.075, .09, .15] }, (P, s) => (u, v, o) => {
    const n1 = fbm(u, v, 3, 4, s), al = vn(u * 12, v * 640, 12, 640, s + 1) * .5 + vn(u * 30, v * 1000, 30, 1000, s + 2) * .5, sp = vn(u * 170, v * 170, 170, 170, s + 3);
    put(o, [.075, .09, .15], .95 + .12 * al + .5 * (n1 - .5), .5 + .4 * (al - .5), .19 + .08 * al + .1 * n1, 1, 1);
    over(o, [.2, .12, .14], ss(.55, .75, n1) * .3, .3);
    over(o, [.3, .3, .32], sp > .95 ? .5 : 0, 0, 1, .3);
  });
  add('rigphos', 'Gun finish: phosphate grey', { g: 3, mm: 50, dep: .06, tint: [.27, .28, .27] }, (P, s) => (u, v, o) => {
    vo(u * 230, v * 230, 230, 230, s, 1);
    const cr = hash(W.id, 1, s), n1 = fbm(u, v, 4, 4, s + 1), f = fbm(u, v, 90, 3, s + 2);
    put(o, [.27, .28, .27], .72 + .28 * cr + .3 * (n1 - .5) + .2 * (f - .5), .3 + .4 * cr + .2 * f, .7 + .12 * cr, .6, 1);
    over(o, [.12, .125, .12], ss(.55, .8, n1) * .3, .5, .6, .6);
  });
  add('rigceramic', 'Gun finish: ceramic coat', { g: 3, mm: 50, dep: .05, tint: [.43, .37, .27] }, (P, s) => (u, v, o) => {
    const p1 = fbm(u, v, 150, 3, s), n1 = fbm(u, v, 3, 3, s + 1), sp = vn(u * 400, v * 400, 400, 400, s + 2);
    put(o, [.43, .37, .27], .92 + .08 * n1 + .1 * (sp - .5) + .05 * (p1 - .5), .3 + .6 * p1 + .08 * sp, .56 + .1 * p1, .05, 1);
  });
  add('rigwear', 'Edge-wear layer', { g: 3, mm: 500, dep: .4, tint: [.12, .13, .14], p: [['worn', 'Worn', 0, 1, .01, .5]] }, (P, s) => {
    /* f 0..1: how soon this spot wears through. The picture shows it at half worn; the exported mask is f itself */
    const R = rng(s + 11), L = [];
    for (let i = 0; i < 130; i++) {
      const x = R(), y = R(), a = R() < .7 ? (R() - .5) * .5 : R() * PI, l = .02 + .16 * R() * R(), w = .0003 + .0009 * R();
      let q = [x, y];
      for (let k = 1; k <= 5; k++) {
        const p = [x + Math.cos(a + .04 * k) * l * k / 5, y + Math.sin(a + .04 * k) * l * k / 5];
        L.push([...q, ...p, w * Math.sin(k * .55), w * Math.sin((k + 1) * .5)]);
        q = p;
      }
    }
    const dist = curves(L, 32);
    return (u, v, o) => {
      const n1 = fbm(u, v, 4, 5, s), n2 = fbm(u, v, 22, 4, s + 1);
      vo(u * 46 + n2 * .8, v * 46 + n1 * .8, 46, 46, s + 2, 1);
      const chip = hash(W.id, 1, s) > .55 ? ss(.55, .1, W.d1 + (n2 - .5) * .6) : 0, sc = ss(.0009, -.0002, dist(u, v)), fine = vn(u * 260, v * 260, 260, 260, s + 3);
      const f = cl(.1 + .62 * n1 + .28 * (n2 - .5) + .32 * chip * ss(.35, .6, n1) + .5 * sc + .04 * (fine - .5), 0, 1), w = ss(1 - P.worn * .94 - .02, 1 - P.worn * .94 + .02, f);
      put(o, [.12, .13, .14], .9 + .2 * n2, .7 - .5 * w + .05 * fine, .5 + .1 * n2, .1, 1);
      over(o, BARE, w * (.8 + .2 * fine), 0, 1, .32);
      o.w = f;
    };
  });
  /* ---------- the texels of these, with their three further numbers; everything else goes on to the generator as before ---------- */
  const run = (id, N, P, s, y0, y1, extra) => {
    const px = REG[id](P, s, N), n = (y1 - y0) * N, M = { alb: new Float32Array(n * 3), h: new Float32Array(n), r: new Float32Array(n), m: new Float32Array(n), e: new Float32Array(n), t: new Float32Array(n) }, o = { r: 0, g: 0, b: 0, h: 0, ro: .9, m: 0, e: 0, t: 1, w: 0 };
    if (extra)
      M.w = new Float32Array(n);
    for (let y = y0, i = 0; y < y1; y++)
      for (let x = 0; x < N; x++, i++) {
        o.e = o.w = 0;
        px((x + .5) / N, (y + .5) / N, o);
        M.alb[i * 3] = cl(o.r, 0, 1);
        M.alb[i * 3 + 1] = cl(o.g, 0, 1);
        M.alb[i * 3 + 2] = cl(o.b, 0, 1);
        M.h[i] = o.h;
        M.r[i] = cl(o.ro, .03, 1);
        M.m[i] = cl(o.m, 0, 1);
        M.e[i] = cl(o.e, 0, 1);
        M.t[i] = cl(o.t, 0, 1);
        if (extra)
          M.w[i] = o.w;
      }
    return M;
  };
  const was = self.onmessage;
  self.onmessage = e => {
    const m = e.data;
    if (!m || m.type !== 'gen' || !NAMES.has(m.preset))
      return was.call(self, e);
    try {
      const M = run(m.preset, m.N, m.P, m.seed, m.y0, m.y1);
      postMessage({ id: m.id, ...M, nup: null, img: false }, [M.alb.buffer, M.h.buffer, M.r.buffer, M.m.buffer, M.e.buffer, M.t.buffer]);
    }
    catch (err) {
      postMessage({ id: m.id, error: String(err && err.message || err) });
    }
  };
  T.rig = { names: [...NAMES], run, has: id => NAMES.has(id),
    /* the depth the normals are worked out for: the generator's own textures all use .05, these their true one */
    depth: id => NAMES.has(id) ? META.find(m => m.id === id).look.depth : .05,
    /* how much light a hollow loses goes with how deep it truly is (dust-fine finishes: hardly any). Changes the generator's numbers in place, for users that take 1 - 2.2 x occ */
    shade(id, occ) {
      if (!NAMES.has(id))
        return occ;
      const k = Math.min(1.5, .12 + META.find(m => m.id === id).look.depth * 14);
      for (let i = 0; i < occ.length; i++)
        occ[i] = (1 - Math.exp(-occ[i] * k)) / 2.2;
      return occ;
    } };
};
/* the whole generator, these included: as source text for a worker thread, or made here with a stand-in for a worker's port */
const PTG_ALL = { src: () => `(${PTG_MAKE.toString()})(self,(m,t)=>postMessage(m,t||[])).more(${PTG_RIG.toString()});`, make: (port, post) => PTG_MAKE(port, post).more(PTG_RIG) };
if (typeof PTG !== 'undefined' && PTG.more)
  PTG.more(PTG_RIG);
