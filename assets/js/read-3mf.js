/* Reads a 3MF (a zip of XML) inside stl-worker.js. Exposes self.Read3MF.open(file, limits) which gives
 * { views: [{ label, group }], first, get(i) }: what can be shown (plates, everything, single parts), and
 * get(i) → { raw, … } as z-up triangles in mm. Only the pieces being shown are unpacked.
 * Knows the extras of Bambu Studio / OrcaSlicer (plates, modifier parts), PrusaSlicer and Cura.
 */
'use strict';
self.Read3MF = (function () {
  const fail = kind => { const e = new Error(kind); e.kind = kind; throw e; };
  const UNITS = { micron: 0.001, millimeter: 1, centimeter: 10, inch: 25.4, foot: 304.8, meter: 1000 };

  /* ---------- zip ---------- */
  const bytes = async (file, from, to) => new DataView(await file.slice(from, to).arrayBuffer());
  async function unzip(file) {
    const at0 = Math.max(0, file.size - 65557), tail = await bytes(file, at0, file.size);
    let e = tail.byteLength - 22;
    while (e >= 0 && tail.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) fail('unreadable');
    let count = tail.getUint16(e + 10, true), size = tail.getUint32(e + 12, true), start = tail.getUint32(e + 16, true);
    const big = (v, o) => Number(v.getBigUint64(o, true));
    if (e >= 20 && tail.getUint32(e - 20, true) === 0x07064b50) { // zip64, used by some CAD programs even for small files
      const at = big(tail, e - 12), r = await bytes(file, at, at + 56);
      if (r.byteLength < 56 || r.getUint32(0, true) !== 0x06064b50) fail('unreadable');
      count = big(r, 32); size = big(r, 40); start = big(r, 48);
    }
    const d = await bytes(file, start, start + size), list = new Map(), dec = new TextDecoder();
    for (let o = 0; count-- > 0 && o + 46 <= d.byteLength && d.getUint32(o, true) === 0x02014b50;) {
      const n = d.getUint16(o + 28, true), x = d.getUint16(o + 30, true), c = d.getUint16(o + 32, true);
      if (o + 46 + n + x > d.byteLength) fail('unreadable');
      const it = { flag: d.getUint16(o + 8, true), method: d.getUint16(o + 10, true), packed: d.getUint32(o + 20, true), full: d.getUint32(o + 24, true), at: d.getUint32(o + 42, true) };
      for (let p = o + 46 + n, end = p + x; p + 4 <= end;) {
        const id = d.getUint16(p, true), len = d.getUint16(p + 2, true); let q = p + 4;
        if (id === 1) for (const k of ['full', 'packed', 'at']) if (it[k] === 0xffffffff && q + 8 <= p + 4 + len) { it[k] = big(d, q); q += 8; }
        p += 4 + len;
      }
      list.set(key(dec.decode(new Uint8Array(d.buffer, o + 46, n))), it);
      o += 46 + n + x + c;
    }
    return list;
  }
  const key = p => { p = String(p).replace(/\\/g, '/').replace(/^\/+/, ''); try { p = decodeURIComponent(p); } catch (e) {} return p.toLowerCase(); };

  /* hands the file's text to `use` piece by piece, so big ones never sit in memory whole */
  async function stream(file, it, use, budget) {
    if (it.flag & 1) fail('locked');
    if (it.method !== 0 && it.method !== 8) fail('unreadable');
    const h = await bytes(file, it.at, it.at + 30);
    if (h.byteLength < 30 || h.getUint32(0, true) !== 0x04034b50) fail('unreadable');
    const from = it.at + 30 + h.getUint16(26, true) + h.getUint16(28, true);
    let s = file.slice(from, from + it.packed).stream();
    if (it.method === 8) {
      let un; try { un = new DecompressionStream('deflate-raw'); } catch (e) { fail('browser'); }
      s = s.pipeThrough(un);
    }
    const r = s.getReader(), dec = new TextDecoder();
    for (;;) {
      const { done, value } = await r.read();
      if (done) break;
      if ((budget.left -= value.byteLength) < 0) { r.cancel().catch(() => {}); fail('memory'); }
      use(dec.decode(value, { stream: true }));
    }
    use(dec.decode());
  }

  /* ---------- xml ---------- */
  const TAG = /<!--[\s\S]*?-->|<(\/?)([\w:.-]+)([^>"']*(?:(?:"[^"]*"|'[^']*')[^>"']*)*)>/g;
  function tags(on) {
    let left = '';
    return text => {
      const s = left + text; let m, end = 0;
      TAG.lastIndex = 0;
      while ((m = TAG.exec(s))) { end = TAG.lastIndex; if (m[2]) on(m[2], m[3], !!m[1], m[3].endsWith('/'), s.substr(end, 5)); }
      const open = s.indexOf('<', end);
      left = open < 0 ? '' : s.slice(open);
    };
  }
  const RES = {};
  const plain = s => s.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(amp|lt|gt|quot|apos));/gi, (a, h, d, n) => { if (n) return { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }[n.toLowerCase()]; try { return String.fromCodePoint(h ? parseInt(h, 16) : +d); } catch (e) { return ''; } });
  function attr(s, name) {
    const m = (RES[name] || (RES[name] = new RegExp(`(?:^|[\\s:])${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`))).exec(s);
    return m ? plain(m[1] == null ? m[2] : m[1]) : '';
  }
  function grower(Type) {
    let a = new Type(3072), n = 0;
    return { add(x, y, z) { if (n + 3 > a.length) { const b = new Type(a.length * 2); b.set(a); a = b; } a[n++] = x; a[n++] = y; a[n++] = z; }, done: () => a.slice(0, n) };
  }
  const XYZ = /^\s+x="([^"]*)"\s+y="([^"]*)"\s+z="([^"]*)"/, V123 = /^\s+v1="([^"]*)"\s+v2="([^"]*)"\s+v3="([^"]*)"/;
  const matrix = s => { const t = s.trim().split(/\s+/).map(Number); return t.length === 12 && t.every(Number.isFinite) ? t : null; };

  /* one .model file: its objects (id → mesh or list of components) and what it wants built */
  function modelParser(out) {
    let pre = null, o = null, verts, tris;
    return tags((name, a, close, self_, next) => {
      if (pre === null) { if (!/(^|:)model$/.test(name)) return; pre = name.slice(0, -5); out.unit = attr(a, 'unit').toLowerCase(); return; }
      // other namespaces reuse these names (a slice also has "vertex"), so only the core ones count
      if (pre) { if (!name.startsWith(pre)) return; name = name.slice(pre.length); }
      if (close) { if (name === 'object' && o) { if (verts) { o.v = verts.done(); o.t = tris.done(); } o = verts = tris = null; } return; }
      let m;
      if (name === 'vertex') { if (verts) { if ((m = XYZ.exec(a))) verts.add(+m[1], +m[2], +m[3]); else verts.add(num(a, 'x'), num(a, 'y'), num(a, 'z')); } }
      else if (name === 'triangle') { if (tris) { if ((m = V123.exec(a))) tris.add(+m[1], +m[2], +m[3]); else tris.add(num(a, 'v1'), num(a, 'v2'), num(a, 'v3')); } }
      else if (name === 'object') { o = { name: attr(a, 'name'), type: attr(a, 'type'), comps: [] }; verts = tris = null; out.objects.set(attr(a, 'id'), o); if (self_) o = null; }
      else if (name === 'mesh') { if (o && !self_) { verts = grower(Float32Array); tris = grower(Uint32Array); } }
      else if (name === 'component') { if (o) o.comps.push({ id: attr(a, 'objectid'), path: attr(a, 'path'), m: matrix(attr(a, 'transform')) }); }
      else if (name === 'item') out.items.push({ id: attr(a, 'objectid'), path: attr(a, 'path'), m: matrix(attr(a, 'transform')), off: attr(a, 'printable') === '0' });
      else if (name === 'metadata' && o && /cura:(infill_mesh|support_mesh|anti_overhang_mesh|cutting_mesh)/.test(a) && /^\s*true/i.test(next)) o.helper = true;
    });
  }
  const num = (a, n) => { const s = attr(a, n); return s === '' ? NaN : +s; };

  /* slicers' own notes: names, plates, and pieces that aren't printed (modifiers, support blockers, cut-outs) */
  function settingsParser(cfg) {
    let obj = null, part = null, plate = null, inst = null;
    return tags((name, a, close, self_) => {
      if (close) { if (name === 'object') obj = part = null; else if (name === 'part' || name === 'volume') part = null; else if (name === 'plate') plate = inst = null; else if (name === 'model_instance') inst = null; return; }
      if (name === 'object') { obj = { name: '', skip: new Set(), ranges: [], cuts: false }; cfg.objects.set(attr(a, 'id'), obj); if (self_) obj = null; }
      else if (name === 'part' && obj) { const t = attr(a, 'subtype'); if (t && t !== 'normal_part') { obj.skip.add(attr(a, 'id')); if (t === 'negative_part') obj.cuts = true; } part = {}; }
      else if (name === 'volume' && obj) part = { from: num(a, 'firstid'), to: num(a, 'lastid') };
      else if (name === 'plate') { plate = { name: '', items: [] }; cfg.plates.push(plate); }
      else if (name === 'model_instance' && plate) { inst = { id: '', n: 0 }; plate.items.push(inst); }
      else if (name === 'metadata') {
        const k = attr(a, 'key'), v = attr(a, 'value');
        if (part) { if (k === 'volume_type' && v !== 'ModelPart' && part.from >= 0) { obj.ranges.push([part.from, part.to]); if (v === 'NegativeVolume') obj.cuts = true; } }
        else if (obj) { if (k === 'name') obj.name = v; }
        else if (inst) { if (k === 'object_id') inst.id = v; else if (k === 'instance_id') inst.n = +v || 0; }
        else if (plate && k === 'plater_name') plate.name = v;
      }
    });
  }

  /* a then b, 12 numbers each, points as rows (the 3MF way) */
  function times(a, b) {
    if (!a) return b; if (!b) return a;
    const r = [];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) r.push(a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j] + (i === 3 ? b[9 + j] : 0));
    return r;
  }
  /* turns a part square to the plate again: slicers save parts at whatever angle they were arranged */
  function squared(m) {
    if (!m) return m;
    let x = m[0], y = m[1]; const l = Math.hypot(m[0], m[1], m[2]);
    if (Math.hypot(x, y) < 0.05 * l) { x = m[4]; y = -m[3]; }
    const h = Math.hypot(x, y); if (!h) return m;
    const c = x / h, s = y / h;
    return times(m, [c, -s, 0, s, c, 0, 0, 0, 1, 0, 0, 0]);
  }

  async function open(file, limits) {
    const zip = await unzip(file), budget = { left: limits.bytes }, files = new Map();
    const small = async (path, use) => { const it = zip.get(path); if (it) await stream(file, it, use, budget); };
    let root = '';
    await small('_rels/.rels', tags((n, a) => { if (/Relationship$/.test(n) && /\/3dmodel$/i.test(attr(a, 'Type'))) root = root || key(attr(a, 'Target')); }));
    if (!zip.has(root)) root = [...zip.keys()].find(k => /3dmodel\.model$/.test(k)) || [...zip.keys()].find(k => /\.model$/.test(k)) || '';
    if (!root) fail('unreadable');
    const load = path => {
      if (!files.has(path)) files.set(path, (async () => {
        const out = { unit: null, objects: new Map(), items: [] }, it = zip.get(path);
        if (!it) return out;
        await stream(file, it, modelParser(out), budget);
        return out;
      })());
      return files.get(path);
    };
    const main = await load(root), unit = UNITS[main.unit] || 1, cfg = { objects: new Map(), plates: [] };
    await small('metadata/model_settings.config', settingsParser(cfg));
    if (!cfg.objects.size) await small('metadata/slic3r_pe_model.config', settingsParser(cfg));

    let items = main.items.filter(i => !i.off);
    if (!items.length) items = main.items.slice();
    // no build list: show whatever isn't a building block of something else
    if (!items.length) { const used = new Set(); main.objects.forEach(o => o.comps.forEach(c => c.path || used.add(c.id))); main.objects.forEach((o, id) => used.has(id) || items.push({ id, path: '', m: null })); }
    const pathOf = p => (p ? key(p) : root);
    if (main.unit === null) fail('unreadable');
    items = items.filter(i => { const o = !i.path && main.objects.get(i.id); return !o || !(o.helper || /support$/i.test(o.type)); });
    if (!items.length) fail([...zip.keys()].some(k => /\.gcode$/.test(k)) ? 'sliced' : 'empty');

    /* what can be shown */
    const names = new Map(), parts = [], views = [];
    items.forEach(it => {
      const same = parts.find(p => p.it.id === it.id && p.it.path === it.path && p.it.m && it.m ? String(p.it.m.slice(0, 9)) === String(it.m.slice(0, 9)) : p.it === it);
      if (same) { same.copies++; it.part = same; return; }
      const o = main.objects.get(it.id), c = cfg.objects.get(it.id);
      let n = ((c && c.name) || (o && o.name) || '').replace(/\.(stl|3mf|step|stp|obj)$/i, '').trim() || 'Part';
      const seen = (names.get(n) || 0) + 1; names.set(n, seen); if (seen > 1) n += ` (${seen})`;
      it.part = { it, name: n, copies: 1 }; parts.push(it.part);
    });
    parts.forEach(p => { if (p.name === 'Part' && names.get('Part') > 1) p.name = 'Part (1)'; });
    const plates = cfg.plates.map((p, i) => ({ label: `Plate ${i + 1}${p.name ? ': ' + p.name : ''}`, items: p.items.map(x => main.items.filter(i2 => i2.id === x.id)[x.n]).filter(x => x && items.includes(x)) })).filter(p => p.items.length);
    if (plates.length > 1) plates.forEach(p => views.push({ label: p.label, items: p.items, plate: true }));
    else if (items.length > 1) views.push({ label: 'Everything together', items, plate: false });
    // one part alone on its plate: the part itself (square to the plate) is the better view
    views.forEach(v => { if (v.items.length === 1) v.square = true; });
    if (parts.length > 1 || !views.length) parts.forEach(p => views.push({ label: p.name + (p.copies > 1 ? ` (×${p.copies})` : ''), items: [p.it], square: true, part: true }));

    /* collects the meshes of one item, with where each one goes */
    async function gather(it, square, found) {
      const note = !it.path && cfg.objects.get(it.id);
      const walk = async (path, id, m, depth) => {
        const o = (await load(path)).objects.get(id);
        if (!o || depth > 12 || /support$/i.test(o.type) || o.helper) return;
        if (note && note.cuts) found.cuts = true;
        if (o.t && o.t.length) {
          found.push({ o, m, skip: depth === 0 && note ? note.ranges : [] });
          found.tris += o.t.length / 3; if (found.tris > limits.tris || found.length > 200000) fail('memory');
        }
        for (const c of o.comps) if (!(depth === 0 && note && note.skip.has(c.id))) await walk(c.path ? key(c.path) : path, c.id, times(c.m, m), depth + 1);
      };
      await walk(pathOf(it.path), it.id, square ? squared(it.m) : it.m, 0);
      return found;
    }
    function build(found) {
      const raw = new Float32Array(found.tris * 9); let n = 0;
      for (const { o, m, skip } of found) {
        const t = m || [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], v = o.v, f = o.t;
        // a mirrored part has its triangles inside out: swap two corners back
        const flip = t[0] * (t[4] * t[8] - t[5] * t[7]) - t[1] * (t[3] * t[8] - t[5] * t[6]) + t[2] * (t[3] * t[7] - t[4] * t[6]) < 0;
        for (let i = 0; i < f.length; i += 3) {
          if (skip.length && skip.some(r => i / 3 >= r[0] && i / 3 <= r[1])) continue;
          for (let k = 0; k < 3; k++) {
            const a = f[i + (flip && k ? 3 - k : k)] * 3, x = v[a], y = v[a + 1], z = v[a + 2];
            raw[n++] = (x * t[0] + y * t[3] + z * t[6] + t[9]) * unit;
            raw[n++] = (x * t[1] + y * t[4] + z * t[7] + t[10]) * unit;
            raw[n++] = (x * t[2] + y * t[5] + z * t[8] + t[11]) * unit;
          }
        }
      }
      return n === raw.length ? raw : raw.slice(0, n);
    }
    function extent(a) {
      const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < a.length; i++) { const k = i % 3; if (a[i] < lo[k]) lo[k] = a[i]; if (a[i] > hi[k]) hi[k] = a[i]; }
      return { x: hi[0] - lo[0], y: hi[1] - lo[1], z: hi[2] - lo[2] };
    }
    const fresh = () => Object.assign([], { tris: 0, cuts: false }), sizes = new Map();
    async function get(i) {
      const v = views[i], all = fresh();
      for (const it of v.items) await gather(it, v.square, all);
      const group = v.items.length > 1, inside = [];
      if (group) for (const p of new Set(v.items.map(x => x.part))) {
        if (!sizes.has(p)) sizes.set(p, extent(build(await gather(p.it, true, fresh()))));
        const s = sizes.get(p); if (s.x >= 0) inside.push({ name: p.name, size: s, view: views.findIndex(w => w.part && w.items[0] === p.it) });
      }
      return { raw: build(all), cuts: all.cuts, group, inside, count: v.items.length };
    }
    return { views: views.map(v => ({ label: v.label, kind: v.part ? 'part' : 'group' })), get };
  }
  return { open };
})();
