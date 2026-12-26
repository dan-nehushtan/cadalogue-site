/* Reads an STL (binary or text) or 3MF file off the main thread, so the page never freezes.
 * In: { file, touch } or { raw }  Out: { ok, pos, nor, tris, vol, size } or { error }.
 * A 3MF (read-3mf.js) is in mm and adds { mf: { views, view, group, inside, cuts, count } }; ask for another plate or part with { view }.
 * pos/nor are y-up (STL is z-up), 9 values per triangle, in the file's own units. Nothing leaves the device.
 */
'use strict';
let mf = null;
self.onmessage = async e => {
  const d = e.data;
  try {
    let raw = d.raw, extra = null; // the built-in example comes as ready triangles
    if (d.file && await zipped(d.file)) {
      if (!self.Read3MF) try { importScripts('read-3mf.js'); } catch (err) { throw Object.assign(new Error('offline'), { kind: 'offline' }); }
      mf = await self.Read3MF.open(d.file, d.touch ? { bytes: 700e6, tris: 3e6 } : { bytes: 3e9, tris: 12e6 });
    } else if (d.file) { const buf = await d.file.arrayBuffer(); raw = binary(buf) || text(buf); }
    if (mf) {
      // a file can list empty parts: start with the first one that has something in it
      let i = d.view || 0, got = await mf.get(i);
      if (d.file) while (!got.raw.length && i + 1 < mf.views.length) got = await mf.get(++i);
      raw = got.raw; extra = { views: mf.views, view: i, group: got.group, inside: got.inside, cuts: got.cuts, count: got.count };
    }
    if (!raw || !raw.length) throw Object.assign(new Error('empty'), { kind: mf ? 'empty' : 'unreadable' });
    const out = finish(raw); if (extra) out.mf = extra;
    self.postMessage(out, [out.pos.buffer, out.nor.buffer]);
  } catch (err) {
    self.postMessage({ error: err.kind || (err instanceof RangeError ? 'memory' : 'unreadable'), is3mf: !!self.Read3MF });
  }
};
async function zipped(f) { const b = new Uint8Array(await f.slice(0, 4).arrayBuffer()); return b[0] === 80 && b[1] === 75 && b[2] === 3 && b[3] === 4; }

function binary(buf) {
  if (buf.byteLength < 84) return null;
  const v = new DataView(buf), n = v.getUint32(80, true), need = 84 + n * 50;
  // the length is the reliable sign: plenty of binary files start with the word "solid"
  if (!n || need > buf.byteLength) return null;
  if (need !== buf.byteLength && looksText(buf)) return null;
  const out = new Float32Array(n * 9);
  for (let t = 0, o = 96, i = 0; t < n; t++, o += 50) for (let k = 0; k < 36; k += 4) out[i++] = v.getFloat32(o + k, true);
  return out;
}
function looksText(buf) {
  const s = new TextDecoder().decode(new Uint8Array(buf, 0, Math.min(1024, buf.byteLength)));
  return /^\s*solid/i.test(s) && /facet|endsolid/i.test(s);
}
function text(buf) {
  if (!looksText(buf)) return null;
  const dec = new TextDecoder(), CHUNK = 4 << 20;
  let out = new Float32Array(9 * 4096), n = 0, carry = '';
  for (let at = 0; at < buf.byteLength; at += CHUNK) {
    const last = at + CHUNK >= buf.byteLength;
    let s = carry + dec.decode(new Uint8Array(buf, at, Math.min(CHUNK, buf.byteLength - at)), { stream: !last });
    if (last) carry = ''; else { const cut = s.lastIndexOf('\n') + 1; carry = s.slice(cut); s = s.slice(0, cut); }
    const re = /vertex\s+(\S+)\s+(\S+)\s+(\S+)/gi; let m;
    while ((m = re.exec(s))) {
      if (n + 3 > out.length) { const b = new Float32Array(out.length * 2); b.set(out); out = b; }
      out[n++] = +m[1]; out[n++] = +m[2]; out[n++] = +m[3];
    }
  }
  return out.slice(0, n - n % 9);
}

/* z-up to y-up, drop broken triangles, work out normals, size and volume */
function finish(a) {
  let n = 0;
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < a.length; i += 9) {
    let ok = true;
    for (let k = 0; k < 9; k++) if (!Number.isFinite(a[i + k])) { ok = false; break; }
    if (!ok) continue;
    for (let k = 0; k < 9; k += 3) {
      const x = a[i + k], y = a[i + k + 2], z = -a[i + k + 1];
      a[n + k] = x; a[n + k + 1] = y; a[n + k + 2] = z;
      if (x < lo[0]) lo[0] = x; if (x > hi[0]) hi[0] = x;
      if (y < lo[1]) lo[1] = y; if (y > hi[1]) hi[1] = y;
      if (z < lo[2]) lo[2] = z; if (z > hi[2]) hi[2] = z;
    }
    n += 9;
  }
  const size = { x: hi[0] - lo[0], y: hi[1] - lo[1], z: hi[2] - lo[2] };
  if (!n || !(Math.max(size.x, size.y, size.z) > 0)) throw new Error('empty');
  const pos = n === a.length ? a : a.slice(0, n), nor = new Int8Array(n), c = [0, 1, 2].map(k => (lo[k] + hi[k]) / 2);
  let vol = 0;
  for (let i = 0; i < n; i += 9) {
    // measured from the middle, so parts drawn far from the origin stay accurate
    for (let k = 0; k < 9; k++) pos[i + k] -= c[k % 3];
    const ax = pos[i], ay = pos[i + 1], az = pos[i + 2], bx = pos[i + 3], by = pos[i + 4], bz = pos[i + 5], cx = pos[i + 6], cy = pos[i + 7], cz = pos[i + 8];
    vol += (ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx)) / 6;
    const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = 127 / (Math.hypot(x, y, z) || 1);
    for (let k = 0; k < 9; k += 3) { nor[i + k] = x * l; nor[i + k + 1] = y * l; nor[i + k + 2] = z * l; }
  }
  return { ok: true, pos, nor, tris: n / 9, vol: Math.abs(vol), size };
}
