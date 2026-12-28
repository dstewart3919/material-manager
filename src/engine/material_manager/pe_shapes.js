/* =====================================================================
   Predator Engine · material manager · the shape tool (material_manager/pe_shapes.js): PE_SHAPES. v220.
   Eleven shapes to put a material on: sphere, torus, square (a cube with slightly rounded edges), pyramid, plane, cylinder, vase, a cloth hanging over
   a ball, a knot, a cone and a cut gem. seg: segments round, for shapes that are round; sym: looks the same however it is turned; prof: the outline [radius, height] of a turned shape;
   faces: the first vertex of each part that has texture coordinates of its own (their 0..1 squares lie on top of each other).
   Every shape comes with what a material needs to be judged: positions, normals, texture coordinates and tangents (the direction the texture's
   u runs in, for brushed metal, weaves and normal maps), all about the same size (they fit a ball of radius 1.2) and sitting on the floor (y = 0).
   No system in here and nothing runs at load: plain numbers, so the engine, a tool or a worker thread can use it.
   PE_SHAPES.ids / names                 the shapes, in menu order
   PE_SHAPES.make(id, detail, round)     {id, pos, nrm, uv, tan, idx, verts, tris, size:[u,v], wrap:[u,v], base:[u,v], near, centre:[x,y,z], radius, twoSided}; detail 0 low, 1 medium, 2 high, 3 finest;
                                         round: slightly rounded edges on the cube and the pyramid. PE_SHAPES.dense: the vase and the cloth with as many triangles as before v219
   PE_SHAPES.pack(geo)                   one Float32Array, 12 numbers a vertex: position 3, normal 3, uv 2, tangent 4 (w = which way the bitangent points)
   PE_SHAPES.upload(gl, geo)             a vertex array for WebGL2 (locations 0 position, 1 normal, 2 uv, 3 tangent): {vao, count, type, draw(), dispose()}
   size is how many metres the texture coordinates 0..1 span along u and v, so a tile of a known size can be laid without stretching; wrap says along which of
   the two the surface meets itself (round a sphere, both ways round a torus): there a texture must repeat a whole number of times or a seam shows
   (PE_SHAPES.repeats does that sum). base is how many times a flat pattern repeats along u and v at pattern size 1. near is the closest the camera may come to the centre without entering the shape.
   ===================================================================== */
