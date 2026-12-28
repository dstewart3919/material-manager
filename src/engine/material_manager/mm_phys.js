/* =====================================================================
   Predator Engine · material manager · cloth, soft bodies, strands and the rectangle light (material_manager/mm_phys.js). v227.
   @after engine/material_manager/mm_plus.js
   Physics    Cloth over a ball: a sheet falls and drapes. Flag: a sheet held at one side in the wind. Soft body: the shape itself drops, squashes and settles.
    Tap the shape to push it; "Drop again" starts over. Worked out here on the processor, 120 steps a second, and it stops by itself when all is still
   cloth      1,600 points joined along the threads, across them and two apart (bending), put right six times a step (position based)
   soft body  a box of 6 by 6 by 6 points round the shape, springs between neighbours, pulled back towards its own form (shape matching); the shape's corners ride in it
   strands    real hairs, each a ribbon of seven pieces with its own light, rooted all over the shape; they throw shadows
   light      a lit rectangle beside the shape: exact light on matt surfaces, its mirror image in shiny ones. Belongs to the view
   All off unless asked for; the picture is then that of v226.
   ===================================================================== */
{
  const F0 = MaterialManagerFX, S0 = Object.getOwnPropertyDescriptor(F0, 'schema').get, B0 = Object.getOwnPropertyDescriptor(F0, 'buttons').get, was = {}, Z = [0, 0, 0, 0];
  for (const k of ['texFor', 'lightU', 'fast', 'drawShape', 'holeKey', 'holeShadow', 'roundFloor', 'pointer', 'pointerUp', 'dispose', 'matU', 'build'])
    was[k] = F0[k];
  const PHYS = ['None', 'Cloth over a ball', 'Flag', 'Soft body'], LIGHTS = ['None', 'Panel', 'Strip', 'Tall strip'];
  const MINE = ['strands', 'strLen', 'strCurl', 'strDroop', 'strWide'];
  F0.KEYS = [...F0.KEYS, ...MINE];
  const n = (v, min, max, step, label, title) => ({ v, min, max, step, label, norand: 1, ...(title ? { title } : {}) }), kp = o => ({ ...o, keep: 1 });
  Object.defineProperty(F0, 'schema', { configurable: true, enumerable: true, get() {
      const S = S0.call(this);
      if (S.Physics)
        return S;
      const out = {}, add = {
        'Physics': {
          phys: { v: PHYS[0], options: PHYS, label: 'Physics', norand: 1, title: 'Tap the shape to push it.' }, physSoft: n(.5, 0, 1, .01, 'Softness (soft body)'), physWind: n(.5, 0, 1.5, .01, 'Wind (cloth and flag)'), physStiff: n(.5, 0, 1, .01, 'Stiffness (cloth)')
        },
        'Hair strands': {
          strands: n(0, 0, 40000, 500, 'How many strands', 'Real hairs on the shape, in the material\'s colours.'), strLen: n(.35, .02, 1.2, .01, 'Length (m)'), strCurl: n(.2, 0, 1, .01, 'Curl'), strDroop: n(.7, 0, 1, .01, 'Droop'), strWide: n(1, .3, 4, .05, 'Thickness')
        }
      };
      for (const k in S) {
        out[k] = S[k];
        if (k === 'Decal and details')
          Object.assign(out, add);
        if (S[k].keyI)
          Object.assign(S[k], { arKind: { v: LIGHTS[0], options: LIGHTS, label: 'Rectangle light', keep: 1, norand: 1 }, arTurn: kp(n(60, -180, 180, 1, 'Rectangle light: turned (°)')), arHigh: kp(n(1.4, .1, 4, .05, 'Rectangle light: height (m)')), arDist: kp(n(2.3, 1.3, 6, .05, 'Rectangle light: distance (m)')),
            arSize: kp(n(1, .2, 3, .05, 'Rectangle light: size')), arPow: kp(n(4, 0, 30, .1, 'Rectangle light: strength')), arCol: { type: 'color', v: '#ffd9a8', label: 'Rectangle light: colour', keep: 1 } });
      }
      this._schema = out;
      return out;
    } });
  Object.defineProperty(F0, 'buttons', { configurable: true, enumerable: true, get() {
      return [...B0.call(this), ['Drop again', () => {
            const M = MaterialManagerFX;
            if (M.ph)
              M.ph.start();
            else {
              state[M.id].fx.phys = PHYS[3];
              refresh(['phys']);
            }
          }]];
    } });
  /* ---------- a shape whose corners move: its places and directions are sent again each time ---------- */
  const moving = geo => {
    const vao = gl.createVertexArray(), B = [0, 1, 2, 3, 4, 5].map(() => gl.createBuffer()), N = geo.verts;
    gl.bindVertexArray(vao);
    [[0, 3, geo.pos, gl.DYNAMIC_DRAW], [1, 3, geo.nrm, gl.DYNAMIC_DRAW], [2, 2, geo.uv, gl.STATIC_DRAW], [3, 4, geo.tan, gl.STATIC_DRAW], [4, 3, geo.pos.slice(), gl.STATIC_DRAW]].forEach(([loc, size, data, how]) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, B[loc]);
      gl.bufferData(gl.ARRAY_BUFFER, data, how);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
    });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, B[5]);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geo.idx, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    const type = geo.idx instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, count = geo.idx.length;
    /* corners on the same spot share one direction */
    const at = new Map(), one = new Uint32Array(N), hard = new Uint8Array(N);
    for (let i = 0; i < N; i++) {
      const k = Math.round(geo.pos[i * 3] * 8192) + ',' + Math.round(geo.pos[i * 3 + 1] * 8192) + ',' + Math.round(geo.pos[i * 3 + 2] * 8192) + ',' + Math.round(geo.nrm[i * 3] * 6) + ',' + Math.round(geo.nrm[i * 3 + 1] * 6) + ',' + Math.round(geo.nrm[i * 3 + 2] * 6);
      const j = at.get(k);
      one[i] = j === undefined ? i : j;
      if (j === undefined)
        at.set(k, i);
    }
    return { vao, count, type, geo, one, hard, draw() {
        gl.bindVertexArray(vao);
        gl.drawElements(gl.TRIANGLES, count, type, 0);
      }, send() {
        const p = geo.pos, q = geo.nrm, I = geo.idx;
        q.fill(0);
        let r = 0, y = 0;
        for (let i = 0; i < I.length; i += 3) {
          const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
          const x = uy * vz - uz * vy, yy = uz * vx - ux * vz, z = ux * vy - uy * vx;
          for (const v of [one[I[i]] * 3, one[I[i + 1]] * 3, one[I[i + 2]] * 3]) {
            q[v] += x;
            q[v + 1] += yy;
            q[v + 2] += z;
          }
        }
        for (let i = 0; i < N; i++) {
          const j = one[i] * 3, i3 = i * 3;
          if (j === i3) {
            const l = Math.hypot(q[j], q[j + 1], q[j + 2]) || 1;
            q[j] /= l;
            q[j + 1] /= l;
            q[j + 2] /= l;
          }
          else {
            q[i3] = q[j];
            q[i3 + 1] = q[j + 1];
            q[i3 + 2] = q[j + 2];
          }
          r = Math.max(r, p[i3] * p[i3] + p[i3 + 2] * p[i3 + 2]);
          y = Math.max(y, p[i3 + 1]);
        }
        geo.wide = [Math.sqrt(r), y];
        gl.bindBuffer(gl.ARRAY_BUFFER, B[0]);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, p);
        gl.bindBuffer(gl.ARRAY_BUFFER, B[1]);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, q);
      }, dispose() {
        gl.deleteVertexArray(vao);
        for (const b of B)
          gl.deleteBuffer(b);
      } };
  };
  /* ---------- cloth: over a ball, or a flag ---------- */
  const cloth = flag => {
    const W = 40, H = W, N = W * H, sx = flag ? 2.3 : 2.9, sy = flag ? 1.5 : 2.9, dx = sx / (W - 1), dy = sy / (H - 1), x = new Float32Array(N * 3), o = new Float32Array(N * 3), pin = new Uint8Array(N), uv = new Float32Array(N * 2), tan = new Float32Array(N * 4), idx = new Uint16Array((W - 1) * (H - 1) * 6), C = [];
    for (let j = 0, k = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        const a = j * W + i;
        uv[a * 2] = i / (W - 1);
        uv[a * 2 + 1] = 1 - j / (H - 1);
        tan.set([1, 0, 0, 1], a * 4);
        if (i + 1 < W && j + 1 < H) {
          idx.set([a, a + W, a + 1, a + 1, a + W, a + W + 1], k);
          k += 6;
        }
        const L = (di, dj, s) => {
          if (i + di >= 0 && i + di < W && j + dj < H)
            C.push(a, a + dj * W + di, Math.hypot(di * dx, dj * dy), s);
        };
        L(1, 0, 1);
        L(0, 1, 1);
        L(1, 1, .5);
        L(-1, 1, .5);
        L(2, 0, 2);
        L(0, 2, 2);
      }
    const geo = { id: flag ? 'plane' : 'cloth', pos: x, nrm: new Float32Array(N * 3), uv, tan, idx, verts: N, tris: idx.length / 3, centre: flag ? [0, 1.25, 0] : [0, .95, 0], radius: flag ? 1.45 : 1.6, size: [sx, sy], base: [Math.round(sx), Math.round(sy)], wrap: [false, false], near: flag ? 1.3 : 1.45, twoSided: true, wide: [1.8, 2.4] };
    const R = .86, S = { geo, start() {
        for (let j = 0; j < H; j++)
          for (let i = 0; i < W; i++) {
            const a = j * W + i;
            if (flag)
              x.set([-sx / 2 + i * dx, 2 - j * dy, Math.sin(i * .2) * .05 * i / W], a * 3);
            else
              x.set([-sx / 2 + i * dx + .04 * Math.sin(j * .3), 2.05 + .05 * Math.sin(i * .37 + j * .21), -sy / 2 + j * dy], a * 3);
            pin[a] = flag && i === 0 && j % 5 === 0 ? 1 : 0;
          }
        o.set(x);
      }, push(p, d) {
        for (let a = 0; a < N; a++) {
          const vx = x[a * 3] - p[0], vy = x[a * 3 + 1] - p[1], vz = x[a * 3 + 2] - p[2], t = vx * d[0] + vy * d[1] + vz * d[2], q = Math.hypot(vx - d[0] * t, vy - d[1] * t, vz - d[2] * t);
          if (q < .4 && !pin[a])
            for (let k = 0; k < 3; k++)
              o[a * 3 + k] -= d[k] * .045 * (1 - q / .4);
        }
      }, step(h, t, P) {
        const w = (P.physWind ?? .5) * (flag ? 1.8 : .015), damp = flag ? .996 : .99, gy = -9.8 * h * h * (flag ? .5 : 1), it = 6, st = P.physStiff ?? .5;
        let most = 0;
        /* the wind pushes on each patch by how squarely it meets it: the cloth's own waves come from that */
        if (w > 0)
          for (let j = 0; j + 1 < H; j++)
            for (let i = 0; i + 1 < W; i++) {
              const a = (j * W + i) * 3, b = a + 3, c = a + W * 3, ux = x[b] - x[a], uy = x[b + 1] - x[a + 1], uz = x[b + 2] - x[a + 2], vx = x[c] - x[a], vy = x[c + 1] - x[a + 1], vz = x[c + 2] - x[a + 2];
              const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1, g = 1 + .5 * Math.sin(t * 1.7 + x[a + 1] * 2) + .35 * Math.sin(t * 4.1 + x[a] * 3);
              const wx = 16 * w * g - (x[a] - o[a]) / h * .6, wy = (flag ? 3.2 : 0) * w + 1.6 * w * Math.sin(t * 2.3), wz = 6 * w * Math.sin(t * 1.1 + x[a] * 1.5) + 2 * w - (x[a + 2] - o[a + 2]) / h * .5, f = (wx * nx + wy * ny + wz * nz) / l * h * h * (flag ? 5 : 1.5);
              for (const q of [a, b, c]) {
                o[q] -= nx / l * f * .5;
                o[q + 1] -= ny / l * f * .5;
                o[q + 2] -= nz / l * f * .5;
              }
            }
        for (let a = 0; a < N; a++) {
          const q = a * 3;
          if (pin[a])
            continue;
          for (let k = 0; k < 3; k++) {
            let v = (x[q + k] - o[q + k]) * damp;
            v = Math.max(-.06, Math.min(.06, v));
            most = Math.max(most, Math.abs(v));
            o[q + k] = x[q + k];
            x[q + k] += v + (k === 1 ? gy : 0);
          }
        }
        for (let n = 0; n < it; n++) {
          for (let c = 0; c < C.length; c += 4) {
            const a = C[c], b = C[c + 1], kind = C[c + 3], qa = a * 3, qb = b * 3, ex = x[qb] - x[qa], ey = x[qb + 1] - x[qa + 1], ez = x[qb + 2] - x[qa + 2], d = Math.sqrt(ex * ex + ey * ey + ez * ez) || 1e-6;
            const k = kind === 1 ? 1 : kind === 2 ? .02 + .5 * st * st : .25 + .5 * st, m = pin[a] ? pin[b] ? 0 : 1 : pin[b] ? 1 : .5, f = (d - C[c + 2]) / d * k * m;
            if (!pin[a]) {
              x[qa] += ex * f;
              x[qa + 1] += ey * f;
              x[qa + 2] += ez * f;
            }
            if (!pin[b]) {
              x[qb] -= ex * f;
              x[qb + 1] -= ey * f;
              x[qb + 2] -= ez * f;
            }
          }
          if (n & 1 && !flag)
            for (let q = 0; q < N * 3; q += 3) {
              const vy = x[q + 1] - R, d = Math.hypot(x[q], vy, x[q + 2]);
              if (d < R + .012) {
                const s = (R + .012) / (d || 1e-6);
                x[q] *= s;
                x[q + 1] = R + vy * s;
                x[q + 2] *= s;
                /* it holds on to the ball */
                for (let k = 0; k < 3; k++)
                  o[q + k] += (x[q + k] - o[q + k]) * .3;
              }
            }
          for (let q = 0; n & 1 && q < N * 3; q += 3)
            if (x[q + 1] < .008) {
              x[q + 1] = .008;
              o[q] += (x[q] - o[q]) * .3;
              o[q + 2] += (x[q + 2] - o[q + 2]) * .3;
              o[q + 1] = x[q + 1];
            }
        }
        return flag && w > 0 ? 1 : most / h;
      }, show() { } };
    return S;
  };
  /* ---------- a soft body ---------- */
  const soft = g0 => {
    const G = 6, N = G * G * G, x = new Float32Array(N * 3), o = new Float32Array(N * 3), rest = new Float32Array(N * 3), V = g0.verts, C = [], pos = g0.pos.slice();
    let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (let i = 0; i < V * 3; i++) {
      lo[i % 3] = Math.min(lo[i % 3], pos[i]);
      hi[i % 3] = Math.max(hi[i % 3], pos[i]);
    }
    /* a flat shape still gets a box with some depth */
    for (let k = 0; k < 3; k++) {
      const m = Math.max(.3 - (hi[k] - lo[k]), 0) / 2 + .01;
      lo[k] -= m;
      hi[k] += m;
    }
    const at = (i, j, k) => (k * G + j) * G + i, cell = [0, 1, 2].map(k => (hi[k] - lo[k]) / (G - 1));
    for (let k = 0; k < G; k++)
      for (let j = 0; j < G; j++)
        for (let i = 0; i < G; i++) {
          rest.set([lo[0] + i * cell[0], lo[1] + j * cell[1], lo[2] + k * cell[2]], at(i, j, k) * 3);
          for (const [a, b, c] of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 0], [1, -1, 0], [0, 1, 1], [0, 1, -1], [1, 0, 1], [1, 0, -1], [1, 1, 1], [1, 1, -1], [1, -1, 1], [1, -1, -1]])
            if (i + a < G && j + b >= 0 && j + b < G && k + c >= 0 && k + c < G)
              C.push(at(i, j, k), at(i + a, j + b, k + c), Math.hypot(a * cell[0], b * cell[1], c * cell[2]));
        }
    /* where each corner of the shape sits in the box: eight points and their shares */
    const wi = new Uint16Array(V * 8), ww = new Float32Array(V * 8);
    for (let v = 0; v < V; v++) {
      const f = [0, 1, 2].map(k => Math.min(Math.max((pos[v * 3 + k] - lo[k]) / cell[k], 0), G - 1.0001)), c = f.map(Math.floor), r = f.map((q, k) => q - c[k]);
      for (let q = 0; q < 8; q++) {
        const a = q & 1, b = q >> 1 & 1, d = q >> 2;
        wi[v * 8 + q] = at(c[0] + a, c[1] + b, c[2] + d);
        ww[v * 8 + q] = (a ? r[0] : 1 - r[0]) * (b ? r[1] : 1 - r[1]) * (d ? r[2] : 1 - r[2]);
      }
    }
    const few = [], every = Math.max(1, Math.floor(V / 700));
    for (let v = 0; v < V; v += every)
      few.push(v);
    let mid = [0, 0, 0];
    for (let i = 0; i < N * 3; i++)
      mid[i % 3] += rest[i] / N;
    const geo = { ...g0, pos, nrm: g0.nrm.slice(), wide: [g0.radius, 3.2], twoSided: g0.twoSided, sym: false }, Q = [0, 0, 0, 1];
    const show = () => {
      for (let v = 0; v < V; v++) {
        let a = 0, b = 0, c = 0;
        for (let q = v * 8; q < v * 8 + 8; q++) {
          const w = ww[q], p = wi[q] * 3;
          a += x[p] * w;
          b += x[p + 1] * w;
          c += x[p + 2] * w;
        }
        pos[v * 3] = a;
        pos[v * 3 + 1] = b;
        pos[v * 3 + 2] = c;
      }
    };
    return { geo, show, start() {
        x.set(rest);
        for (let i = 1; i < N * 3; i += 3)
          x[i] += .75;
        o.set(x);
        Q.splice(0, 4, 0, 0, 0, 1);
        /* a little turn, so it does not land dead level */
        for (let i = 0; i < N; i++) {
          o[i * 3] += (x[i * 3 + 1] - mid[1] - .75) * .006;
          o[i * 3 + 1] -= (x[i * 3] - mid[0]) * .006;
        }
      }, push(p, d) {
        for (let a = 0; a < N; a++) {
          const vx = x[a * 3] - p[0], vy = x[a * 3 + 1] - p[1], vz = x[a * 3 + 2] - p[2], t = vx * d[0] + vy * d[1] + vz * d[2], q = Math.hypot(vx - d[0] * t, vy - d[1] * t, vz - d[2] * t);
          /* the near side gives way */
          if (q < .8)
            for (let k = 0; k < 3; k++)
              o[a * 3 + k] -= d[k] * .05 * (1 - q / .8) * Math.exp(-Math.max(t - 2, 0) * .8);
        }
        for (let a = 0; a < N; a++)
          o[a * 3 + 1] -= .014;
      }, step(h, t, P) {
        const s = P.physSoft ?? .5, kS = .55 - .47 * s, kM = .22 * Math.pow(1 - s, 2) + .007, gy = -9.8 * h * h;
        let most = 0;
        for (let i = 0; i < N * 3; i++) {
          let v = Math.max(-.08, Math.min(.08, (x[i] - o[i]) * .9965));
          most = Math.max(most, Math.abs(v));
          o[i] = x[i];
          x[i] += v + (i % 3 === 1 ? gy : 0);
        }
        for (let n = 0; n < 5; n++) {
          for (let c = 0; c < C.length; c += 3) {
            const a = C[c] * 3, b = C[c + 1] * 3, ex = x[b] - x[a], ey = x[b + 1] - x[a + 1], ez = x[b + 2] - x[a + 2], d = Math.sqrt(ex * ex + ey * ey + ez * ez) || 1e-6, f = (d - C[c + 2]) / d * .5 * kS;
            x[a] += ex * f;
            x[a + 1] += ey * f;
            x[a + 2] += ez * f;
            x[b] -= ex * f;
            x[b + 1] -= ey * f;
            x[b + 2] -= ez * f;
          }
          /* the shape's own corners meet the floor; the eight points round one share the way out */
          for (const v of few) {
            let y = 0, sq = 0, mx = 0, mz = 0;
            for (let q = v * 8; q < v * 8 + 8; q++) {
              const p = wi[q] * 3, w = ww[q];
              y += x[p + 1] * w;
              mx += (x[p] - o[p]) * w;
              mz += (x[p + 2] - o[p + 2]) * w;
              sq += w * w;
            }
            if (y < 0)
              for (let q = v * 8; q < v * 8 + 8; q++) {
                const p = wi[q] * 3, w = ww[q] / sq;
                x[p + 1] -= y * w * .9;
                x[p] -= mx * w * .25;
                x[p + 2] -= mz * w * .25;
              }
          }
        }
        /* back towards its own form: the turn that fits best (Müller and others, 2016), then every point a little of the way */
        let cx = 0, cy = 0, cz = 0;
        for (let i = 0; i < N * 3; i += 3) {
          cx += x[i];
          cy += x[i + 1];
          cz += x[i + 2];
        }
        cx /= N;
        cy /= N;
        cz /= N;
        const A = [0, 0, 0, 0, 0, 0, 0, 0, 0];
        for (let i = 0; i < N * 3; i += 3) {
          const p = [x[i] - cx, x[i + 1] - cy, x[i + 2] - cz], q = [rest[i] - mid[0], rest[i + 1] - mid[1], rest[i + 2] - mid[2]];
          for (let a = 0; a < 3; a++)
            for (let b = 0; b < 3; b++)
              A[b * 3 + a] += p[a] * q[b];
        }
        let M = null;
        for (let n = 0; n < 6; n++) {
          const [X, Y, ZZ, W] = Q;
          M = [1 - 2 * (Y * Y + ZZ * ZZ), 2 * (X * Y + ZZ * W), 2 * (X * ZZ - Y * W), 2 * (X * Y - ZZ * W), 1 - 2 * (X * X + ZZ * ZZ), 2 * (Y * ZZ + X * W), 2 * (X * ZZ + Y * W), 2 * (Y * ZZ - X * W), 1 - 2 * (X * X + Y * Y)];
          let wx = 0, wy = 0, wz = 0, d = 0;
          for (let c = 0; c < 9; c += 3) {
            wx += M[c + 1] * A[c + 2] - M[c + 2] * A[c + 1];
            wy += M[c + 2] * A[c] - M[c] * A[c + 2];
            wz += M[c] * A[c + 1] - M[c + 1] * A[c];
            d += M[c] * A[c] + M[c + 1] * A[c + 1] + M[c + 2] * A[c + 2];
          }
          const f = 1 / (Math.abs(d) + 1e-9), l = Math.hypot(wx, wy, wz) * f;
          if (l < 1e-7)
            break;
          const sn = Math.sin(l / 2) / l * f, qx = wx * sn, qy = wy * sn, qz = wz * sn, qw = Math.cos(l / 2);
          const R = [qw * X + qx * W + qy * ZZ - qz * Y, qw * Y - qx * ZZ + qy * W + qz * X, qw * ZZ + qx * Y - qy * X + qz * W, qw * W - qx * X - qy * Y - qz * ZZ], e = Math.hypot(...R);
          for (let k = 0; k < 4; k++)
            Q[k] = R[k] / e;
        }
        for (let i = 0; i < N * 3; i += 3) {
          const a = rest[i] - mid[0], b = rest[i + 1] - mid[1], c = rest[i + 2] - mid[2];
          x[i] += (cx + M[0] * a + M[3] * b + M[6] * c - x[i]) * kM - cx * .0006;
          x[i + 1] += (cy + M[1] * a + M[4] * b + M[7] * c - x[i + 1]) * kM;
          x[i + 2] += (cz + M[2] * a + M[5] * b + M[8] * c - x[i + 2]) * kM - cz * .0006;
        }
        return most / h;
      } };
  };
  Object.assign(F0, {
    build(P) {
      const D = this.defs, keep = this.lastP !== undefined && P !== this.lastP ? MINE.filter(k => D[k] && P[k] !== undefined && P[k] !== D[k].v).map(k => [k, P[k]]) : [];
      was.build.call(this, P);
      for (const [k, v] of keep)
        P[k] = v;
    },
    lightU(P) {
      const L = was.lightU.call(this, P), k = LIGHTS.indexOf(P.arKind);
      if (!(k > 0)) {
        L.U.uAr0 = L.U.uAr1 = L.U.uAr2 = L.U.uAr3 = Z;
        return L;
      }
      const a = P.arTurn * Math.PI / 180, s = P.arSize, w = [0, .7, 1.1, .12][k] * s, h = [0, .5, .1, .95][k] * s, c = [Math.sin(a) * P.arDist, Math.max(P.arHigh, .05 + h), Math.cos(a) * P.arDist], ty = this.mesh ? this.mesh.geo.centre[1] : 1;
      const d = V3.nrm([c[0], c[1] - ty, c[2]]), r = V3.nrm(V3.crs([0, 1, 0], d)), u = V3.crs(d, r), q = PE_MATLIB.lin(P.arCol);
      L.U.uAr0 = [...c, 1];
      L.U.uAr1 = [...r.map(v => v * w), 0];
      L.U.uAr2 = [...u.map(v => v * h), 0];
      L.U.uAr3 = [...q.map(v => v * P.arPow), 0];
      return L;
    },
    fast(P) {
      const F = was.fast.call(this, P);
      if (this.ph || P.strands > 0)
        F.uFast2[3] = 0;
      return F;
    },
    /* ---------- each frame ---------- */
    texFor(P, viewH) {
      const T = was.texFor.call(this, P, viewH);
      if (P !== state[this.id].fx || this.mixing)
        return T;
      this.physStep(P);
      this.fitPad = this.ph ? (this.ph.kind === 3 ? .35 : 0) : P.strands > 0 ? P.strLen * .6 : 0;
      if (this.fitPad !== this.fitPad0) {
        this.fitPad0 = this.fitPad;
        this.cF = null;
      }
      /* the shade under a shape is for one that stands on the floor */
      this.noAo = !!this.ph && this.ph.low > .05;
      if (this.ph) {
        this.mv = [0, 0, this.ph.n, 1];
        this.moving = true;
        this.plusPad = Math.max(this.plusPad || 0, .05);
      }
      this.strandStep(P, T);
      return T;
    },
    physStep(P) {
      const kind = PHYS.indexOf(P.phys), own = this.ph, base = own && this.mesh === own.mesh ? own.of : this.mesh;
      if (!(kind > 0)) {
        if (own)
          this.physOff();
        return;
      }
      if (!own || own.kind !== kind || (kind === 3 && own.of !== base)) {
        if (own)
          this.physOff();
        if (this.raised && base === this.raised)
          return;
        const S = kind === 3 ? soft(base.geo.tris < 3000 ? this.finer(base.geo, 12000) : base.geo) : cloth(kind === 2), mesh = moving(S.geo), ph = this.ph = { kind, S, mesh, of: base, n: 0, acc: 0, t: 0, calm: 0, last: 0, start: () => {
            S.start();
            Object.assign(ph, { acc: 0, t: 0, calm: 0, rest: false });
            this.sigP = 1;
          } };
        ph.start();
        S.show();
        mesh.send();
        this.autoFit = true;
      }
      const ph = this.ph, now = performance.now();
      if (this.mesh !== ph.mesh) {
        ph.of = this.mesh;
        this.mesh = ph.mesh;
      }
      /* wind blows on: a resting cloth wakes when a setting changes */
      const sig = P.physSoft + '|' + P.physWind + '|' + P.physStiff;
      if (ph.sig !== sig) {
        ph.sig = sig;
        ph.rest = false;
        ph.calm = 0;
      }
      const dt = ph.last ? Math.min((now - ph.last) / 1000, .05) : 0, h = 1 / 120;
      ph.last = now;
      if (ph.rest)
        return;
      ph.acc += dt;
      let v = 0, k = 0;
      while (ph.acc >= h && k++ < 6) {
        ph.acc -= h;
        ph.t += h;
        v = ph.S.step(h, ph.t, P);
      }
      if (k >= 6)
        ph.acc = 0;
      if (k) {
        ph.S.show();
        ph.mesh.send();
        ph.low = 1e9;
        for (let q = 1, p = ph.S.geo.pos; q < p.length; q += 3)
          if (p[q] < ph.low)
            ph.low = p[q];
        ph.n++;
        ph.calm = v < .05 ? ph.calm + dt : 0;
        if ((ph.calm > .7 || (ph.kind === 1 && ph.t > 14)) && !(P.physWind > .02 && ph.kind === 2))
          ph.rest = true;
      }
      this.sigP = 1;
    },
    physOff() {
      const ph = this.ph;
      if (!ph)
        return;
      if (this.mesh === ph.mesh)
        this.mesh = ph.of;
      ph.mesh.dispose();
      this.ph = null;
      this.moving = false;
      this.sigP = 1;
    },
    /* ---------- strands ---------- */
    strandStep(P, T) {
      const n = this.ph || (this.mv && this.mv[0] > 0) ? 0 : Math.round(Math.min(P.strands || 0, this.lowMem && this.lowMem() ? 12000 : 40000));
      this.strN = n;
      if (!n)
        return;
      this.plusPad = (this.plusPad || 0) + P.strLen * 1.2 + .05;
      if (this.strOf === this.mesh)
        return;
      /* 40,000 roots spread evenly over the surface, always the same ones: fewer strands are the first of them */
      const g = this.mesh.geo, M = 40000, D = new Float32Array(M * 12), I = g.idx, A = new Float32Array(I.length / 3);
      let sum = 0, s = 9871;
      const rnd = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
      for (let i = 0; i < I.length; i += 3) {
        const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, p = g.pos, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
        A[i / 3] = sum += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx);
      }
      for (let k = 0; k < M; k++) {
        const r = rnd() * sum;
        let lo = 0, hi = A.length - 1;
        while (lo < hi) {
          const m = lo + hi >> 1;
          if (A[m] < r)
            lo = m + 1;
          else
            hi = m;
        }
        let u = rnd(), v = rnd();
        if (u + v > 1) {
          u = 1 - u;
          v = 1 - v;
        }
        const a = I[lo * 3], b = I[lo * 3 + 1], c = I[lo * 3 + 2], w = 1 - u - v;
        for (let q = 0; q < 3; q++) {
          D[k * 12 + q] = g.pos[a * 3 + q] * w + g.pos[b * 3 + q] * u + g.pos[c * 3 + q] * v;
          D[k * 12 + 3 + q] = g.nrm[a * 3 + q] * w + g.nrm[b * 3 + q] * u + g.nrm[c * 3 + q] * v;
        }
        for (let q = 0; q < 2; q++)
          D[k * 12 + 6 + q] = g.uv[a * 2 + q] * w + g.uv[b * 2 + q] * u + g.uv[c * 2 + q] * v;
        for (let q = 0; q < 4; q++)
          D[k * 12 + 8 + q] = rnd();
      }
      if (!this.strV) {
        this.strV = gl.createVertexArray();
        this.strB = gl.createBuffer();
      }
      gl.bindVertexArray(this.strV);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.strB);
      gl.bufferData(gl.ARRAY_BUFFER, D, gl.STATIC_DRAW);
      [[0, 3, 0], [1, 3, 12], [2, 2, 24], [3, 4, 32]].forEach(([loc, size, off]) => {
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 48, off);
        gl.vertexAttribDivisor(loc, 1);
      });
      gl.bindVertexArray(null);
      this.strOf = this.mesh;
      this.sigP = 1;
    },
    strandU(P) {
      return { uSt: [P.strLen, P.strCurl, P.strDroop, .0032 * P.strWide * Math.sqrt(18000 / Math.max(this.strN, 4000))], uSt2: [this.time || 0, 0, 0, 0] };
    },
    drawStrands() {
      gl.disable(gl.CULL_FACE);
      gl.bindVertexArray(this.strV);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 16, this.strN);
    },
    drawShape(mesh, m, MU, cam, L, dst, o) {
      const lay = was.drawShape.call(this, mesh, m, MU, cam, L, dst, o), P = state[this.id].fx;
      if (!(this.strN > 0) || o.out || o.over || this.inThumb || this.mixing || o.S !== P || mesh !== this.strOf)
        return lay;
      const G = PE_MAT_GLSL, K = MM_PHYS_GLSL, H = MM_MORE_GLSL.mat, X = this.lkProg('strands', () => G.head + K.strandFs + G.light + H.slice(H.indexOf('/* hair: strands run')) + K.strandMain, G.head + K.strandVs);
      if (!X)
        return lay;
      const T = o.tex, U = this.strandU(P);
      U.uSt2[3] = T ? 1 : 0;
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      use(X, { ...L.U, ...U, uVP: cam.VP, uM: o.M || this.model(o.spin), uEye: cam.eye, uShM: o.shM, uShP: o.shP, uFast: this.F.uFast, uFast2: this.F.uFast2, uBase: MU.uBase, uBase2: MU.uBase2, uSurf: MU.uSurf, uMap: lay.uMap, uTAlb: T ? T.alb : this.white, uTint: T ? this.texU(o.S, T).uTint : [1, 1, 1] });
      this.bindLight(X);
      this.drawStrands();
      return lay;
    },
    holeKey(P, m, MU, tex) {
      const k = was.holeKey.call(this, P, m, MU, tex);
      return this.strN > 0 ? k + '|st' + [this.strN, P.strLen, P.strCurl, P.strDroop, P.strWide, this.spinA].join() : k;
    },
    holeShadow(P, m, MU, tex, C, M) {
      let ok = was.holeShadow.call(this, P, m, MU, tex, C, M);
      if (!(this.strN > 0) || this.strOf !== this.mesh)
        return ok;
      const X = this.lkProg('strandsD', () => PE_MAT_GLSL.head + 'out vec4 o; void main(){ o=vec4(1.); }', PE_MAT_GLSL.head + MM_PHYS_GLSL.strandVs);
      if (!ok || !X)
        return false;
      use(X, { ...this.strandU(P), uVP: C.shM, uM: M, uEye: C.cam.c.map((v, k) => v + C.L.kd[k] * 7) });
      this.drawStrands();
      return true;
    },
    roundFloor(m, MU) {
      return !(this.strN > 0) && !this.ph && was.roundFloor.call(this, m, MU);
    },
    /* ---------- a tap pushes ---------- */
    pointer(e, P) {
      if (e.first)
        this.tapAt = [performance.now(), e.x, e.y, 0];
      else if (this.tapAt)
        this.tapAt[3] += Math.abs(e.dx) + Math.abs(e.dy);
      return was.pointer.call(this, e, P);
    },
    pointerUp(e, P) {
      const t = this.tapAt;
      this.tapAt = null;
      if (t && this.ph && this.cF && performance.now() - t[0] < 350 && t[3] < .03) {
        const cam = this.cF.cam, q = M4.xf(cam.IVP, [t[1] * 2 - 1, t[2] * 2 - 1, .9, 1]), w = [0, 1, 2].map(k => q[k] / q[3] - cam.eye[k]), c = Math.cos(this.spinA), s = Math.sin(this.spinA), R = v => [c * v[0] - s * v[2], v[1], s * v[0] + c * v[2]];
        this.ph.S.push(R(cam.eye), V3.nrm(R(w)));
        Object.assign(this.ph, { rest: false, calm: 0 });
        this.ph.t = Math.min(this.ph.t, 8);
        this.sigP = 1;
      }
      return was.pointerUp ? was.pointerUp.call(this, e, P) : undefined;
    },
    dispose() {
      this.physOff();
      if (this.strV) {
        gl.deleteVertexArray(this.strV);
        gl.deleteBuffer(this.strB);
      }
      this.strV = this.strB = this.strOf = null;
      return was.dispose.call(this);
    }
  });
  Object.assign(F0.presets, {
    'Silk falling over a ball': { material: 'Silk', shape: 'Sphere', env: 'Studio soft boxes', phys: PHYS[1] },
    'Soft jelly cube': { material: 'Wobbling jelly', shape: 'Square (cube)', env: 'Studio soft boxes', phys: PHYS[3], physSoft: .6 },
    'Long red hair': { material: 'Hair (auburn)', shape: 'Sphere', env: 'Studio soft boxes', strands: 30000, strLen: .6 },
    'Chrome by a lit panel': { material: 'Chrome', shape: 'Torus', env: 'Night neon', arKind: 'Panel' }
  });
}
