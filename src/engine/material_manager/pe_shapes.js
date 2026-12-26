/* =====================================================================
   Predator Engine · material manager · the shape tool (material_manager/pe_shapes.js): PE_SHAPES. v207.
   Five simple shapes to put a material on: sphere, torus, square (a cube with slightly rounded edges), pyramid and plane.
   Every shape comes with what a material needs to be judged: positions, normals, texture coordinates and tangents (the direction the texture's
   u runs in, for brushed metal, weaves and normal maps), all about the same size (they fit a ball of radius 1.2) and sitting on the floor (y = 0).
   No system in here and nothing runs at load: plain numbers, so the engine, a tool or a worker thread can use it.
   PE_SHAPES.ids / names                 the five shapes, in menu order
   PE_SHAPES.make(id, detail)            {id, pos, nrm, uv, tan, idx, verts, tris, size:[u,v], wrap:[u,v], base:[u,v], near, centre:[x,y,z], radius, twoSided}; detail 0 low, 1 medium, 2 high
   PE_SHAPES.pack(geo)                   one Float32Array, 12 numbers a vertex: position 3, normal 3, uv 2, tangent 4 (w = which way the bitangent points)
   PE_SHAPES.upload(gl, geo)             a vertex array for WebGL2 (locations 0 position, 1 normal, 2 uv, 3 tangent): {vao, count, type, draw(), dispose()}
   size is how many metres the texture coordinates 0..1 span along u and v, so a tile of a known size can be laid without stretching; wrap says along which of
   the two the surface meets itself (round a sphere, both ways round a torus): there a texture must repeat a whole number of times or a seam shows
   (PE_SHAPES.repeats does that sum). base is how many times a flat pattern repeats along u and v at pattern size 1. near is the closest the camera may come to the centre without entering the shape.
   ===================================================================== */