const PE_SHAPES = {
  ids: ['sphere', 'torus', 'cube', 'pyramid', 'plane', 'cylinder', 'vase', 'cloth', 'knot', 'cone', 'gem'],
  names: ['Sphere', 'Torus', 'Square (cube)', 'Pyramid', 'Plane', 'Cylinder', 'Vase', 'Cloth', 'Knot', 'Cone', 'Gem (cut)'],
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
      idx: n > 65535 ? new Uint32Array(A.idx) : new Uint16Array(A.idx), verts: n, tris: A.idx.length / 3, centre, radius: r, size: [1, 1], wrap: [false, false], base: [1, 1], near: r + .2, twoSided: false, seg: 0, sym: false, prof: null, faces: null, ...extra };
  },
  sphere(detail = 1) {
    const nu = [32, 64, 128, 256][detail], nv = nu / 2, A = this._acc(), R = 1;
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const th = j / nv * Math.PI, ph = i / nu * Math.PI * 2, st = Math.sin(th), n = [st * Math.cos(ph), Math.cos(th), st * Math.sin(ph)];
        A.v([n[0] * R, n[1] * R, n[2] * R], n, [Math.sin(ph), 0, -Math.cos(ph)], [1 - i / nu, 1 - j / nv]);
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
    return this._done('cube', A, { size: [2 * h, 2 * h], base: [2 * h, 2 * h], near: 1.32, faces: [0, 1, 2, 3, 4, 5].map(k => k * (n + 1) * (n + 1)) });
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
    return this._done('pyramid', A, { size: [2 * b, 2 * b], base: [2 * b, 2 * b], near: 1.4, faces: [0, 3, 6, 9, 12] });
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
    const starts = [];
    for (const f of faces) {
      starts.push(A.pos.length / 3);
      const put = (p, n) => {
        const q = add(p, n, r), k = f.t[0] * n[0] + f.t[1] * n[1] + f.t[2] * n[2];
        return A.v(q, n, nrm([f.t[0] - n[0] * k, f.t[1] - n[1] * k, f.t[2] - n[2] * k]), f.uv(q));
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
    return this._done('pyramid', A, { size: [2 * b, 2 * b], base: [2 * b, 2 * b], near: 1.4, faces: starts });
  },
  /* a turned shape: an outline of [radius, height] points spun round the upright axis. u runs round, v along the outline */
  _lathe(A, prof, nu) {
    const n = prof.length, at = A.pos.length / 3, len = [0];
    for (let j = 1; j < n; j++)
      len.push(len[j - 1] + Math.hypot(prof[j][0] - prof[j - 1][0], prof[j][1] - prof[j - 1][1]));
    for (let j = 0; j < n; j++) {
      const p = prof[Math.max(0, j - 1)], q = prof[Math.min(n - 1, j + 1)], dr = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dr, dy) || 1, nr = prof[j][2] != null ? prof[j][2] : dy / l, ny = prof[j][3] != null ? prof[j][3] : -dr / l;
      for (let i = 0; i <= nu; i++) {
        const a = i / nu * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        A.v([prof[j][0] * c, prof[j][1], prof[j][0] * s], [nr * c, ny, nr * s], [s, 0, -c], [1 - i / nu, len[j] / len[n - 1]]);
      }
    }
    for (let j = 0; j < n - 1; j++)
      for (let i = 0; i < nu; i++) {
        const a = at + j * (nu + 1) + i, b = a + nu + 1;
        A.idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
    return len[n - 1];
  },
  /* a tin with softly rounded rims; the two ends are flat discs with their own texture coordinates, so nothing pinches */
  cylinder(detail = 1) {
    const nu = [32, 96, 160, 256][detail], A = this._acc(), R = .74, H = 1.6, b = .05, K = [3, 5, 7, 8][detail], prof = [];
    for (let k = 0; k <= K; k++) {
      const a = k / K * Math.PI / 2, s = Math.sin(a), c = Math.cos(a);
      prof.push([R - b + b * s, b - b * c, s, -c]);
    }
    for (let k = 0; k <= K; k++) {
      const a = k / K * Math.PI / 2, s = Math.sin(a), c = Math.cos(a);
      prof.push([R - b + b * c, H - b + b * s, c, s]);
    }
    const L = this._lathe(A, prof, nu), U = 2 * Math.PI * R, faces = [0];
    for (const up of [1, -1]) {
      faces.push(A.pos.length / 3);
      const y = up > 0 ? H : 0, r = R - b, mid = A.v([0, y, 0], [0, up, 0], [1, 0, 0], [.5, .5]);
      for (let i = 0; i <= nu; i++) {
        const a = i / nu * Math.PI * 2, x = r * Math.cos(a), z = r * Math.sin(a), k = A.v([x, y, z], [0, up, 0], [1, 0, 0], [x / U + .5, -up * z / L + .5]);
        if (i)
          A.idx.push(...(up > 0 ? [mid, k, k - 1] : [mid, k - 1, k]));
      }
    }
    return this._done('cylinder', A, { size: [U, L], wrap: [true, false], base: [U, L], near: 1.32, seg: nu, sym: true, faces, prof: [[0, 0], ...prof.map(p => [p[0], p[1]]), [0, H]] });
  },
  /* a thrown pot, open at the top: belly, neck, a rolled lip and the inside wall, so a material shows on hollow and bulging curves at once */
  vase(detail = 1) {
    const nu = [32, 96, 160, 256][detail], n = this.dense ? [4, 7, 12, 16][detail] : 16, tol = this.dense ? 0 : [.004, .0008, .0004, .0002][detail], A = this._acc(), P = [[0, 0], [.2, 0], [.42, .005], [.53, .05], [.7, .32], [.8, .66], [.74, 1.02], [.52, 1.34], [.37, 1.55], [.36, 1.72], [.46, 1.88], [.485, 1.905], [.48, 1.93], [.455, 1.925], [.42, 1.89], [.31, 1.72], [.32, 1.55], [.47, 1.33], [.68, 1.0], [.74, .66], [.64, .34], [.46, .1], [.2, .06], [0, .06]];
    let prof = [];
    const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    for (let i = 0; i < P.length - 1; i++)
      for (let k = 0; k < n; k++) {
        const q = [i - 1, i, i + 1, i + 2].map(j => P[Math.max(0, Math.min(P.length - 1, j))]), t = k / n;
        prof.push([Math.max(0, cr(q[0][0], q[1][0], q[2][0], q[3][0], t)), Math.max(0, cr(q[0][1], q[1][1], q[2][1], q[3][1], t))]);
      }
    prof.push(P[P.length - 1]);
    if (tol) {
      /* points are kept where the outline bends and dropped where it is nearly straight; each keeps the direction the full outline has there */
      const m = prof.length - 1, dir = prof.map((p, i) => {
        const a = prof[Math.max(0, i - 1)], b = prof[Math.min(m, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
      }), keep = new Set([0, m]), cut = (i, j) => {
        let w = 0, k = -1;
        const dx = prof[j][0] - prof[i][0], dy = prof[j][1] - prof[i][1], l = Math.hypot(dx, dy) || 1;
        for (let q = i + 1; q < j; q++) {
          const e = Math.abs((prof[q][0] - prof[i][0]) * dy - (prof[q][1] - prof[i][1]) * dx) / l;
          if (e > w) {
            w = e;
            k = q;
          }
        }
        if (k > 0 && (w > tol || l > .3)) {
          keep.add(k);
          cut(i, k);
          cut(k, j);
        }
      };
      cut(0, m);
      prof = prof.map((p, i) => [p[0], p[1], ...dir[i]]).filter((p, i) => keep.has(i));
    }
    prof[0].splice(2, 2, 0, -1);
    prof[prof.length - 1].splice(2, 2, 0, 1);
    const L = this._lathe(A, prof, nu);
    return this._done('vase', A, { size: [2 * Math.PI * .7, L], wrap: [true, false], base: [4, 4], near: 1.4, seg: nu, sym: true, prof: P });
  },
  /* a round cloth thrown over a ball: smooth on top, falling in folds that deepen towards the hem. Flat texture coordinates, so a weave runs straight
     across it as it does on real cloth. Both sides are drawn */
  /* true: the vase and the cloth as they were made before v219 (more points; every direction worked out from scratch) */
  dense: false,
  cloth(detail = 1) {
    const nu = [64, 144, 224, 320][detail], nr = [16, 36, 56, 80][detail], A = this._acc(), a = .66, S = 1.75, sm = (x, p, q) => {
      const t = Math.max(0, Math.min(1, (x - p) / (q - p)));
      return t * t * (3 - 2 * t);
    };
    const bend = 1.38, at = (s, th) => {
      const f = Math.min(s / a, bend), over = Math.max(0, s - bend * a), k = sm(s, .55, S), w = 7 * th + .55 * Math.sin(2 * th + 1) + .3 * Math.sin(3 * th);
      const r0 = a * Math.sin(f) + over * (.13 + .12 * k), y = a * Math.cos(f) - over * .985, r = r0 + .15 * k * k * (Math.cos(w) + .35 * Math.cos(2 * w + 1.2 * k)) + .05 * k * Math.sin(2 * th + .4);
      return [r * Math.cos(th), y + .03 * k * Math.cos(w), r * Math.sin(th)];
    };
    if (!this.dense) {
      /* the points first, then each direction from its neighbours on the grid */
      const G = new Float64Array((nr + 1) * nu * 3), g = (j, i) => (j * nu + (i + nu) % nu) * 3, e = 2 * Math.PI / nu;
      for (let j = 0; j <= nr; j++)
        for (let i = 0; i < nu; i++)
          G.set(at(Math.max(j / nr, 1e-4) * S, i * e), g(j, i));
      for (let j = 0; j <= nr; j++) {
        const s = Math.max(j / nr, 1e-4) * S, j0 = Math.max(0, j - 1), j1 = Math.min(nr, j + 1), ds = (j1 - j0) * S / nr;
        for (let i = 0; i <= nu; i++) {
          const c = Math.cos(i * e), sn = Math.sin(i * e), p = g(j, i), a = g(j0, i), b = g(j1, i), q0 = g(j, i - 1), q1 = g(j, i + 1), Ps = [0, 1, 2].map(k => (G[b + k] - G[a + k]) / ds), Pt = [0, 1, 2].map(k => (G[q1 + k] - G[q0 + k]) / (2 * Math.sin(e)) / s);
          let N = j ? [Ps[2] * Pt[1] - Ps[1] * Pt[2], Ps[0] * Pt[2] - Ps[2] * Pt[0], Ps[1] * Pt[0] - Ps[0] * Pt[1]] : [0, 1, 0], l = Math.hypot(N[0], N[1], N[2]);
          N = N.map(v => v / l);
          let T = j ? Ps.map((v, k) => c * v - sn * Pt[k]) : [1, 0, 0];
          const d = T[0] * N[0] + T[1] * N[1] + T[2] * N[2];
          T = T.map((v, k) => v - N[k] * d);
          l = Math.hypot(T[0], T[1], T[2]);
          A.v([G[p], G[p + 1], G[p + 2]], N, [-T[0] / l, -T[1] / l, -T[2] / l], [.5 - s * c / (2 * S), .5 + s * sn / (2 * S)]);
        }
      }
    }
    for (let j = 0; this.dense && j <= nr; j++)
      for (let i = 0; i <= nu; i++) {
        const s = Math.max(j / nr, 1e-4) * S, th = i / nu * Math.PI * 2, c = Math.cos(th), sn = Math.sin(th), e = 2e-3, p = at(s, th), p1 = at(s + e, th), p0 = at(Math.max(s - e, 0), th), q1 = at(s, th + e), q0 = at(s, th - e);
        const ds = Math.min(e, s) + e, Ps = p1.map((v, k) => (v - p0[k]) / ds), Pt = q1.map((v, k) => (v - q0[k]) / (2 * e) / Math.max(s, 1e-4));
        let N = j ? [Ps[2] * Pt[1] - Ps[1] * Pt[2], Ps[0] * Pt[2] - Ps[2] * Pt[0], Ps[1] * Pt[0] - Ps[0] * Pt[1]] : [0, 1, 0];
        let l = Math.hypot(...N);
        N = N.map(v => v / l);
        let T = j ? Ps.map((v, k) => c * v - sn * Pt[k]) : [1, 0, 0];
        const d = T[0] * N[0] + T[1] * N[1] + T[2] * N[2];
        T = T.map((v, k) => v - N[k] * d);
        l = Math.hypot(...T);
        A.v(p, N, T.map(v => -v / l), [.5 - s * c / (2 * S), .5 + s * sn / (2 * S)]);
      }
    for (let j = 0; j < nr; j++)
      for (let i = 0; i < nu; i++) {
        const p = j * (nu + 1) + i, q = p + nu + 1;
        A.idx.push(p, p + 1, q, p + 1, q + 1, q);
      }
    const prof = [];
    for (let k = 0; k <= 14; k++) {
      const p = at(k / 14 * S, 1.1);
      prof.push([Math.hypot(p[0], p[2]), p[1] - at(S, 1.1)[1]]);
    }
    return this._done('cloth', A, { size: [2 * S, 2 * S], base: [2 * S, 2 * S], near: 1.35, twoSided: true, seg: nu, prof });
  },
  /* a tube tied in a trefoil knot, standing up. u runs along it by true length, v round it; both ways it meets itself */
  knot(detail = 1) {
    const nu = [96, 200, 320, 480][detail], nv = [12, 24, 40, 64][detail], A = this._acc(), R = .66, r = .215, T2 = Math.PI * 2, P = [], D = [];
    const at = u => {
      const c = 2 + Math.cos(1.5 * u);
      return [R * c * .5 * Math.cos(u), R * c * .5 * Math.sin(u), R * Math.sin(1.5 * u) * .5];
    }, crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], nz = v => {
      const l = Math.hypot(v[0], v[1], v[2]);
      return v.map(x => x / l);
    };
    let len = 0;
    const L = [0];
    for (let i = 0; i <= nu; i++) {
      const u = i / nu * 2 * T2, a = at(u - 1e-4), b = at(u + 1e-4);
      P.push(at(u));
      D.push(nz(b.map((x, k) => x - a[k])));
      if (i)
        L.push(len += Math.hypot(...P[i].map((x, k) => x - P[i - 1][k])));
    }
    /* a direction carried along the tube without twisting; what is left over at the end is spread along the whole length */
    let e = nz(crs(D[0], [0, 0, 1]));
    const E = [e];
    for (let i = 1; i <= nu; i++) {
      const k = dot(e, D[i]);
      E.push(e = nz(e.map((x, j) => x - D[i][j] * k)));
    }
    const off = Math.atan2(dot(crs(E[nu], E[0]), D[0]), dot(E[nu], E[0]));
    for (let i = 0; i <= nu; i++) {
      const w = off * L[i] / len, e1 = E[i], s0 = crs(D[i], e1), a = e1.map((x, k) => x * Math.cos(w) + s0[k] * Math.sin(w)), b = crs(a, D[i]);
      for (let j = 0; j <= nv; j++) {
        const v = j / nv * T2, c = Math.cos(v), s = Math.sin(v), n = a.map((x, k) => x * c + b[k] * s);
        A.v(P[i].map((x, k) => x + n[k] * r), n, D[i], [L[i] / len, j / nv]);
      }
    }
    for (let i = 0; i < nu; i++)
      for (let j = 0; j < nv; j++) {
        const p = i * (nv + 1) + j, q = p + nv + 1;
        A.quad(p, q, q + 1, p + 1);
      }
    return this._done('knot', A, { size: [len, T2 * r], wrap: [true, true], base: [Math.round(len), 1], near: 1.42 });
  },
  /* a cone with a soft rim and a soft tip */
  cone(detail = 1) {
    const nu = [32, 96, 160, 256][detail], A = this._acc(), K = [3, 5, 7, 8][detail], nx = .889, ny = .458, th = Math.atan2(ny, nx), b = .05, rc = .85, rt = .06, yt = (rc * nx + b * ny + b - rt) / ny, prof = [];
    for (let k = 0; k <= K; k++) {
      const a = -Math.PI / 2 + k / K * (th + Math.PI / 2), c = Math.cos(a), s = Math.sin(a);
      prof.push([rc + b * c, b + b * s, c, s]);
    }
    for (let k = 1; k < 8; k++) {
      const f = k / 8, p = prof[K];
      prof.push([p[0] + (rt * nx - p[0]) * f, p[1] + (yt + rt * ny - p[1]) * f, nx, ny]);
    }
    for (let k = 0; k <= K; k++) {
      const a = th + k / K * (Math.PI / 2 - th), c = k === K ? 0 : Math.cos(a), s = Math.sin(a);
      prof.push([rt * c, yt + rt * s, c, s]);
    }
    const L = this._lathe(A, prof, nu), U = Math.PI * .95, m = A.pos.length / 3, mid = A.v([0, 0, 0], [0, -1, 0], [1, 0, 0], [.5, .5]);
    for (let i = 0; i <= nu; i++) {
      const a = i / nu * Math.PI * 2, x = rc * Math.cos(a), z = rc * Math.sin(a), k = A.v([x, 0, z], [0, -1, 0], [1, 0, 0], [x / U + .5, z / L + .5]);
      if (i)
        A.idx.push(mid, k - 1, k);
    }
    return this._done('cone', A, { size: [U, L], wrap: [true, false], base: [Math.round(U), Math.round(U) * L / U], near: 1.35, seg: nu, sym: true, faces: [0, m], prof: [[0, 0], ...prof.map(p => [p[0], p[1]])] });
  },
  /* a cut stone standing on its point: a table, sixteen crown facets, a thin girdle and eight long facets below. Every facet is flat and laid in metres */
  gem() {
    const A = this._acc(), n = 8, ring = (r, y, o) => Array.from({ length: n }, (_, k) => [r * Math.cos((k + o) * Math.PI * 2 / n), y, r * Math.sin((k + o) * Math.PI * 2 / n)]), T = ring(.62, 1.5, 0), G = ring(1.04, 1.12, .5), H = ring(1.04, 1.06, .5), tip = [0, 0, 0], F = [T], starts = [], planes = [];
    for (let k = 0; k < n; k++) {
      const q = (k + 1) % n;
      F.push([T[k], T[q], G[k]], [G[k], T[q], G[q]], [G[k], G[q], H[q], H[k]], [H[k], H[q], tip]);
    }
    for (let f of F) {
      const c = [0, 1, 2].map(k => f.reduce((s, p) => s + p[k], 0) / f.length), a = f[1].map((x, k) => x - f[0][k]), b = f[2].map((x, k) => x - f[0][k]);
      let N = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
      const l = Math.hypot(...N), out = N[0] * c[0] + N[1] * (c[1] - 1) + N[2] * c[2] > 0 ? 1 : -1;
      N = N.map(x => x / l * out);
      if (out < 0)
        f = [...f].reverse();
      const hl = Math.hypot(N[0], N[2]), t = hl < .01 ? [1, 0, 0] : [N[2] / hl, 0, -N[0] / hl], v = [N[1] * t[2] - N[2] * t[1], N[2] * t[0] - N[0] * t[2], N[0] * t[1] - N[1] * t[0]], s0 = A.pos.length / 3;
      starts.push(s0);
      planes.push([...N, N[0] * c[0] + N[1] * c[1] + N[2] * c[2]]);
      for (const p of f) {
        const d = p.map((x, k) => x - c[k]);
        A.v(p, N, t, [.5 + (d[0] * t[0] + d[1] * t[1] + d[2] * t[2]) / 2, .5 + (d[0] * v[0] + d[1] * v[1] + d[2] * v[2]) / 2]);
      }
      for (let k = 2; k < f.length; k++)
        A.idx.push(s0, s0 + k - 1, s0 + k);
    }
    return this._done('gem', A, { size: [2, 2], base: [2, 2], near: 1.4, faces: starts, planes });
  },
  /* detail 3 is finer still, for a round outline when the shape fills the screen (Finish: rounder outline). round: rounded edges on the pyramid */
  make(id, detail = 1, round = false) {
    id = this.idOf(id);
    detail = Math.max(0, Math.min(3, detail | 0));
    if (id === 'pyramid' && round)
      return this.pyramidRound(detail);
    return id === 'torus' ? this.torus(detail) : id === 'cube' ? this.cube(detail) : id === 'pyramid' ? this.pyramid() : id === 'plane' ? this.plane(detail) : ['cylinder', 'vase', 'cloth', 'knot', 'cone', 'gem'].includes(id) ? this[id](detail) : this.sphere(detail);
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
