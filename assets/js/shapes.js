/* CADalogue 3D engine: procedural model previews, thumbnails, viewer and hero.
 * Every catalogue entry is drawn as a parametric three.js mesh, so the site
 * needs no image assets. Exposes window.CAD3D (null if three.js failed to load).
 */
(function () {
  'use strict';
  const T = window.THREE;
  if (!T) { window.CAD3D = null; return; }

  const PI = Math.PI, TAU = PI * 2;
  const UP = new T.Vector3(0, 1, 0);
  const REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TOUCH = !!window.matchMedia && window.matchMedia('(hover: none), (pointer: coarse)').matches;
  const LITE = TOUCH || (!!window.matchMedia && window.matchMedia('(max-width: 960px)').matches);
  const FLAT_SHAPES = ['dice', 'creature', 'planter', 'tiles', 'tower'];

  /* ---------- material with layer lines + print clipping ---------- */
  function makeMaterial(color, flat) {
    const mat = new T.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.05, side: T.DoubleSide, flatShading: !!flat });
    const u = { uLayer: { value: 1 }, uFreq: { value: 230 }, uClip: { value: 1e5 }, uGlow: { value: new T.Color('#ffd166') } };
    mat.userData.u = u;
    mat.onBeforeCompile = function (shader) {
      Object.assign(shader.uniforms, u);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying float vWY;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvWY = (modelMatrix * vec4(transformed, 1.0)).y;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uLayer;\nuniform float uFreq;\nuniform float uClip;\nuniform vec3 uGlow;\nvarying float vWY;')
        .replace('#include <color_fragment>', [
          '#include <color_fragment>',
          'if (vWY > uClip) discard;',
          'float ll = 0.5 + 0.5 * sin(vWY * uFreq);',
          'diffuseColor.rgb *= mix(1.0, 0.8 + 0.2 * ll, uLayer);'
        ].join('\n'))
        .replace('#include <emissivemap_fragment>', [
          '#include <emissivemap_fragment>',
          'totalEmissiveRadiance += uGlow * smoothstep(0.05, 0.0, abs(uClip - vWY)) * step(uClip, 50.0) * 2.0;'
        ].join('\n'));
    };
    return mat;
  }

  /* ---------- geometry helpers ---------- */
  function add(group, geom, mat, pos, rot, scl) {
    const m = new T.Mesh(geom, mat);
    if (pos) m.position.set(pos[0], pos[1], pos[2]);
    if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
    if (scl) m.scale.set(scl[0], scl[1], scl[2]);
    m.castShadow = true; m.receiveShadow = true;
    group.add(m);
    return m;
  }
  function extrudeFlat(shape, depth, bevel) {
    const b = bevel === undefined ? 0.015 : bevel;
    const g = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 28 });
    g.rotateX(-PI / 2);
    return g;
  }
  function extrudeUp(shape, depth, bevel) {
    const b = bevel === undefined ? 0.015 : bevel;
    const g = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 28 });
    g.translate(0, 0, -depth / 2);
    return g;
  }
  function circlePath(x, y, r) { const p = new T.Path(); p.absarc(x, y, r, 0, TAU, true); return p; }
  function roundedRect(w, h, r, cx, cy) {
    const s = new T.Shape(); const x = (cx || 0) - w / 2, y = (cy || 0) - h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }
  function polygon(n, r, rot) {
    const s = new T.Shape();
    for (let i = 0; i < n; i++) { const a = (rot || 0) + i / n * TAU; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    s.closePath(); return s;
  }
  function polyPath(n, r, rot) {
    const s = new T.Path();
    for (let i = 0; i < n; i++) { const a = (rot || 0) + i / n * TAU; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    s.closePath(); return s;
  }
  function toothRing(n, ro, ri, target, inward) {
    const step = TAU / n;
    for (let i = 0; i < n; i++) {
      const a0 = i * step;
      const pts = inward
        ? [[a0, ro], [a0 + step * 0.2, ri], [a0 + step * 0.5, ri], [a0 + step * 0.7, ro]]
        : [[a0, ri], [a0 + step * 0.2, ro], [a0 + step * 0.5, ro], [a0 + step * 0.7, ri]];
      pts.forEach(function (p, k) {
        const x = Math.cos(p[0]) * p[1], y = Math.sin(p[0]) * p[1];
        (i === 0 && k === 0) ? target.moveTo(x, y) : target.lineTo(x, y);
      });
    }
    target.closePath();
    return target;
  }
  function gearShape(n, module, bore, spokes) {
    const pr = module * n / 2;
    const s = toothRing(n, pr + module, pr - module * 1.25, new T.Shape(), false);
    if (bore) s.holes.push(circlePath(0, 0, bore));
    if (spokes && pr > 0.45) {
      const hr = (pr - module * 1.25 + bore) / 2, rr = Math.min((pr - bore) * 0.28, 0.2);
      for (let k = 0; k < spokes; k++) { const a = k / spokes * TAU; s.holes.push(circlePath(Math.cos(a) * hr, Math.sin(a) * hr, rr)); }
    }
    return s;
  }
  class Helix extends T.Curve {
    constructor(r, pitch, turns, rTop) { super(); this.r = r; this.pitch = pitch; this.turns = turns; this.rTop = rTop === undefined ? r : rTop; }
    getPoint(t, target) {
      const v = target || new T.Vector3(); const a = t * this.turns * TAU; const rr = this.r + (this.rTop - this.r) * t;
      return v.set(Math.cos(a) * rr, t * this.turns * this.pitch, Math.sin(a) * rr);
    }
  }
  function revolve(o) {
    const h = o.h || 2, segU = o.segU || 96, segV = o.segV || 48, lobes = o.lobes || 0, amp = o.amp || 0, twist = o.twist || 0;
    const pos = [], idx = [];
    for (let j = 0; j <= segV; j++) {
      const v = j / segV, y = v * h, rb = o.prof(v);
      for (let i = 0; i <= segU; i++) {
        const u = (i % segU) / segU * TAU;
        const r = rb * (1 + amp * Math.cos(lobes * (u + twist * v)));
        pos.push(Math.cos(u) * r, y, Math.sin(u) * r);
      }
    }
    for (let j = 0; j < segV; j++) for (let i = 0; i < segU; i++) {
      const a = j * (segU + 1) + i, b = a + segU + 1; idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
    if (o.base !== false) {
      const c = pos.length / 3; pos.push(0, 0, 0);
      for (let i = 0; i < segU; i++) idx.push(c, i, i + 1);
    }
    let g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    if (o.flat) g = g.toNonIndexed();
    g.computeVertexNormals();
    return g;
  }
  function strut(group, mat, a, b, rad, unitCyl) {
    const dir = new T.Vector3().subVectors(b, a); const len = dir.length();
    const m = new T.Mesh(unitCyl, mat);
    m.position.copy(a).addScaledVector(dir, 0.5);
    m.quaternion.setFromUnitVectors(UP, dir.normalize());
    m.scale.set(rad, len, rad);
    m.castShadow = true; group.add(m);
  }
  function jitter(geom, amt, seed) {
    const p = geom.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const k = Math.round(p.getX(i) * 97) * 73856093 ^ Math.round(p.getY(i) * 97) * 19349663 ^ Math.round(p.getZ(i) * 97) * 83492791 ^ seed;
      const r = window.CATALOG.rng(k)();
      const s = 1 + (r - 0.5) * amt;
      p.setXYZ(i, p.getX(i) * s, p.getY(i) * s, p.getZ(i) * s);
    }
    geom.computeVertexNormals();
    return geom;
  }

  /* ---------- shape generators: (group, mat, rng, opts) ---------- */
  const G = {
    gear(g, m, r, o) {
      const n = o.set || 3; let x = 0; let prevPr = 0;
      for (let i = 0; i < n; i++) {
        const teeth = [24, 14, 32, 18][i % 4] + Math.floor(r() * 4) * 2, mod = 0.075, pr = mod * teeth / 2;
        if (i) x += prevPr + pr;
        const z = i % 2 ? 0 : 0, layers = 4, depth = 0.32;
        for (let k = 0; k < layers; k++) {
          const geo = extrudeFlat(gearShape(teeth, mod, 0.12, i === 0 ? 5 : 4), depth / layers, 0.005);
          const tw = (k < layers / 2 ? k : layers - 1 - k) * 0.05 * (i % 2 ? -1 : 1);
          add(g, geo, m, [x, k * depth / layers, z], [0, tw + (i % 2 ? PI / teeth : 0), 0]);
        }
        add(g, new T.CylinderGeometry(0.2, 0.2, 0.12, 24), m, [x, depth + 0.06, z]);
        prevPr = pr;
      }
    },
    planetary(g, m) {
      const mod = 0.06, sun = 12, pl = 18, ringT = sun + 2 * pl, depth = 0.35;
      const R = mod * ringT / 2;
      const ring = new T.Shape(); ring.absarc(0, 0, R + 0.28, 0, TAU, false);
      ring.holes.push(toothRing(ringT, R + mod * 1.25, R - mod, new T.Path(), true));
      add(g, extrudeFlat(ring, depth), m, [0, 0, 0]);
      add(g, extrudeFlat(gearShape(sun, mod, 0.08), depth), m, [0, 0, 0]);
      const c = mod * (sun + pl) / 2;
      for (let k = 0; k < 3; k++) {
        const a = k / 3 * TAU;
        add(g, extrudeFlat(gearShape(pl, mod, 0.06, 3), depth), m, [Math.cos(a) * c, 0, Math.sin(a) * c], [0, a, 0]);
        add(g, new T.CylinderGeometry(0.06, 0.06, 0.25, 12), m, [Math.cos(a) * c, depth + 0.1, Math.sin(a) * c]);
      }
      const carrier = polygon(3, c + 0.18, PI / 6); carrier.holes.push(circlePath(0, 0, 0.09));
      add(g, extrudeFlat(carrier, 0.08, 0.03), m, [0, depth + 0.18, 0], [0, 0, 0]);
      add(g, new T.CylinderGeometry(0.12, 0.12, 0.4, 24), m, [0, depth + 0.45, 0]);
    },
    vase(g, m, r, o) {
      add(g, revolve({ h: 2.4, lobes: o.lobes || 6, amp: o.lobes > 12 ? 0.035 : 0.09, twist: o.twist === undefined ? 2 : o.twist,
        prof: v => 0.5 + 0.28 * Math.sin(v * PI * 1.15 + 0.25) - 0.1 * v + (v > 0.92 ? (v - 0.92) * 1.5 : 0), segU: 160, segV: 90 }), m);
    },
    planter(g, m, r, o) {
      const f = o.facets || 9;
      add(g, revolve({ h: 1.15, segU: f, segV: f > 20 ? 24 : 3, flat: f <= 20, prof: v => 0.62 + 0.3 * v + (f > 20 ? 0.04 * Math.sin(v * PI * 6) : 0) }), m, [0, 0.12, 0]);
      add(g, new T.CylinderGeometry(0.82, 0.72, 0.12, f > 20 ? 64 : f), m, [0, 0.06, 0]);
      if (o.tray || f > 20) add(g, new T.TorusGeometry(0.9, 0.04, 8, 64), m, [0, 0.1, 0], [PI / 2, 0, 0]);
    },
    lamp(g, m, r, o) {
      add(g, new T.CylinderGeometry(0.55, 0.65, 0.18, 48), m, [0, 0.09, 0]);
      add(g, new T.CylinderGeometry(0.05, 0.05, 0.6, 12), m, [0, 0.45, 0]);
      add(g, revolve({ h: 1.6, lobes: o.lobes || 12, amp: 0.13, twist: 2.6, base: false, segU: 180, segV: 80,
        prof: v => 0.18 + 0.8 * Math.sin(Math.min(1, v * 1.05) * PI * 0.92) * (1 - 0.25 * v) }), m, [0, 0.62, 0]);
    },
    organizer(g, m, r, o) {
      const cols = o.cols || 3, rows = o.rows || 2, cell = 0.62, w = 0.045, W = cols * cell, D = rows * cell;
      const H = [0.55, 0.7, 0.45]; const hh = H[Math.floor(r() * 3)];
      add(g, new T.BoxGeometry(W, 0.06, D), m, [0, 0.03, 0]);
      for (let c = 0; c <= cols; c++) add(g, new T.BoxGeometry(w, hh, D), m, [-W / 2 + c * cell, hh / 2, 0]);
      for (let k = 0; k <= rows; k++) add(g, new T.BoxGeometry(W, hh * (k === 0 || k === rows ? 1 : 0.8), w), m, [0, hh * (k === 0 || k === rows ? 0.5 : 0.4), -D / 2 + k * cell]);
      for (let c = 0; c < cols; c++) add(g, new T.BoxGeometry(cell * 0.5, 0.08, 0.02), m, [-W / 2 + (c + 0.5) * cell, hh - 0.1, D / 2 + 0.02]);
    },
    case(g, m, r, o) {
      const W = o.tall ? 1.0 : 1.5, D = o.tall ? 0.75 : 1.0, H = o.tall ? 1.45 : 0.5;
      add(g, extrudeFlat(roundedRect(W, D, 0.12), H * 0.72, 0.03), m, [0, 0, 0]);
      add(g, extrudeFlat(roundedRect(W, D, 0.12), H * 0.25, 0.03), m, [0, H * 0.76, 0]);
      const slots = o.tall ? 0 : 7;
      for (let i = 0; i < slots; i++) add(g, new T.BoxGeometry(0.05, 0.035, D * 0.55), m, [-W * 0.32 + i * W * 0.64 / (slots - 1), H + 0.03, 0]);
      if (!o.tall) { add(g, new T.CylinderGeometry(0.18, 0.18, 0.05, 32), m, [W * 0.25, H + 0.03, D * 0.15]); }
      else add(g, new T.BoxGeometry(W * 0.5, 0.05, 0.08), m, [0, H * 0.6, D / 2 + 0.03]);
    },
    honeycomb(g, m, r, o) {
      const R = 0.36, gap = 0.04, rings = o.rings || 2, cells = [];
      for (let q = -rings; q <= rings; q++) for (let s = Math.max(-rings, -q - rings); s <= Math.min(rings, -q + rings); s++) cells.push([q, s]);
      cells.forEach(function (c) {
        const x = (R + gap) * 1.5 * c[0], z = (R + gap) * Math.sqrt(3) * (c[1] + c[0] / 2);
        const sh = polygon(6, R, 0); sh.holes.push(polyPath(6, R * (o.flat ? 0.3 : 0.78), 0));
        const h = o.flat ? 0.08 : o.short ? 0.35 + r() * 0.1 : 0.25 + r() * 0.5;
        add(g, extrudeFlat(sh, h, 0.01), m, [x, 0, z]);
      });
      if (o.flat) add(g, extrudeFlat(polygon(6, R * 3.2 * (rings + 0.3) / 2), 0.04, 0.01), m, [0, -0.04, 0]);
    },
    stand(g, m, r, o) {
      const s = new T.Shape(); const a = o.angle || 0.3;
      const tx = -0.2 - Math.tan(a) * 1.4;
      [[-0.95, 0], [0.95, 0], [0.95, 0.34], [0.8, 0.34], [0.8, 0.14], [0.05, 0.14], [tx + 0.25, 1.55], [tx, 1.55], [-0.2, 0.22], [-0.95, 0.2]]
        .forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1]));
      s.closePath();
      add(g, extrudeUp(s, o.wide ? 2.2 : 1.2, 0.03), m);
      add(g, new T.BoxGeometry(0.22, 0.03, o.wide ? 2.0 : 0.3), m, [0.45, 0.155, 0]);
    },
    hook(g, m, r, o) {
      if (o.handle) {
        const c = new T.CatmullRomCurve3([[-1, 0, 0], [-0.95, 0.35, 0], [-0.6, 0.48, 0], [0.6, 0.48, 0], [0.95, 0.35, 0], [1, 0, 0]].map(p => new T.Vector3(p[0], p[1], p[2])));
        add(g, new T.TubeGeometry(c, 96, 0.09, 16, false), m);
        add(g, new T.CylinderGeometry(0.14, 0.14, 0.06, 24), m, [-1, 0.03, 0]);
        add(g, new T.CylinderGeometry(0.14, 0.14, 0.06, 24), m, [1, 0.03, 0]);
        return;
      }
      const n = o.doubled ? 2 : 1;
      for (let k = 0; k < n; k++) {
        const z = (k - (n - 1) / 2) * 0.7, s = k ? 0.75 : 1;
        const c = new T.CatmullRomCurve3([[0, 1.6, 0], [0, 0.5, 0], [0.05, 0.15, 0], [0.32, 0.02, 0], [0.62, 0.18, 0], [0.66, 0.52, 0]].map(p => new T.Vector3(p[0] * s, p[1] * s + 0.05, z)));
        add(g, new T.TubeGeometry(c, 96, 0.075, 14, false), m);
        add(g, new T.SphereGeometry(0.09, 16, 12), m, [0.66 * s, 0.52 * s + 0.05, z]);
        add(g, new T.BoxGeometry(0.1, 0.9 * s, 0.45), m, [-0.08, 1.2 * s, z]);
      }
    },
    clip(g, m, r, o) {
      const n = o.count || 4;
      if (n >= 6) add(g, extrudeFlat(roundedRect(n * 0.62 + 0.2, 0.9, 0.15), 0.35, 0.04), m, [0, 0, 0]);
      const base = n >= 6 ? 0.35 : 0;
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * 0.62;
        if (n < 6) add(g, new T.BoxGeometry(0.42, 0.1, 0.42), m, [x, 0.05, 0]);
        const t = new T.TorusGeometry(0.2, 0.065, 12, 48, TAU * 0.78);
        t.rotateZ(PI / 2 - 0.89 * TAU);
        add(g, t, m, [x, base + 0.1 + 0.2, 0], [0, PI / 2 * (n >= 6 ? 1 : 0), 0]);
      }
    },
    bolt(g, m) {
      function bolt(x, z, s) {
        add(g, new T.CylinderGeometry(0.36 * s, 0.36 * s, 0.25 * s, 6), m, [x, 0.125 * s, z]);
        add(g, new T.CylinderGeometry(0.17 * s, 0.17 * s, 1.3 * s, 24), m, [x, 0.25 * s + 0.65 * s, z]);
        add(g, new T.TubeGeometry(new Helix(0.175 * s, 0.1 * s, 12), 480, 0.03 * s, 6, false), m, [x, 0.3 * s, z]);
      }
      bolt(0, 0, 1); bolt(0.85, 0.35, 0.7);
      const nut = polygon(6, 0.36); nut.holes.push(circlePath(0, 0, 0.17));
      add(g, extrudeFlat(nut, 0.22, 0.01), m, [-0.75, 0, 0.4]);
      const washer = new T.Shape(); washer.absarc(0, 0, 0.34, 0, TAU); washer.holes.push(circlePath(0, 0, 0.17));
      add(g, extrudeFlat(washer, 0.05, 0.005), m, [-0.7, 0, -0.45]);
    },
    spring(g, m, r, o) {
      const coils = o.coils || 6;
      if (o.track) {
        add(g, new T.CylinderGeometry(0.12, 0.12, 2.2, 24), m, [0, 1.1, 0]);
        add(g, new T.TubeGeometry(new Helix(0.5, 0.65, coils), coils * 80, 0.05, 8, false), m, [0, 0.15, 0]);
        add(g, new T.TubeGeometry(new Helix(0.85, 0.65, coils), coils * 80, 0.05, 8, false), m, [0, 0.15, 0]);
        add(g, new T.CylinderGeometry(1, 1, 0.12, 48), m, [0, 0.06, 0]);
        for (let i = 0; i < coils * 10; i++) { const a = i / 10 * TAU, y = 0.15 + i / 10 * 0.65 - 0.04; add(g, new T.BoxGeometry(0.4, 0.03, 0.05), m, [Math.cos(a) * 0.68, y, Math.sin(a) * 0.68], [0, -a, 0]); }
        return;
      }
      if (o.cone) {
        add(g, new T.TubeGeometry(new Helix(0.8, 0.36, coils, 0.05), coils * 80, 0.06, 10, false), m, [0, 0.06, 0]);
        add(g, new T.CylinderGeometry(0.03, 0.03, 1.9, 8), m, [0, 0.95, 0]);
        add(g, new T.TorusGeometry(0.14, 0.035, 8, 32), m, [0, 2.0, 0]);
        return;
      }
      if (o.flat) {
        add(g, new T.BoxGeometry(1.6, 0.25, 0.3), m, [0, 0.125, 0]);
        for (let k = -1; k <= 1; k += 2) {
          const c = new T.CatmullRomCurve3([[0.3 * k, 0.25, 0], [0.75 * k, 0.6, 0], [0.55 * k, 1.1, 0], [0.75 * k, 1.6, 0], [0.25 * k, 1.9, 0]].map(p => new T.Vector3(p[0], p[1], p[2])));
          add(g, new T.TubeGeometry(c, 80, 0.07, 10, false), m, [0, 0, 0], [0, 0, 0], [1, 1, 3]);
          add(g, new T.BoxGeometry(0.12, 0.5, 0.3), m, [0.2 * k, 2.05, 0], [0, 0, -0.25 * k]);
        }
        return;
      }
      add(g, new T.CylinderGeometry(0.62, 0.62, 0.1, 48), m, [0, 0.05, 0]);
      add(g, new T.TubeGeometry(new Helix(0.5, 0.28, coils), coils * 80, 0.085, 12, false), m, [0, 0.12, 0]);
      add(g, new T.CylinderGeometry(0.62, 0.62, 0.1, 48), m, [0, 0.12 + coils * 0.28 + 0.06, 0]);
    },
    dragon(g, m, r, o) {
      const n = o.segments || 18;
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1), x = 1.9 - t * 3.8, z = Math.sin(t * PI * 2.2) * 0.55;
        const dx = -3.8, dz = Math.cos(t * PI * 2.2) * PI * 2.2 * 0.55, yaw = Math.atan2(-dz, dx) + PI;
        const s = o.spikes ? 0.27 - t * 0.17 : 0.2 - t * 0.12;
        const body = o.spikes ? new T.OctahedronGeometry(s, 0) : new T.SphereGeometry(s, 16, 10);
        add(g, body, m, [x, s * 0.75, z], [0, yaw, 0], [1.25, 0.75, 1]);
        if (o.spikes && i % 1 === 0) add(g, new T.ConeGeometry(s * 0.35, s * 0.9, 4), m, [x, s * 1.35, z], [0, yaw, 0.35]);
      }
      const hs = o.spikes ? 0.34 : 0.24;
      const head = new T.ConeGeometry(hs, hs * 2.6, o.spikes ? 4 : 16); head.rotateZ(PI / 2);
      add(g, head, m, [2.25, hs * 0.75, 0], [0, 0, 0], [1, 0.8, 1]);
      if (o.spikes) {
        add(g, new T.ConeGeometry(0.07, 0.45, 5), m, [2.0, 0.5, 0.14], [0, 0, 0.9]);
        add(g, new T.ConeGeometry(0.07, 0.45, 5), m, [2.0, 0.5, -0.14], [0, 0, 0.9]);
        for (let k = -1; k <= 1; k += 2) {
          const wing = new T.Shape(); wing.moveTo(0, 0); wing.lineTo(0.9, 0.2); wing.lineTo(0.6, 0.5); wing.lineTo(0.25, 0.9); wing.closePath();
          const wg = new T.ExtrudeGeometry(wing, { depth: 0.03, bevelEnabled: false });
          add(g, wg, m, [1.3, 0.3, 0.1 * k], [-0.9 * k + (k > 0 ? 0 : PI), 0, 0]);
        }
      }
    },
    chain(g, m) {
      const link = new T.Shape(); link.moveTo(-0.22, -0.16); link.lineTo(0.22, -0.16); link.lineTo(0.22, 0.16); link.lineTo(-0.22, 0.16); link.closePath();
      link.holes.push(polyPath(4, 0.2, PI / 4));
      const L = 0.3, R = 0.6, straight = 7;
      const place = (x, y, a) => add(g, new T.ExtrudeGeometry(link, { depth: L * 0.92, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 1 }).rotateY(PI / 2).translate(-L * 0.46, 0, 0), m, [x, y, 0], [0, 0, a]);
      for (let i = 0; i < straight; i++) place(-i * L, 0.17, 0);
      for (let i = 0; i < 4; i++) place(-i * L - L * 2, 0.17 + 2 * R, 0);
      for (let k = 1; k < 6; k++) { const a = k / 6 * PI; place(L * 0.5 + Math.sin(a) * R, 0.17 + R - Math.cos(a) * R, a); }
      add(g, new T.BoxGeometry(0.5, 0.06, 0.5), m, [-straight * L, 0.03, 0]);
    },
    dice(g, m, r) {
      const set = [new T.TetrahedronGeometry(0.45), new T.BoxGeometry(0.6, 0.6, 0.6), new T.OctahedronGeometry(0.45), new T.DodecahedronGeometry(0.45), new T.IcosahedronGeometry(0.5)];
      const lift = [0.2, 0.3, 0.33, 0.38, 0.42];
      set.forEach((geo, i) => {
        const a = (i / set.length) * PI * 1.2 - PI * 0.6, rad = 1.0;
        add(g, geo, m, [Math.sin(a) * rad, lift[i], -Math.cos(a) * rad * 0.6 + (i === 2 ? 0.55 : 0)], [r() * PI, r() * PI, r() * PI]);
      });
    },
    tiles(g, m, r) {
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) add(g, new T.BoxGeometry(0.47, 0.08 + r() * 0.03, 0.47), m, [(i - 1.5) * 0.5, 0.04, (j - 1.5) * 0.5]);
      for (let i = 0; i < 4; i++) {
        add(g, new T.BoxGeometry(0.47, 0.6 + r() * 0.12, 0.14), m, [(i - 1.5) * 0.5, 0.35, -1.07]);
        if (i !== 2) add(g, new T.BoxGeometry(0.14, 0.6 + r() * 0.12, 0.47), m, [-1.07, 0.35, (i - 1.5) * 0.5]);
      }
      add(g, new T.TorusGeometry(0.18, 0.05, 8, 24, PI), m, [-1.07, 0.5, 0.25], [0, PI / 2, 0]);
      for (let k = 0; k < 5; k++) add(g, new T.BoxGeometry(0.1, 0.06, 0.1), m, [r() * 1.4 - 0.5, 0.11, r() * 1.4 - 0.5], [0, r() * PI, 0]);
    },
    keycap(g, m) {
      const rows = [[1, 1, 1], [1, 1, 1], [2.2]];
      rows.forEach((row, j) => {
        let x = -0.9;
        row.forEach(w => {
          const geo = new T.CylinderGeometry(0.3, 0.4, 0.34 + (2 - j) * 0.05, 4, 1); geo.rotateY(PI / 4);
          const cx = x + w * 0.45 - 0.45;
          add(g, geo, m, [cx, 0.17 + (2 - j) * 0.025, (j - 1) * 0.66], [(j - 1) * -0.12, 0, 0], [w > 1 ? w * 0.96 : 1, 1, 1]);
          x += w * 0.6 + 0.0;
        });
      });
    },
    drone(g, m, r) {
      add(g, extrudeFlat(roundedRect(0.55, 0.9, 0.1), 0.06, 0.01), m, [0, 0.2, 0]);
      add(g, new T.BoxGeometry(0.36, 0.18, 0.36), m, [0, 0.35, 0]);
      add(g, new T.BoxGeometry(0.2, 0.18, 0.16), m, [0, 0.35, 0.36], [-0.3, 0, 0]);
      for (let k = 0; k < 4; k++) {
        const a = PI / 4 + k * PI / 2, L = 1.25;
        add(g, new T.BoxGeometry(0.14, 0.07, L), m, [Math.sin(a) * L / 2, 0.16, Math.cos(a) * L / 2], [0, a, 0]);
        const mx = Math.sin(a) * L, mz = Math.cos(a) * L;
        add(g, new T.CylinderGeometry(0.13, 0.13, 0.16, 24), m, [mx, 0.27, mz]);
        add(g, new T.BoxGeometry(0.95, 0.015, 0.09), m, [mx, 0.37, mz], [0.12, r() * PI, 0]);
        add(g, new T.CylinderGeometry(0.03, 0.03, 0.08, 12), m, [mx, 0.4, mz]);
      }
    },
    pulley(g, m, r, o) {
      const teeth = o.teeth === undefined ? 20 : o.teeth;
      if (!teeth) {
        add(g, revolve({ h: 1.0, prof: v => 0.62 - 0.3 * Math.sin(v * PI), segU: 64, segV: 40 }), m, [0, 0.4, 0]);
        add(g, new T.CylinderGeometry(0.66, 0.66, 0.06, 64), m, [0, 1.4, 0]);
        add(g, new T.CylinderGeometry(0.1, 0.1, 1.9, 16), m, [0, 0.95, 0]);
        add(g, new T.ConeGeometry(0.16, 0.4, 16), m, [0, 0.2, 0], [PI, 0, 0]);
        return;
      }
      add(g, new T.CylinderGeometry(0.7, 0.7, 0.07, 48), m, [0, 0.035, 0]);
      add(g, extrudeFlat(gearShape(teeth, 0.055, 0.12), 0.45, 0.004), m, [0, 0.07, 0]);
      add(g, new T.CylinderGeometry(0.7, 0.7, 0.07, 48), m, [0, 0.555, 0]);
      add(g, new T.CylinderGeometry(0.42, 0.42, 0.55, 48), m, [0, 0.86, 0]);
      add(g, new T.BoxGeometry(0.22, 0.22, 0.2), m, [0.42, 0.86, 0]);
    },
    spool(g, m) {
      const disc = new T.Shape(); disc.absarc(0, 0, 1, 0, TAU);
      disc.holes.push(circlePath(0, 0, 0.2));
      for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; disc.holes.push(circlePath(Math.cos(a) * 0.6, Math.sin(a) * 0.6, 0.18)); }
      add(g, extrudeUp(disc, 0.05, 0.01), m, [0, 1.2, -0.42]);
      add(g, extrudeUp(disc, 0.05, 0.01), m, [0, 1.2, 0.42]);
      add(g, new T.CylinderGeometry(0.75, 0.75, 0.8, 64, 1, true), m, [0, 1.2, 0], [PI / 2, 0, 0]);
      add(g, new T.CylinderGeometry(0.1, 0.1, 1.4, 16), m, [0, 1.2, 0], [PI / 2, 0, 0]);
      for (let k = -1; k <= 1; k += 2) {
        add(g, new T.BoxGeometry(0.2, 1.25, 0.12), m, [0, 0.6, 0.65 * k]);
        add(g, new T.TorusGeometry(0.15, 0.05, 10, 24), m, [0, 1.2, 0.65 * k]);
      }
      add(g, extrudeFlat(roundedRect(0.9, 1.6, 0.15), 0.1, 0.02), m, [0, 0, 0]);
    },
    duct(g, m) {
      const ring = new T.TorusGeometry(0.6, 0.15, 16, 64, TAU * 0.8); ring.rotateX(PI / 2); ring.rotateY(PI * 0.6);
      add(g, ring, m, [0, 0.2, 0]);
      add(g, extrudeUp(roundedRect(0.6, 0.9, 0.08), 0.42, 0.03), m, [0, 0.75, -0.65]);
      add(g, new T.BoxGeometry(0.42, 0.42, 0.06), m, [0, 1.15, -0.65]);
      for (let k = 0; k < 4; k++) { const a = PI / 2 + k * PI / 2 + PI / 4; add(g, new T.ConeGeometry(0.1, 0.26, 12), m, [Math.cos(a) * 0.48, 0.12, Math.sin(a) * 0.48], [0, 0, 0]); }
      add(g, new T.BoxGeometry(0.8, 0.1, 0.18), m, [0, 1.2, -0.9]);
    },
    bracket(g, m, r, o) {
      const T1 = 0.12;
      const hp = roundedRect(1.4, 1.0, 0.06, 0.7, 0); hp.holes.push(circlePath(0.55, -0.25, 0.08), circlePath(1.1, 0.25, 0.08));
      add(g, extrudeFlat(hp, T1, 0.01), m, [0, 0, 0]);
      const vp = roundedRect(1.0, 1.4, 0.06, 0, 0.7); vp.holes.push(circlePath(-0.25, 0.75, 0.08), circlePath(0.25, 1.15, 0.08));
      const vg = new T.ExtrudeGeometry(vp, { depth: T1, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 1, curveSegments: 24 }); vg.rotateY(PI / 2);
      add(g, vg, m, [0, 0, 0]);
      const gus = new T.Shape(); gus.moveTo(0, 0); gus.lineTo(1.05, 0); gus.lineTo(0, 1.05); gus.closePath();
      add(g, extrudeUp(gus, 0.1, 0.01), m, [T1, T1, 0]);
      if (o.jaw) {
        add(g, vg.clone(), m, [1.4, 0, 0]);
        add(g, new T.CylinderGeometry(0.08, 0.08, 1.8, 16), m, [0.7, 1.4, 0], [0, 0, PI / 2]);
        add(g, new T.TubeGeometry(new Helix(0.085, 0.07, 22), 600, 0.02, 5, false), m, [-0.1, 1.4, 0], [0, 0, -PI / 2]);
        add(g, new T.CylinderGeometry(0.2, 0.2, 0.12, 6), m, [-0.2, 1.4, 0], [0, 0, PI / 2]);
      }
    },
    knot(g, m, r, o) {
      const p = o.p || 2, q = o.q || 3;
      add(g, new T.TorusKnotGeometry(0.8, p === 2 ? 0.25 : 0.16, 360, 28, p, q), m, [0, 1.25, 0]);
      if (p === 3) add(g, extrudeFlat(roundedRect(2.0, 0.9, 0.15), 0.18, 0.04), m, [0, 0, 0]);
    },
    rocket(g, m, r, o) {
      const R = 0.24, fins = o.fins || 4;
      add(g, new T.CylinderGeometry(R, R, 1.9, 40), m, [0, 1.15, 0]);
      const pts = []; for (let i = 0; i <= 24; i++) { const t = i / 24; pts.push(new T.Vector2(R * Math.sqrt(Math.max(0, 1 - t * t)) + 0.0001, t * 0.85)); }
      add(g, new T.LatheGeometry(pts, 40), m, [0, 2.1, 0]);
      add(g, new T.CylinderGeometry(0.12, 0.15, 0.2, 24), m, [0, 0.1, 0]);
      for (let k = 0; k < fins; k++) {
        const s = new T.Shape(); s.moveTo(R - 0.02, 0.2); s.lineTo(R + 0.5, 0.2); s.lineTo(R + 0.42, 0.45); s.lineTo(R - 0.02, 0.95); s.closePath();
        const fg = new T.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1 });
        fg.translate(0, 0, -0.02); fg.rotateY(k / fins * TAU);
        add(g, fg, m, [0, 0, 0]);
      }
      add(g, new T.TorusGeometry(R + 0.005, 0.02, 8, 40), m, [0, 1.6, 0], [PI / 2, 0, 0]);
    },
    cube(g, m) {
      add(g, extrudeFlat(roundedRect(1.5, 1.5, 0.08), 1.5, 0.03), m, [0, 0, 0]);
      const bar = (pos, rot) => add(g, new T.BoxGeometry(0.1, 0.62, 0.04), m, pos, rot);
      bar([0, 0.75, 0.77], [0, 0, 0.6]); bar([0, 0.75, 0.77], [0, 0, -0.6]);
      bar([0.77, 0.86, 0], [0.55, PI / 2, 0]); bar([0.77, 0.86, 0], [-0.55, PI / 2, 0]); bar([0.77, 0.56, 0], [0, PI / 2, 0]);
      add(g, new T.BoxGeometry(0.5, 0.04, 0.1), m, [0, 1.55, -0.22]);
      add(g, new T.BoxGeometry(0.5, 0.04, 0.1), m, [0, 1.55, 0.22]);
      add(g, new T.BoxGeometry(0.62, 0.04, 0.1), m, [0, 1.55, 0], [0, 0.7, 0]);
    },
    torture(g, m) {
      add(g, extrudeFlat(roundedRect(3, 2, 0.1), 0.12, 0.02), m, [0, 0, 0]);
      for (let i = 0; i < 8; i++) add(g, new T.BoxGeometry(0.4, 0.1, 0.4), m, [-1.1 + i * 0.06, 0.17 + i * 0.1, -0.5]);
      add(g, new T.BoxGeometry(0.18, 0.7, 0.4), m, [-0.2, 0.47, 0.45]); add(g, new T.BoxGeometry(0.18, 0.7, 0.4), m, [0.9, 0.47, 0.45]);
      add(g, new T.BoxGeometry(1.28, 0.08, 0.4), m, [0.35, 0.86, 0.45]);
      [0.06, 0.1, 0.14, 0.2].forEach((rr, i) => add(g, new T.CylinderGeometry(rr, rr, 0.4 + i * 0.2, 24), m, [0.2 + i * 0.32, 0.32 + i * 0.1, -0.55]));
      add(g, new T.SphereGeometry(0.32, 32, 16, 0, TAU, 0, PI / 2), m, [-1.0, 0.12, 0.5]);
      add(g, new T.ConeGeometry(0.1, 0.8, 16), m, [1.25, 0.52, -0.55]); add(g, new T.ConeGeometry(0.1, 0.8, 16), m, [1.25, 0.52, 0.0]);
    },
    tower(g, m, r) {
      add(g, new T.CylinderGeometry(0.9, 1.0, 0.15, 10), m, [0, 0.075, 0]);
      add(g, new T.CylinderGeometry(0.58, 0.66, 1.8, 14), m, [0, 1.05, 0]);
      add(g, new T.CylinderGeometry(0.7, 0.7, 0.12, 14), m, [0, 1.95, 0]);
      for (let k = 0; k < 12; k++) {
        if (r() < 0.3) continue;
        const a = k / 12 * TAU, h = 0.12 + r() * 0.22;
        add(g, new T.BoxGeometry(0.22, h, 0.15), m, [Math.cos(a) * 0.63, 2.01 + h / 2, Math.sin(a) * 0.63], [0, -a, 0]);
      }
      add(g, new T.BoxGeometry(0.36, 0.55, 0.12), m, [0, 0.42, 0.63]);
      add(g, new T.BoxGeometry(0.14, 0.26, 0.1), m, [0.35, 1.3, 0.52], [0, 0.6, 0]);
      for (let k = 0; k < 7; k++) add(g, new T.BoxGeometry(0.15 + r() * 0.1, 0.1, 0.15), m, [r() * 1.6 - 0.8, 0.2, 0.75 + r() * 0.3], [r(), r() * PI, r()]);
    },
    creature(g, m, r, o, seed) {
      const body = jitter(new T.IcosahedronGeometry(0.7, 1), 0.18, seed);
      add(g, body, m, [0, 0.85, 0], [0, 0, 0], [1.35, 0.85, 0.9]);
      add(g, jitter(new T.IcosahedronGeometry(0.42, 0), 0.2, seed + 1), m, [1.0, 1.35, 0]);
      const snout = new T.ConeGeometry(0.2, o.ears ? 0.55 : 0.3, 5); snout.rotateZ(-PI / 2);
      add(g, snout, m, [1.48, 1.25, 0]);
      for (let k = -1; k <= 1; k += 2) {
        if (o.ears) add(g, new T.ConeGeometry(0.13, 0.42, 4), m, [0.95, 1.8, 0.2 * k], [0.2 * k, 0, 0]);
        else add(g, new T.IcosahedronGeometry(0.13, 0), m, [0.9, 1.7, 0.25 * k]);
        add(g, new T.CylinderGeometry(0.12, 0.1, 0.5, 5), m, [0.5, 0.25, 0.3 * k]);
        add(g, new T.CylinderGeometry(0.12, 0.1, 0.5, 5), m, [-0.5, 0.25, 0.3 * k]);
      }
      if (o.ears) { const tail = new T.ConeGeometry(0.28, 1.1, 6); tail.rotateZ(PI / 2 + 0.6); add(g, tail, m, [-1.2, 1.0, 0]); }
      else add(g, new T.IcosahedronGeometry(0.15, 0), m, [-0.95, 0.9, 0]);
    },
    fan(g, m, r, o) {
      const n = o.blades || 5;
      add(g, new T.CylinderGeometry(0.22, 0.26, 0.32, 32), m, [0, 0.5, 0]);
      add(g, new T.SphereGeometry(0.22, 24, 12, 0, TAU, 0, PI / 2), m, [0, 0.66, 0]);
      for (let k = 0; k < n; k++) {
        const a = k / n * TAU, blade = new T.Shape();
        blade.moveTo(0, -0.12); blade.quadraticCurveTo(0.6, -0.3, 1.0, -0.05); blade.quadraticCurveTo(0.9, 0.22, 0, 0.12); blade.closePath();
        const bg = new T.ExtrudeGeometry(blade, { depth: 0.03, bevelEnabled: false }); bg.rotateX(-PI / 2 + 0.45);
        bg.translate(0.18, 0, 0); bg.rotateY(a);
        add(g, bg, m, [0, 0.5, 0]);
      }
      if (o.ring) {
        add(g, new T.TorusGeometry(1.25, 0.05, 10, 80), m, [0, 0.5, 0], [PI / 2, 0, 0]);
        for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; strut(g, m, new T.Vector3(0, 0.5, 0), new T.Vector3(Math.cos(a) * 1.25, 0.5, Math.sin(a) * 1.25), 0.02, UNIT_CYL); }
        add(g, new T.BoxGeometry(0.2, 0.5, 0.2), m, [0, 0.0, -1.25]);
        add(g, new T.CylinderGeometry(0.6, 0.7, 0.12, 40), m, [0, -0.3, -1.25]);
      }
      else g.rotation.x = PI / 2.4; // stand a bare propeller up so its blades face the camera
    },
    lattice(g, m, r, o) {
      const detail = o.detail || 0;
      const geo = new T.IcosahedronGeometry(1, detail), p = geo.attributes.position;
      const verts = [], keys = new Map(), edges = new Set();
      const vid = i => { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(3)).join(','); if (!keys.has(k)) { keys.set(k, verts.length); verts.push(new T.Vector3(p.getX(i), p.getY(i) + 1.05, p.getZ(i))); } return keys.get(k); };
      for (let i = 0; i < p.count; i += 3) { const a = vid(i), b = vid(i + 1), c = vid(i + 2); [[a, b], [b, c], [c, a]].forEach(e => edges.add(Math.min(e[0], e[1]) + '_' + Math.max(e[0], e[1]))); }
      const rad = detail ? 0.035 : 0.06;
      edges.forEach(e => { const ab = e.split('_'); strut(g, m, verts[+ab[0]], verts[+ab[1]], rad, UNIT_CYL); });
      const node = new T.SphereGeometry(rad * 1.7, 12, 8);
      verts.forEach(v => add(g, node, m, [v.x, v.y, v.z]));
      if (!detail) add(g, new T.TorusGeometry(0.16, 0.04, 8, 24), m, [0, 2.2, 0]);
      geo.dispose();
    }
  };
  const UNIT_CYL = new T.CylinderGeometry(1, 1, 1, 8, 1);
  const SHAPES = Object.keys(G);

  /* ---------- build + normalise ---------- */
  function build(model, color) {
    const mat = makeMaterial(color || model.color, FLAT_SHAPES.includes(model.shape));
    const inner = new T.Group();
    const r = window.CATALOG.rng(model.seed || 7);
    (G[model.shape] || G.cube)(inner, mat, r, model.opts || {}, model.seed || 7);
    return normalise(inner, mat);
  }
  /* the angle at which an x × y footprint has most room on printer p's plate, and how many times bigger it could be */
  function bestTurn(x, y, p) {
    let best = { r: 0, a: 0 };
    for (let d = 0; d <= 180; d++) {
      const a = d * PI / 360, c = Math.cos(a), s = Math.sin(a), r = Math.min(p.w / (x * c + y * s), p.d / (x * s + y * c));
      if (r > best.r + 1e-9) best = { r, a };
    }
    return best;
  }
  /* centred on the plate, longest side 2.1 units */
  function normalise(inner, mat) {
    const box = new T.Box3().setFromObject(inner), size = box.getSize(new T.Vector3());
    const s = 2.1 / Math.max(size.x, size.y, size.z);
    inner.scale.setScalar(s);
    const b2 = new T.Box3().setFromObject(inner), c = b2.getCenter(new T.Vector3());
    inner.position.set(-c.x, -b2.min.y, -c.z);
    const outer = new T.Group(); outer.add(inner);
    outer.userData = { mat, height: b2.max.y - b2.min.y, radius: b2.getSize(new T.Vector3()).length() / 2 };
    return outer;
  }
  /* someone's own model: mesh = { pos: Float32Array (9 per triangle, mm, y up), nor: Int8Array } */
  function fromMesh(mesh, mat) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(mesh.pos, 3));
    g.setAttribute('normal', new T.BufferAttribute(mesh.nor, 3, true));
    const inner = new T.Group(); add(inner, g, mat);
    return normalise(inner, mat);
  }
  /* one of our shapes as the triangles an STL would hold: z up, longest side = longest mm (the viewer's example) */
  function toMesh(model, longest) {
    const obj = build(model), k = longest / 2.1, parts = [];
    obj.updateMatrixWorld(true);
    obj.traverse(o => { if (o.isMesh) { const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(o.matrixWorld); parts.push(g); } });
    const n = parts.reduce((a, g) => a + g.attributes.position.array.length, 0), pos = new Float32Array(n); let i = 0;
    parts.forEach(g => { const a = g.attributes.position.array; for (let j = 0; j < a.length; j += 3) { pos[i++] = a[j] * k; pos[i++] = -a[j + 2] * k; pos[i++] = a[j + 1] * k; } g.dispose(); });
    disposeObj(obj);
    return pos;
  }
  function disposeObj(obj) {
    const seen = new Set();
    obj.traverse(o => { if (o.geometry && o.geometry !== UNIT_CYL && !seen.has(o.geometry)) { seen.add(o.geometry); o.geometry.dispose(); } });
    if (obj.userData.mat) obj.userData.mat.dispose();
  }

  function lights(scene, shadows) {
    scene.add(new T.HemisphereLight(0xe8f0ff, 0x30283a, 1.15));
    const key = new T.DirectionalLight(0xffffff, 2.3); key.position.set(3, 6, 4);
    if (shadows) { key.castShadow = true; key.shadow.mapSize.set(1024, 1024); const c = key.shadow.camera; c.left = c.bottom = -3; c.right = c.top = 3; key.shadow.bias = -0.0005; key.shadow.radius = 4; }
    scene.add(key);
    const rim = new T.DirectionalLight(0x9db4ff, 1.4); rim.position.set(-4, 3, -3); scene.add(rim);
    const warm = new T.PointLight(0xff9e6b, 0.9, 12); warm.position.set(-2, 1, 3); scene.add(warm);
    return key;
  }
  function shadowTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    const t = new T.CanvasTexture(c); return t;
  }
  function frame(camera, obj, dir) {
    const h = obj.userData.height, R = Math.max(obj.userData.radius, 0.9);
    const target = new T.Vector3(0, h * 0.45, 0);
    const dist = R / Math.sin(camera.fov * PI / 360) * 1.02;
    camera.position.copy(target).addScaledVector(dir.clone().normalize(), dist);
    camera.lookAt(target);
    return { target, dist };
  }

  /* ---------- sharpness that adapts: start crisp, step down if the device can't keep up ---------- */
  function sharpness(renderer, resize) {
    let ratio = Math.min(window.devicePixelRatio || 1, LITE ? 1.75 : 2), n = 0, sum = 0, before = null, fixed = false;
    renderer.setPixelRatio(ratio);
    return function (ms) { // time since the previous drawn frame
      if (ms > 250) { n = sum = 0; return; } // was paused or in the background
      sum += ms;
      if (++n < 40) return;
      const avg = sum / n; n = sum = 0;
      if (fixed) return;
      const set = r => { ratio = r; renderer.setPixelRatio(r); resize(); };
      // less sharp but no faster: something else sets the pace (e.g. battery saver's 30 fps), so go back
      if (before && avg > before.avg * 0.9) { set(before.ratio); fixed = true; return; }
      before = null;
      if (avg > 24 && ratio > 0.8) { before = { avg, ratio }; set(Math.max(0.8, ratio * 0.78)); }
    };
  }

  /* ---------- thumbnails (one shared offscreen renderer) ---------- */
  let TR = null;
  function thumbCtx() {
    if (TR) return TR;
    const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1); renderer.setSize(560, 420, false);
    renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    const scene = new T.Scene(); lights(scene, false);
    const sh = new T.Mesh(new T.PlaneGeometry(3.6, 3.6), new T.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }));
    sh.rotation.x = -PI / 2; sh.position.y = 0.001; scene.add(sh);
    const camera = new T.PerspectiveCamera(30, 4 / 3, 0.1, 100);
    TR = { renderer, scene, camera };
    return TR;
  }
  function renderThumb(model) {
    const ctx = thumbCtx(); const obj = build(model);
    ctx.scene.add(obj);
    frame(ctx.camera, obj, new T.Vector3(1.25, 0.8, 1.6));
    ctx.renderer.render(ctx.scene, ctx.camera);
    const url = ctx.renderer.domElement.toDataURL('image/png');
    ctx.scene.remove(obj); disposeObj(obj);
    return url;
  }
  const cache = new Map(), queue = []; let busy = false;
  function thumb(model) {
    if (cache.has(model.id)) return cache.get(model.id);
    const p = new Promise(res => queue.push({ model, res }));
    cache.set(model.id, p); pump(); return p;
  }
  function pump() {
    if (busy) return; busy = true;
    requestAnimationFrame(function step() {
      const t0 = performance.now();
      while (queue.length && performance.now() - t0 < 14) {
        const job = queue.shift();
        try { job.res(renderThumb(job.model)); } catch (e) { console.error('thumb', job.model.id, e); job.res(null); }
      }
      if (queue.length) requestAnimationFrame(step); else busy = false;
    });
  }

  /* ---------- orbit controls (small, dependency-free) ---------- */
  function orbit(canvas, state, onChange) {
    let drag = null; const pts = new Map(); let pinch = 0;
    canvas.style.touchAction = TOUCH ? 'pan-y' : 'none'; // phones: swipe up/down still scrolls the page
    canvas.addEventListener('pointerdown', e => { pts.set(e.pointerId, e); canvas.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY }; state.idle = 0; state.vt = state.vp = 0; });
    canvas.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, e);
      if (pts.size === 2) { const [a, b] = [...pts.values()]; const d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pinch) state.dist = clamp(state.dist * pinch / d, state.min, state.max); pinch = d; return; }
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag = { x: e.clientX, y: e.clientY };
      state.vt = -dx * 0.008; state.vp = -dy * 0.008; state.theta += state.vt; state.phi = clamp(state.phi + state.vp, 0.12, PI / 2 - 0.02); onChange();
    });
    const end = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = 0; if (!pts.size) drag = null; };
    canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
    canvas.addEventListener('wheel', e => { e.preventDefault(); state.dist = clamp(state.dist * (1 + Math.sign(e.deltaY) * 0.08), state.min, state.max); state.idle = 0; }, { passive: false });
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* ---------- printer nozzle + build plate ---------- */
  function nozzle() {
    const g = new T.Group(); const metal = new T.MeshStandardMaterial({ color: 0xd9a441, metalness: 0.9, roughness: 0.25 });
    const tip = new T.Mesh(new T.ConeGeometry(0.06, 0.14, 16), metal); tip.rotation.x = PI; tip.position.y = 0.07; g.add(tip);
    const body = new T.Mesh(new T.CylinderGeometry(0.09, 0.09, 0.14, 6), metal); body.position.y = 0.2; g.add(body);
    const block = new T.Mesh(new T.BoxGeometry(0.3, 0.16, 0.24), new T.MeshStandardMaterial({ color: 0x4b5563, metalness: 0.6, roughness: 0.4 })); block.position.y = 0.35; g.add(block);
    const glow = new T.PointLight(0xffb347, 1.2, 1.2); glow.position.y = 0.02; g.add(glow);
    g.visible = false; return g;
  }
  function plate(dark) {
    const g = new T.Group();
    const base = new T.Mesh(new T.BoxGeometry(4.4, 0.06, 4.4), new T.MeshStandardMaterial({ color: dark ? 0x15171f : 0xdfe3ea, roughness: 0.85, metalness: 0.1 }));
    base.position.y = -0.031; base.receiveShadow = true; g.add(base);
    const grid = new T.GridHelper(4.2, 21, dark ? 0x3b3f52 : 0xb8bfcc, dark ? 0x252836 : 0xcfd4dd); grid.position.y = 0.001; g.add(grid);
    return g;
  }

  /* ---------- printer rig: the user's printer drawn to scale around the model ----------
     p = { w, d, h (mm), kind: 'box' | 'slinger' }, upm = scene units per mm. Simple, light frames
     (no downloaded printer CAD): bed with a 10 mm grid, build-volume outline, posts and a gantry. */
  function printerRig(p, upm, dark, fits) {
    const g = new T.Group();
    const W = p.w * upm, D = p.d * upm, H = p.h * upm, M = Math.max(W, D, H);
    const b = M * 0.022, pad = M * 0.07, t = M * 0.025;
    const metal = new T.MeshStandardMaterial({ color: dark ? 0x59607a : 0x9aa3b4, metalness: 0.15, roughness: 0.5 });
    const bedMat = new T.MeshStandardMaterial({ color: dark ? 0x171a22 : 0xdfe3ea, roughness: 0.8, metalness: 0.15 });
    const bed = new T.Mesh(new T.BoxGeometry(W + pad * 0.6, t, D + pad * 0.6), bedMat);
    bed.position.y = -t / 2 - 0.002; bed.receiveShadow = true; g.add(bed);
    // 10 mm grid on the printable area, every 50 mm brighter
    const minor = [], major = [];
    for (let x = 0; x <= p.w + 0.01; x += 10) (x % 50 ? minor : major).push(x * upm - W / 2, 0, -D / 2, x * upm - W / 2, 0, D / 2);
    for (let z = 0; z <= p.d + 0.01; z += 10) (z % 50 ? minor : major).push(-W / 2, 0, z * upm - D / 2, W / 2, 0, z * upm - D / 2);
    const lines = (arr, color, op) => { const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(arr, 3)); const l = new T.LineSegments(geo, new T.LineBasicMaterial({ color, transparent: true, opacity: op })); l.position.y = 0.002; return l; };
    g.add(lines(minor, dark ? 0x2a2e3c : 0xc3c9d4, 0.9), lines(major, dark ? 0x454b60 : 0xa3abba, 1));
    // build volume outline (red if the model doesn't fit)
    const vol = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(W, H, D)), new T.LineBasicMaterial({ color: fits ? 0x7b8cff : 0xff5d73, transparent: true, opacity: fits ? 0.55 : 0.9 }));
    vol.position.y = H / 2; g.add(vol);
    const beam = (w, h, d, x, y, z) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), metal); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
    const top = H + pad, X = W / 2 + pad, Z = D / 2 + pad;
    if (p.kind === 'slinger') {
      // moving bed on a rail, two uprights and a top bar
      beam(b * 1.4, b, D + pad * 3, 0, -t - b / 2, 0);
      [-1, 1].forEach(sx => beam(b, top + t, b * 1.6, sx * X, (top - t) / 2, 0));
      beam(W + pad * 2 + b, b, b * 1.6, 0, top, 0);
    } else {
      // enclosed / CoreXY: four posts, top and bottom frames
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => beam(b, top + t + b, b, sx * X, (top - t) / 2, sz * Z));
      [-t - b / 2, top].forEach(y => { beam(X * 2 + b, b, b, 0, y, -Z); beam(X * 2 + b, b, b, 0, y, Z); beam(b, b, Z * 2 + b, -X, y, 0); beam(b, b, Z * 2 + b, X, y, 0); });
    }
    // gantry: an X bar that carries the print head (follows its height and, on enclosed printers,
    // its depth along two side rails); on a bed-slinger it rides the uprights
    const gantry = new T.Group(); g.add(gantry);
    const xBar = new T.Mesh(new T.BoxGeometry(X * 2, b * 0.8, b * 0.8), metal); xBar.castShadow = true; gantry.add(xBar);
    if (p.kind !== 'slinger') [-1, 1].forEach(sx => { const r = new T.Mesh(new T.BoxGeometry(b * 0.8, b * 0.8, Z * 2), metal); r.position.x = sx * X; gantry.add(r); });
    gantry.position.y = H;
    g.userData = { W, D, H, gantry, xBar, slinger: p.kind === 'slinger' };
    return g;
  }

  /* ---------- interactive viewer (model page and STL viewer) ----------
     opts.mesh = the visitor's own model (then opts.color and opts.longest, in mm, are needed) */
  function viewer(el, model, opts) {
    opts = opts || {};
    const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
    renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = LITE ? T.PCFShadowMap : T.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false; // redrawn only when something that casts a shadow changes
    el.appendChild(renderer.domElement);
    const scene = new T.Scene(); const key = lights(scene, true); if (LITE) key.shadow.mapSize.set(512, 512);
    let dirty = true, seen = '';     // draw only when the view or the model changed
    const touch = shadows => { dirty = true; if (shadows) renderer.shadowMap.needsUpdate = true; };
    touch(true);
    let dark = document.documentElement.dataset.theme !== 'light';
    let bed = plate(dark); scene.add(bed);
    const camera = new T.PerspectiveCamera(35, 1, 0.05, 200);
    let obj = opts.mesh ? fromMesh(opts.mesh, makeMaterial(opts.color, true)) : build(model, opts.color); scene.add(obj);
    const nz = nozzle(); scene.add(nz);
    // wire outline of the unprinted part; a plain see-through one for detailed files (wires would be a solid blur)
    const ghostMat = opts.mesh ? new T.MeshBasicMaterial({ color: 0x8ea2ff, transparent: true, opacity: 0.1, depthWrite: false }) : new T.MeshBasicMaterial({ color: 0x8ea2ff, wireframe: true, transparent: true, opacity: 0.14 });
    let ghost = null;
    // real size: the shape's proportions, scaled so its longest side = the listed size
    let upm, real, sizeMm;
    function measure(longest) {
      const u = new T.Box3().setFromObject(obj).getSize(new T.Vector3()), mm = longest / Math.max(u.x, u.y, u.z);
      upm = 1 / mm;
      real = { x: u.x * mm, y: u.z * mm, z: u.y * mm }; // x × y footprint, z height
      sizeMm = { x: Math.round(real.x), y: Math.round(real.y), z: Math.round(real.z) };
    }
    measure(opts.longest || Math.max.apply(null, model.size || [100]));
    const f = frame(camera, obj, new T.Vector3(1.3, 0.75, 1.6));
    const st = { theta: Math.atan2(1.3, 1.6), phi: Math.acos(0.75 / Math.hypot(1.3, 0.75, 1.6)), dist: f.dist, min: f.dist * 0.4, max: f.dist * 2.5, vt: 0, vp: 0, idle: 999, auto: !REDUCED };
    let home = { theta: st.theta, phi: st.phi, dist: st.dist };
    let target = f.target.clone(), homeTarget = target.clone(), running = true, visible = true;
    let rig = null, printer = null, plateOn = true;
    let clip = null;                 // 0..1 while showing a partial print, null = finished model
    let play = null;                 // { speed } while auto-playing
    orbit(renderer.domElement, st, () => {});

    function resize() { const w = el.clientWidth, h = el.clientHeight || 1; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); touch(false); }
    const pace = sharpness(renderer, resize);
    const ro = new ResizeObserver(resize); ro.observe(el); resize();
    const io = new IntersectionObserver(es => { visible = es[0].isIntersecting; }); io.observe(el);

    function applyClip() {
      touch(!!rig || clip == null);
      const u = obj.userData.mat.userData.u, h = obj.userData.height;
      if (clip == null) { u.uClip.value = 1e5; nz.visible = false; if (ghost) ghost.visible = false; if (rig) { rig.userData.gantry.position.y = rig.userData.H; rig.userData.xBar.position.z = 0; } return; }
      if (!ghost) { ghost = obj.clone(); ghost.traverse(o => { if (o.isMesh) o.material = ghostMat; }); scene.add(ghost); }
      ghost.visible = true;
      const y = clip >= 1 ? h + 0.001 : Math.max(0.0005, clip * h);
      u.uClip.value = clip >= 1 ? 1e5 : y;
      nz.visible = clip < 1; nz.position.y = y;
      if (rig) rig.userData.gantry.position.y = y + 0.42;
    }
    /* the angle to lay the model on the plate so it fits: straight, a quarter turn, or (own files) diagonally */
    function turnFor(p) {
      if (!p || flat(real, p)) return 0;
      if (turned(real, p)) return PI / 2;
      const b = opts.mesh ? bestTurn(real.x, real.y, p) : null;
      return b && b.r >= 1 ? b.a : 0;
    }
    const flat = (m, p) => m.x <= p.w + 0.05 && m.y <= p.d + 0.05;
    const turned = (m, p) => m.y <= p.w + 0.05 && m.x <= p.d + 0.05;
    function fitsIn(p) {
      if (!p) return true;
      const m = opts.mesh ? real : sizeMm, e = 0.05;
      return m.z <= p.h + e && (flat(m, p) || turned(m, p) || (!!opts.mesh && bestTurn(m.x, m.y, p).r >= 1));
    }
    function reframe() {
      touch(true);
      let R, tgt;
      if (rig && rig.visible) { const { W, D, H } = rig.userData; R = 0.5 * Math.hypot(W, D, H) * 1.08; tgt = new T.Vector3(0, H * 0.42, 0); }
      else { R = Math.max(obj.userData.radius, 0.9) * 1.02; tgt = new T.Vector3(0, obj.userData.height * 0.45, 0); }
      // narrow (phone) viewers: fit the width as well as the height
      const dist = R / Math.sin(Math.atan(Math.tan(camera.fov * PI / 360) * Math.min(1, camera.aspect * 1.08)));
      target = tgt; homeTarget = tgt.clone();
      Object.assign(st, { dist, min: dist * 0.25, max: dist * 2.5, idle: 0 });
      home = { theta: st.theta, phi: st.phi, dist };
      camera.near = Math.max(0.02, dist * 0.005); camera.far = Math.max(200, dist * 2.5 + R * 4); camera.updateProjectionMatrix(); // small parts in big printers
      const sc = Math.max(3, R * 1.3), c = key.shadow.camera; c.left = c.bottom = -sc; c.right = c.top = sc; c.far = Math.max(30, R * 8); c.updateProjectionMatrix();
      key.position.set(3, 6, 4).multiplyScalar(Math.max(1, R / 2.2));
    }
    function setPrinterInternal(p) {
      if (rig) { scene.remove(rig); rig.traverse(o => { if (o.geometry) o.geometry.dispose(); }); rig = null; }
      printer = p || null;
      obj.rotation.y = turnFor(printer);
      if (ghost) ghost.rotation.y = obj.rotation.y;
      if (printer) { rig = printerRig(printer, upm, dark, fitsIn(printer)); rig.visible = plateOn; scene.add(rig); }
      bed.visible = plateOn && !printer;
      applyClip(); reframe();
    }

    let last = performance.now(), drawn = 0;
    function tick(now) {
      if (!running) return;
      requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!visible || document.hidden) return;
      st.idle += dt;
      if (st.auto && st.idle > 2.5 && !play) st.theta += dt * 0.35;
      else { st.theta += st.vt * 0.9; st.phi = clamp(st.phi + st.vp * 0.9, 0.12, PI / 2 - 0.02); st.vt *= 0.9; st.vp *= 0.9; }
      if (play) {
        clip = Math.min(1, (clip || 0) + dt * play.speed);
        applyClip(); if (opts.onClip) opts.onClip(clip);
        if (clip >= 1) { play = null; if (opts.onPlayEnd) opts.onPlayEnd(); }
      }
      if (clip != null && clip < 1) {
        const a = now / 1000 * 9, rr = Math.max(0.2, obj.userData.radius * 0.55);
        nz.position.x = Math.cos(a) * rr * (0.4 + 0.6 * Math.abs(Math.sin(a * 0.37)));
        nz.position.z = Math.sin(a * 1.3) * rr * 0.7;
        if (rig && !rig.userData.slinger) rig.userData.xBar.position.z = nz.position.z;
      }
      camera.position.set(target.x + st.dist * Math.sin(st.theta) * Math.sin(st.phi), target.y + st.dist * Math.cos(st.phi), target.z + st.dist * Math.cos(st.theta) * Math.sin(st.phi));
      camera.lookAt(target);
      const view = st.theta.toFixed(4) + st.phi.toFixed(4) + st.dist.toFixed(3) + target.y;
      if (view === seen && !dirty && !nz.visible) { drawn = 0; return; }
      seen = view; dirty = false;
      if (drawn) pace(now - drawn);
      drawn = now;
      renderer.render(scene, camera);
    }
    requestAnimationFrame(tick);

    return {
      setColor(c) { obj.userData.mat.color.set(c); touch(false); },
      setLayers(on) { obj.userData.mat.userData.u.uLayer.value = on ? 1 : 0; touch(false); },
      setWire(on) { obj.userData.mat.wireframe = on; touch(true); },
      setPlate(on) { plateOn = on; bed.visible = on && !printer; if (rig) rig.visible = on; reframe(); },
      setAuto(on) { st.auto = on; },
      setTheme(isDark) { if (isDark === dark) return; dark = isDark; scene.remove(bed); bed = plate(dark); bed.visible = plateOn && !printer; scene.add(bed); touch(true); if (printer) setPrinterInternal(printer); },
      reset() { Object.assign(st, home, { vt: 0, vp: 0, idle: 0 }); target = homeTarget.clone(); },
      /* printer: null for the plain plate */
      setPrinter(p) { setPrinterInternal(p); return fitsIn(p); },
      fits: fitsIn,
      /* the visitor's own model: show another mesh, or the same one tipped over (keeps colour and view options) */
      setMesh(mesh, longest) {
        const mat = obj.userData.mat, p = printer;
        play = null; clip = null;
        scene.remove(obj); if (ghost) { scene.remove(ghost); ghost = null; }
        obj.traverse(o => { if (o.geometry) o.geometry.dispose(); });
        obj = fromMesh(mesh, mat); scene.add(obj);
        measure(longest); setPrinterInternal(p);
      },
      setLongest(mm) { obj.rotation.y = 0; measure(mm); setPrinterInternal(printer); },
      realMm() { return Object.assign({}, real); },
      sizeMm() { return Object.assign({}, sizeMm); },
      /* print progress: k in 0..1 (null = finished model) */
      setClip(k) { play = null; clip = k == null ? null : Math.max(0, Math.min(1, k)); applyClip(); },
      play(seconds) { if (clip == null || clip >= 1) clip = 0; play = { speed: 1 / (seconds || 8) }; applyClip(); },
      pause() { play = null; },
      playing() { return !!play; },
      // kept for older callers: run the whole print once
      simulate(dur) { clip = 0; play = { speed: 1 / (dur || 6) }; applyClip(); },
      dims() { return obj.userData; },
      dispose() { running = false; ro.disconnect(); io.disconnect(); disposeObj(obj); renderer.dispose(); el.removeChild(renderer.domElement); }
    };
  }
  function easeInOut(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

  /* ---------- hero: models "print" themselves in a loop ---------- */
  function hero(el, models, onChange) {
    const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
    renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.ACESFilmicToneMapping;
    el.appendChild(renderer.domElement);
    const scene = new T.Scene(); lights(scene, false);
    const camera = new T.PerspectiveCamera(32, 1, 0.05, 100);
    const stage = new T.Group(); scene.add(stage);

    // glowing build disc
    const dc = document.createElement('canvas'); dc.width = dc.height = 256; const dx = dc.getContext('2d');
    const gr = dx.createRadialGradient(128, 128, 20, 128, 128, 128); gr.addColorStop(0, 'rgba(255,140,90,0.55)'); gr.addColorStop(0.55, 'rgba(124,97,255,0.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    dx.fillStyle = gr; dx.fillRect(0, 0, 256, 256);
    const disc = new T.Mesh(new T.CircleGeometry(2.5, 96), new T.MeshBasicMaterial({ map: new T.CanvasTexture(dc), transparent: true, depthWrite: false }));
    disc.rotation.x = -PI / 2; stage.add(disc);
    const rings = [];
    for (let i = 0; i < 3; i++) {
      const ring = new T.Mesh(new T.RingGeometry(1.3 + i * 0.35, 1.31 + i * 0.35, 128), new T.MeshBasicMaterial({ color: i ? 0x7b61ff : 0xff8a5c, transparent: true, opacity: 0.35 - i * 0.08, side: T.DoubleSide }));
      ring.rotation.x = -PI / 2; ring.position.y = 0.002; stage.add(ring); rings.push(ring);
    }
    // particles
    const N = LITE ? 160 : 380, pp = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { const a = Math.random() * TAU, r = 1.6 + Math.random() * 2.4; pp[i * 3] = Math.cos(a) * r; pp[i * 3 + 1] = Math.random() * 3.2; pp[i * 3 + 2] = Math.sin(a) * r; }
    const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pp, 3));
    const dots = new T.Points(pg, new T.PointsMaterial({ color: 0xbfc8ff, size: 0.025, transparent: true, opacity: 0.7, depthWrite: false }));
    scene.add(dots);

    const nz = nozzle(); stage.add(nz);
    const ghostMat = new T.MeshBasicMaterial({ color: 0x9fb0ff, wireframe: true, transparent: true, opacity: 0.1 });
    let idx = 0, cur = null, ghost = null, phase = 'print', t = 0, ready = false, running = true, visible = true;
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    if (!TOUCH) window.addEventListener('pointermove', e => { mouse.tx = (e.clientX / innerWidth - 0.5); mouse.ty = (e.clientY / innerHeight - 0.5); });

    // each model is built once and kept, so the loop never stutters on a rebuild
    const kits = new Map();
    function prepare(m) {
      let k = kits.get(m.id);
      if (!k) {
        const obj = build(m), gh = obj.clone(); gh.traverse(o => { if (o.isMesh) o.material = ghostMat; });
        k = { obj, ghost: gh }; kits.set(m.id, k);
      }
      return k;
    }
    function next() {
      if (cur) stage.remove(cur);
      if (ghost) stage.remove(ghost);
      const m = models[idx % models.length]; idx++;
      const kit = prepare(m);
      cur = kit.obj; stage.add(cur);
      ghost = kit.ghost; ghost.visible = true; stage.add(ghost);
      phase = REDUCED ? 'hold' : 'print'; t = 0;
      cur.userData.mat.userData.u.uClip.value = REDUCED ? 1e5 : -0.02;
      cur.scale.setScalar(1);
      if (onChange) onChange(m);
    }
    function resize() { const w = el.clientWidth, h = el.clientHeight || 1; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
    const pace = sharpness(renderer, resize);
    const ro = new ResizeObserver(resize); ro.observe(el); resize();
    const io = new IntersectionObserver(es => { visible = es[0].isIntersecting; }); io.observe(el);
    next();
    let last = performance.now(), drawn = last, spin = 0;
    function tick(now) {
      if (!running) return; requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!visible || document.hidden) return;
      t += dt; spin += dt * (REDUCED ? 0 : 0.3);
      const u = cur.userData.mat.userData.u, h = cur.userData.height;
      if (phase === 'print') {
        const k = Math.min(1, t / 3.6), y = -0.02 + (h + 0.05) * easeInOut(k); u.uClip.value = y;
        nz.visible = true; const a = t * 10, rr = Math.max(0.25, cur.userData.radius * 0.5);
        nz.position.set(Math.cos(a) * rr * (0.35 + 0.65 * Math.abs(Math.sin(a * 0.31))), y + 0.01, Math.sin(a * 1.27) * rr * 0.7);
        if (k >= 1) { phase = 'hold'; t = 0; u.uClip.value = 1e5; nz.visible = false; ghost.visible = false; ready = false; }
      } else if (phase === 'hold') {
        nz.visible = false;
        if (!ready && t > 0.8) { ready = true; prepare(models[idx % models.length]); } // build the next one while this one rests
        if (t > (REDUCED ? 6 : 2.8)) { phase = 'out'; t = 0; }
      } else if (phase === 'out') {
        const k = Math.min(1, t / 0.45); cur.scale.setScalar(1 - easeInOut(k) * 0.98); cur.position.y = k * 0.3;
        if (k >= 1) { cur.position.y = 0; next(); }
      }
      stage.rotation.y = spin;
      rings.forEach((r, i) => { r.rotation.z = spin * (i % 2 ? -0.6 : 0.4); });
      dots.rotation.y = -spin * 0.4;
      mouse.x += (mouse.tx - mouse.x) * 0.05; mouse.y += (mouse.ty - mouse.y) * 0.05;
      camera.position.set(Math.sin(mouse.x * 0.6) * 5.6, 2.5 - mouse.y * 1.2, Math.cos(mouse.x * 0.6) * 5.6);
      camera.lookAt(0, 0.8, 0);
      pace(now - drawn); drawn = now;
      renderer.render(scene, camera);
    }
    requestAnimationFrame(tick);
    return { dispose() { running = false; ro.disconnect(); io.disconnect(); renderer.dispose(); } };
  }

  window.CAD3D = { thumb, viewer, hero, build, toMesh, bestTurn, SHAPES };
})();