const PE_SHAPES = {
  ids: ['sphere', 'torus', 'cube', 'pyramid', 'plane'],
  names: ['Sphere', 'Torus', 'Square (cube)', 'Pyramid', 'Plane'],
  idOf(name) {
    const i = this.names.indexOf(name);
    return i < 0 ? (this.ids.includes(name) ? name : 'sphere') : this.ids[i];
  },
  /* collects vertices and triangles; v() returns the new vertex's number */
  _acc() {
    const pos = [], nrm = [], uv = [], tan = [], idx = [];
    return { pos, nrm, uv, tan, idx,
      v(p, n, t, u, w = 1) {
        pos.push(p[0], p[1], p[2]);
        nrm.push(n[0], n[1], n[2]);
        tan.push(t[0], t[1], t[2], w);
        uv.push(u[0], u[1]);
        return pos.length / 3 - 1;
      },
      quad(a, b, c, d) {
        idx.push(a, b, c, a, c, d);
      } };
  },
  _done(id, A, extra) {
    const n = A.pos.length / 3;
    let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
    for (let i = 0; i < n; i++) {
      x0 = Math.min(x0, A.pos[i * 3]);
      x1 = Math.max(x1, A.pos[i * 3]);
      y0 = Math.min(y0, A.pos[i * 3 + 1]);
      y1 = Math.max(y1, A.pos[i * 3 + 1]);
      z0 = Math.min(z0, A.pos[i * 3 + 2]);
      z1 = Math.max(z1, A.pos[i * 3 + 2]);
    }
    /* sit on the floor */
    for (let i = 0; i < n; i++)
      A.pos[i * 3 + 1] -= y0;
    const centre = [(x0 + x1) / 2, (y1 - y0) / 2, (z0 + z1) / 2];
    let r = 0;
    for (let i = 0; i < n; i++)
      r = Math.max(r, Math.hypot(A.pos[i * 3] - centre[0], A.pos[i * 3 + 1] - centre[1], A.pos[i * 3 + 2] - centre[2]));
    return { id, pos: new Float32Array(A.pos), nrm: new Float32Array(A.nrm), uv: new Float32Array(A.uv), tan: new Float32Array(A.tan),
      idx: n > 65535 ? new Uint32Array(A.idx) : new Uint16Array(A.idx), verts: n, tris: A.idx.length / 3, centre, radius: r, size: [1, 1], wrap: [false, false], base: [1, 1], near: r + .2, twoSided: false, ...extra };
  },
  sphere(detail = 1) {
    const nu = [32, 64, 128, 256][detail], nv = nu / 2, A = this._acc(), R = 1;
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const th = j / nv * Math.PI, ph = i / nu * Math.PI * 2, st = Math.sin(th), n = [st * Math.cos(ph), Math.cos(th), st * Math.sin(ph)];
        A.v([n[0] * R, n[1] * R, n[2] * R], n, [-Math.sin(ph), 0, Math.cos(ph)], [i / nu, 1 - j / nv], -1);
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const a = j * (nu + 1) + i, b = a + nu + 1;
        A.idx.push(a, a + 1, b, a + 1, b + 1, b);
      }
    return this._done('sphere', A, { size: [2 * Math.PI * R, Math.PI * R], wrap: [true, false], base: [4, 2], near: 1.28 });
  },
  /* a ring standing upright (its hole faces the viewer), so both the outside and the inside curve show */
  torus(detail = 1) {
    const nu = [48, 96, 160, 288][detail], nv = [16, 32, 56, 96][detail], A = this._acc(), R = .78, r = .34;
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const u = i / nu * Math.PI * 2, v = j / nv * Math.PI * 2, cu = Math.cos(u), su = Math.sin(u), cv = Math.cos(v), sv = Math.sin(v);
        A.v([(R + r * cv) * cu, (R + r * cv) * su, r * sv], [cv * cu, cv * su, sv], [-su, cu, 0], [i / nu, j / nv]);
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const a = j * (nu + 1) + i, b = a + nu + 1;
        A.quad(a, a + 1, b + 1, b);
      }
    return this._done('torus', A, { size: [2 * Math.PI * R, 2 * Math.PI * r], wrap: [true, true], base: [6, 2], near: 1.42 });
  },
  /* the "square": a cube; bevel rounds its edges a little so they catch a highlight the way a real edge does (0 = razor sharp) */
  cube(detail = 1, bevel = .06) {
    const n = bevel > 0 ? [6, 10, 16, 16][detail] : 1, A = this._acc(), h = .8, inner = h - bevel;
    const F = [[[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]]];
    /* grid lines bunch up at the rounded edge, so the bevel is smooth and the flat middle stays two triangles wide */
    const line = k => {
      if (n === 1)
        return k ? 1 : -1;
      const e = Math.floor(n / 2) - 1, t = k <= e ? -1 + (k / e) * (bevel / h) : k >= n - e ? 1 - ((n - k) / e) * (bevel / h) : -1 + bevel / h + ((k - e) / (n - 2 * e)) * 2 * (1 - bevel / h);
      return t;
    };
    for (const [ax, ux, vx] of F) {
      const base = A.pos.length / 3;
      for (let j = 0; j <= n; j++)
        for (let i = 0; i <= n; i++) {
          const s = line(i), t = line(j), p = [0, 1, 2].map(k => (ax[k] + ux[k] * s + vx[k] * t) * h);
          const c = p.map(x => Math.max(-inner, Math.min(inner, x))), d = [p[0] - c[0], p[1] - c[1], p[2] - c[2]], l = Math.hypot(d[0], d[1], d[2]);
          const nn = bevel > 0 && l > 1e-6 ? d.map(x => x / l) : ax;
          /* on the rounded edge the tangent turns with the surface, so it stays at right angles to the normal */
          const k = ux[0] * nn[0] + ux[1] * nn[1] + ux[2] * nn[2], tg = [ux[0] - nn[0] * k, ux[1] - nn[1] * k, ux[2] - nn[2] * k], tl = Math.hypot(tg[0], tg[1], tg[2]);
          A.v(bevel > 0 ? [c[0] + nn[0] * bevel, c[1] + nn[1] * bevel, c[2] + nn[2] * bevel] : p, nn, tg.map(x => x / tl), [s * .5 + .5, t * .5 + .5]);
        }
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          const a = base + j * (n + 1) + i;
          A.quad(a, a + 1, a + n + 2, a + n + 1);
        }
    }
    return this._done('cube', A, { size: [2 * h, 2 * h], base: [2 * h, 2 * h], near: 1.32 });
  },
  /* four sloping faces on a square base */
  pyramid() {
    const A = this._acc(), b = .85, H = 1.35, apex = [0, H, 0];
    const C = [[-b, 0, b], [b, 0, b], [b, 0, -b], [-b, 0, -b]];
    for (let k = 0; k < 4; k++) {
      const p0 = C[k], p1 = C[(k + 1) % 4], e = [p1[0] - p0[0], 0, p1[2] - p0[2]], el = Math.hypot(e[0], e[2]), t = [e[0] / el, 0, e[2] / el];
      const up = [apex[0] - p0[0], apex[1] - p0[1], apex[2] - p0[2]];
      let n = [e[1] * up[2] - e[2] * up[1], e[2] * up[0] - e[0] * up[2], e[0] * up[1] - e[1] * up[0]];
      const nl = Math.hypot(n[0], n[1], n[2]);
      n = n.map(x => x / nl);
      const slant = Math.hypot(b, H) / (2 * b);
      const a = A.v(p0, n, t, [0, 0]), c = A.v(p1, n, t, [1, 0]), d = A.v(apex, n, t, [.5, slant]);
      A.idx.push(a, c, d);
    }
    const q = [A.v(C[0], [0, -1, 0], [1, 0, 0], [0, 1]), A.v(C[3], [0, -1, 0], [1, 0, 0], [0, 0]), A.v(C[2], [0, -1, 0], [1, 0, 0], [1, 0]), A.v(C[1], [0, -1, 0], [1, 0, 0], [1, 1])];
    A.quad(q[0], q[1], q[2], q[3]);
    return this._done('pyramid', A, { size: [2 * b, 2 * b], base: [2 * b, 2 * b], near: 1.4 });
  },
  /* a flat sheet standing up, leaning back a little: the swatch you would hold up to the light. Both sides are drawn */
  plane(detail = 1) {
    const n = [1, 8, 24, 24][detail], A = this._acc(), w = 1, lean = .26, c = Math.cos(lean), s = Math.sin(lean);
    for (let j = 0; j <= n; j++)
      for (let i = 0; i <= n; i++) {
        const x = (i / n * 2 - 1) * w, y = j / n * 2 * w;
        A.v([x, y * c, -y * s], [0, s, c], [1, 0, 0], [i / n, j / n]);
      }
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const a = j * (n + 1) + i;
        A.quad(a, a + 1, a + n + 2, a + n + 1);
      }
    return this._done('plane', A, { size: [2 * w, 2 * w], base: [2 * w, 2 * w], near: .5, twoSided: true });
  },
  /* the same pyramid with its edges and corners rounded (radius b): every edge catches a line of light, as real ones do. Each face is a flat middle, a
     strip along each edge as far as half way round to the next face, and a patch at each corner; neighbours meet at the same points, so there are no gaps */
  pyramidRound(detail = 1, r = .045) {
    const A = this._acc(), b = .85, H = 1.35, L = Math.hypot(b, H), K = [2, 4, 6, 8][detail], ny = b / L, nz = H / L, d = b * H / L;
    const ya = (d - r) / ny, c = (d - r - ny * r) / nz, add = (p, n, k) => [p[0] + n[0] * k, p[1] + n[1] * k, p[2] + n[2] * k], nrm = v => {
      const l = Math.hypot(v[0], v[1], v[2]);
      return v.map(x => x / l);
    };
    const mixN = (p, q, t) => nrm(p.map((x, i) => x + (q[i] - x) * t)), top = [0, ya, 0], C = [[-c, r, c], [c, r, c], [c, r, -c], [-c, r, -c]], N = [[0, ny, nz], [nz, ny, 0], [0, ny, -nz], [-nz, ny, 0]], D = [0, -1, 0];
    const faces = [];
    for (let k = 0; k < 4; k++) {
      const l = (k + 3) % 4, n = (k + 1) % 4, t = nrm([C[n][0] - C[k][0], 0, C[n][2] - C[k][2]]);
      /* the corners in order, and the face on the other side of the edge that starts at each */
      faces.push({ n: N[k], t, v: [C[k], C[n], top], o: [D, N[n], N[l]], vn: [nrm([N[k][0] + D[0] + N[l][0], N[k][1] + D[1] + N[l][1], N[k][2] + D[2] + N[l][2]]), nrm([N[k][0] + N[n][0], N[k][1] + D[1] + N[n][1], N[k][2] + N[n][2]]), [0, 1, 0]],
        uv: p => [(p[0] * t[0] + p[2] * t[2]) / (2 * b) + .5, p[1] / H * L / (2 * b)] });
    }
    faces.push({ n: D, t: [1, 0, 0], v: [C[0], C[3], C[2], C[1]], o: [N[3], N[2], N[1], N[0]], vn: [0, 3, 2, 1].map(k => nrm([N[k][0] + N[(k + 3) % 4][0], N[k][1] + N[(k + 3) % 4][1] - 1, N[k][2] + N[(k + 3) % 4][2]])), uv: p => [p[0] / (2 * b) + .5, p[2] / (2 * b) + .5] });
    for (const f of faces) {
      const put = (p, n) => {
        const q = add(p, n, r), k = f.t[0] * n[0] + f.t[1] * n[1] + f.t[2] * n[2];
        return A.v(q, n, nrm([f.t[0] - n[0] * k, f.t[1] - n[1] * k, f.t[2] - n[2] * k]), f.uv(q), f.n === D ? -1 : 1);
      };
      const m = f.v.length, mid = f.o.map(o => mixN(f.n, o, .5)), mids = f.v.map(p => put(p, f.n));
      A.idx.push(mids[0], mids[1], mids[2]);
      if (m === 4)
        A.idx.push(mids[0], mids[2], mids[3]);
      for (let i = 0; i < m; i++) {
        const j = (i + 1) % m, h = (i + m - 1) % m;
        let a0 = mids[i], a1 = mids[j];
        for (let s = 1; s <= K; s++) {
          const n = mixN(f.n, mid[i], s / K), b0 = put(f.v[i], n), b1 = put(f.v[j], n);
          A.quad(a0, b0, b1, a1);
          a0 = b0;
          a1 = b1;
        }
        /* the corner: from the face's own direction towards the corner's */
        const g = [];
        for (let y = 0; y <= K; y++)
          for (let x = 0; x <= K; x++)
            g.push(put(f.v[i], mixN(mixN(f.n, mid[h], x / K), mixN(mid[i], f.vn[i], x / K), y / K)));
        for (let y = 0; y < K; y++)
          for (let x = 0; x < K; x++) {
            const q = y * (K + 1) + x;
            A.quad(g[q], g[q + 1], g[q + K + 2], g[q + K + 1]);
          }
      }
    }
    return this._done('pyramid', A, { size: [2 * b, 2 * b], base: [2 * b, 2 * b], near: 1.4 });
  },
  /* detail 3 is finer still, for a round outline when the shape fills the screen (Finish: rounder outline). round: rounded edges on the pyramid */
  make(id, detail = 1, round = false) {
    id = this.idOf(id);
    detail = Math.max(0, Math.min(3, detail | 0));
    if (id === 'pyramid' && round)
      return this.pyramidRound(detail);
    return id === 'torus' ? this.torus(detail) : id === 'cube' ? this.cube(detail) : id === 'pyramid' ? this.pyramid() : id === 'plane' ? this.plane(detail) : this.sphere(detail);
  },
  /* how many times something `tile` metres across repeats over the shape (or: `raw` repeats, made to fit): a whole number (a multiple of `mult`)
     wherever the surface meets itself */
  repeats(g, tile, mult = [1, 1], raw = null) {
    raw = raw || [0, 1].map(k => g.size[k] / Math.max(tile[k], 1e-4));
    const out = raw.map((n, k) => g.wrap[k] ? Math.max(mult[k] || 1, Math.round(n / (mult[k] || 1)) * (mult[k] || 1)) : n);
    /* where only one way round is closed (a sphere), the other way is stretched by the same amount, so the tiles stay square */
    for (let k = 0; k < 2; k++)
      if (!g.wrap[k] && g.wrap[1 - k])
        out[k] = raw[k] * out[1 - k] / raw[1 - k];
    return out;
  },
  pack(g) {
    const V = new Float32Array(g.verts * 12);
    for (let i = 0; i < g.verts; i++) {
      V.set(g.pos.subarray(i * 3, i * 3 + 3), i * 12);
      V.set(g.nrm.subarray(i * 3, i * 3 + 3), i * 12 + 3);
      V.set(g.uv.subarray(i * 2, i * 2 + 2), i * 12 + 6);
      V.set(g.tan.subarray(i * 4, i * 4 + 4), i * 12 + 8);
    }
    return V;
  },
  upload(gl, g) {
    const vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    gl.bufferData(gl.ARRAY_BUFFER, this.pack(g), gl.STATIC_DRAW);
    [[0, 3, 0], [1, 3, 12], [2, 2, 24], [3, 4, 32]].forEach(([loc, size, off]) => {
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 48, off);
    });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, g.idx, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    const type = g.idx instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, count = g.idx.length;
    return { vao, count, type, geo: g,
      draw() {
        gl.bindVertexArray(vao);
        gl.drawElements(gl.TRIANGLES, count, type, 0);
      },
      dispose() {
        gl.deleteVertexArray(vao);
        gl.deleteBuffer(vb);
        gl.deleteBuffer(ib);
      } };
  }
};
