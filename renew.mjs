// Made from the Notai code by tools/maps/bundle.ts. Do not edit by hand. esbuild 0.28.2

// tools/maps/renew.ts
import { mkdirSync as mkdirSync3, mkdtempSync, readFileSync as readFileSync3, renameSync as renameSync3, rmSync as rmSync3, writeFileSync as writeFileSync3 } from "node:fs";
import { tmpdir } from "node:os";
import { join as join3 } from "node:path";

// stub:walk-routes
var routes = [{ "city": "lisbon", "lat": 38.708, "lon": -9.137 }, { "city": "madrid", "lat": 40.4155, "lon": -3.7074 }, { "city": "london", "lat": 51.5154, "lon": -0.132 }, { "city": "berlin", "lat": 52.5138, "lon": 13.3928 }, { "city": "amsterdam", "lat": 52.3731, "lon": 4.8924 }, { "city": "paris", "lat": 48.8556, "lon": 2.3655 }, { "city": "dublin", "lat": 53.3436, "lon": -6.2609 }, { "city": "copenhagen", "lat": 55.6803, "lon": 12.5877 }, { "city": "stockholm", "lat": 59.3316, "lon": 18.0716 }, { "city": "vienna", "lat": 48.2083, "lon": 16.3726 }];
function metresApart(a, b) {
  const r = Math.PI / 180, y = (b.lat - a.lat) * r, x = (b.lon - a.lon) * r * Math.cos((a.lat + b.lat) / 2 * r);
  return 6371e3 * Math.hypot(x, y);
}

// server/place-points.ts
var points = [
  { city: "paris", type: "node", id: 9537071717, name: "Bouillon République", amenity: "restaurant", lat: 48.8660094, lon: 2.3646451 },
  { city: "vienna", type: "node", id: 442585871, name: "7Sternbräu", amenity: "restaurant", lat: 48.2021962, lon: 16.3535215 },
  { city: "dublin", type: "way", id: 870583668, name: "Nancy Hands", amenity: "pub", lat: 53.3482581, lon: -6.29402775 }
];
function pointOf(city, type, id) {
  return points.find((p) => p.city === city && p.type === type && p.id === id);
}
function fitsPoint(city, type, id, t, where) {
  const p = pointOf(city, type, id);
  return !!p && t.name === p.name && t.amenity === p.amenity && !t.tourism && metresApart(p, where) <= 30;
}

// stub:place-normalize
var normalizePlaces = (_city, raw) => raw.elements;

// stub:util
import crypto from "node:crypto";
var MIN = 6e4;
var HOUR = 60 * MIN;
var DAY = 24 * HOUR;
var sha256 = (s) => crypto.createHash("sha256").update(s).digest("hex");

// server/place-source.ts
var RADIUS_M = 600;
var MAX_AGE = 7 * DAY;
var MAX_ELEMENTS = 3e3;
var LICENCE = "ODbL-1.0";
var LICENCE_URL = "https://opendatacommons.org/licenses/odbl/1-0/";
var CREDIT = "© OpenStreetMap contributors";
var BBBIKE = { lisbon: "Lisbon", dublin: "Dublin", madrid: "Madrid", london: "London", berlin: "Berlin", amsterdam: "Amsterdam", paris: "Paris", copenhagen: "Copenhagen", stockholm: "Stockholm", vienna: "Wien" };
var GEOFABRIK = {
  lisbon: "portugal",
  dublin: "ireland-and-northern-ireland",
  madrid: "spain/madrid",
  london: "united-kingdom/england/greater-london",
  berlin: "germany/berlin",
  amsterdam: "netherlands/noord-holland",
  paris: "france/ile-de-france",
  copenhagen: "denmark",
  stockholm: "sweden",
  vienna: "austria"
};
function originOf(source, city) {
  if (source === "bbbike" && Object.hasOwn(BBBIKE, city)) {
    const n = BBBIKE[city], dir = `https://download.bbbike.org/osm/bbbike/${n}/`;
    return { url: `${dir}${n}.osm.pbf`, checksum: `${dir}CHECKSUM.txt`, file: new RegExp(`^${n}\\.osm\\.pbf$`) };
  }
  if (source === "geofabrik" && Object.hasOwn(GEOFABRIK, city)) {
    const path = GEOFABRIK[city], n = path.split("/").at(-1), url = `https://download.geofabrik.de/europe/${path}/${n}-latest.osm.pbf`;
    return { url, checksum: url + ".md5", file: new RegExp(`^${n}-(?:latest|\\d{6})\\.osm\\.pbf$`) };
  }
  return null;
}
var centreOf = (city) => {
  const r = routes.find((x) => x.city === city);
  return r ? { lat: r.lat, lon: r.lon } : null;
};
var TAGS = /* @__PURE__ */ new Set([
  "name",
  "amenity",
  "tourism",
  "opening_hours",
  "disused",
  "abandoned",
  "access",
  "wheelchair",
  "fee",
  "addr:street",
  "addr:housenumber",
  "branch",
  "website",
  "contact:website"
]);
var isWanted = (t) => typeof t.name === "string" && t.name.trim() !== "" && (t.amenity === "cafe" || t.amenity === "restaurant" || t.tourism === "museum" || t.tourism === "gallery");
var hashOf = (elements) => sha256(JSON.stringify(elements));
var obj = (v) => v && typeof v === "object" && !Array.isArray(v) ? v : null;
var only = (o, keys) => Object.keys(o).every((k) => keys.includes(k));
var instant = (v) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(v) ? Date.parse(v) : NaN;
function checkExtract(city, raw, at) {
  const no = (why) => ({ ok: false, why });
  const centre = centreOf(city);
  if (!centre || !Number.isFinite(at)) return no("city");
  const o = obj(raw), x = o && obj(o.extract), s = x && obj(x.source), c = x && obj(x.centre), meta = o && obj(o.osm3s);
  if (!o || !x || !s || !c || !meta || !only(o, ["osm3s", "elements", "extract"]) || x.format !== 1 || !Array.isArray(o.elements)) return no("shape");
  if (x.city !== city) return no("city");
  const origin = originOf(String(s.name), city);
  if (!origin || s.url !== origin.url || !/^[0-9a-f]{32}$/.test(String(s.md5)) || !Number.isSafeInteger(s.bytes) || Number(s.bytes) <= 0) return no("source");
  if (x.radius !== RADIUS_M || c.lat !== centre.lat || c.lon !== centre.lon) return no("zone");
  if (x.licence !== LICENCE || x.attribution !== CREDIT || x.dated_by !== "producer" && x.dated_by !== "last_edit") return no("licence");
  if (o.elements.length > MAX_ELEMENTS) return no("too_big");
  if (x.sha256 !== hashOf(o.elements)) return no("damaged");
  const seen = /* @__PURE__ */ new Set();
  for (const e of o.elements) {
    const v = obj(e), tags = v && obj(v.tags), p = v && (v.type === "node" ? v : obj(v.center));
    if (!v || !tags || !p || !["node", "way", "relation"].includes(String(v.type)) || !Number.isSafeInteger(v.id) || Number(v.id) < 1) return no("element");
    if (!only(v, v.type === "node" ? ["type", "id", "lat", "lon", "tags"] : ["type", "id", "center", "tags"]) || Object.keys(tags).some((k) => !TAGS.has(k))) return no("personal");
    if (typeof p.lat !== "number" || typeof p.lon !== "number") return no("zone");
    const pos = { lat: p.lat, lon: p.lon }, extra = fitsPoint(city, v.type, v.id, tags, pos);
    if (!extra && !(metresApart(centre, pos) <= RADIUS_M)) return no("zone");
    if (Object.values(tags).some((t) => typeof t !== "string") || !(extra || isWanted(tags)) || seen.has(v.type + "/" + v.id)) return no("element");
    seen.add(v.type + "/" + v.id);
  }
  const asOf = instant(meta.timestamp_osm_base), made = instant(x.made_at);
  if (!Number.isFinite(asOf) || !Number.isFinite(made) || made + 5 * MIN < asOf) return no("date");
  if (asOf > at + 5 * MIN || made > at + 5 * MIN) return no("future");
  if (at - asOf >= MAX_AGE) return no("stale");
  if (!o.elements.length) return no("empty");
  try {
    const places = normalizePlaces(city, raw, at);
    return places.length ? { ok: true, asOf, source: s.name, places } : no("empty");
  } catch {
    return no("normalize");
  }
}

// tools/extract/build.ts
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

// tools/extract/select.ts
import { createHash } from "node:crypto";
import { closeSync as closeSync2, openSync as openSync2, readSync as readSync2 } from "node:fs";

// tools/extract/pbf.ts
import { closeSync, fstatSync, openSync, readSync } from "node:fs";
import { inflateSync } from "node:zlib";
var PbfError = class extends Error {
};
var bad = (why) => {
  throw new PbfError(why);
};
var MAX_HEADER = 64 * 1024;
var MAX_BLOB = 32 * 1024 * 1024;
var Reader = class {
  constructor(buf) {
    this.buf = buf;
  }
  buf;
  pos = 0;
  get more() {
    return this.pos < this.buf.length;
  }
  /** An unsigned varint. Numbers over 2^53 are refused: nothing here needs them. */
  uint() {
    let n = 0, scale = 1;
    for (let i = 0; i < 10; i++) {
      if (this.pos >= this.buf.length) bad("cut inside a number");
      const b = this.buf[this.pos++];
      n += (b & 127) * scale;
      if (b < 128) return n <= Number.MAX_SAFE_INTEGER ? n : bad("number too big");
      scale *= 128;
    }
    return bad("number too long");
  }
  sint() {
    const n = this.uint();
    return n % 2 ? -(n + 1) / 2 : n / 2;
  }
  bytes() {
    const n = this.uint(), from = this.pos;
    if (from + n > this.buf.length) bad("cut inside a field");
    this.pos = from + n;
    return this.buf.subarray(from, this.pos);
  }
  /** The next field number, its kind checked against `kinds`; fields that nobody asked for are stepped over. */
  next(kinds) {
    while (this.more) {
      const key = this.uint(), field = Math.floor(key / 8), wire = key % 8, want = kinds[field];
      if (want) return want === "n" === (wire === 0) && (wire === 0 || wire === 2) ? field : bad("unexpected field");
      if (wire === 0) this.skipNumber();
      else if (wire === 2) this.bytes();
      else if (wire === 1 || wire === 5) {
        this.pos += wire === 1 ? 8 : 4;
        if (this.pos > this.buf.length) bad("cut inside a field");
      } else bad("unknown field kind");
    }
    return 0;
  }
  /** Skipped numbers may be negative (ten bytes long), as int32 and int64 allow. */
  skipNumber() {
    for (let i = 0; i < 10; i++) {
      if (this.pos >= this.buf.length) bad("cut inside a number");
      if (this.buf[this.pos++] < 128) return;
    }
    bad("number too long");
  }
};
var numbers = (b) => {
  const r = new Reader(b), out = [];
  while (r.more) out.push(r.uint());
  return out;
};
var running = (b) => {
  const r = new Reader(b), out = [];
  let n = 0;
  while (r.more) out.push(n += r.sint());
  return out;
};
var utf8 = new TextDecoder("utf-8", { fatal: true });
var text = (b) => {
  try {
    return utf8.decode(b);
  } catch {
    return bad("text that is not UTF-8");
  }
};
var KNOWN = /* @__PURE__ */ new Set(["OsmSchema-V0.6", "DenseNodes"]);
function readHeader(b) {
  const r = new Reader(b), h = { replicatedTo: null, box: null, program: null };
  for (let f; f = r.next({ 1: "b", 4: "b", 16: "b", 32: "n" }); ) {
    if (f === 1) {
      const c = new Reader(r.bytes()), v = [];
      for (let g; g = c.next({ 1: "n", 2: "n", 3: "n", 4: "n" }); ) v[g] = c.sint() / 1e9;
      if ([1, 2, 3, 4].some((i) => v[i] === void 0)) bad("bounding box without its four sides");
      h.box = { left: v[1], right: v[2], top: v[3], bottom: v[4] };
    } else if (f === 4) {
      const need = text(r.bytes());
      if (!KNOWN.has(need)) bad("needs a feature this reader does not have: " + need);
    } else if (f === 16) h.program = text(r.bytes()).slice(0, 80);
    else h.replicatedTo = r.uint() * 1e3;
  }
  return h;
}
function unpack(b) {
  const r = new Reader(b);
  let raw = null, size = -1, zlib = null;
  for (let f; f = r.next({ 1: "b", 2: "n", 3: "b", 4: "b", 5: "b", 6: "b", 7: "b" }); ) {
    if (f === 2) size = r.uint();
    else if (f === 1) raw = r.bytes();
    else if (f === 3) zlib = r.bytes();
    else bad("compressed in a way this reader does not have");
  }
  if (raw) return raw.length <= MAX_BLOB ? raw : bad("block too big");
  if (!zlib || size < 0 || size > MAX_BLOB) return bad("block without data or without a size");
  let out;
  try {
    out = inflateSync(zlib, { maxOutputLength: MAX_BLOB });
  } catch {
    return bad("block that does not decompress");
  }
  return out.length === size ? out : bad("block with the wrong size");
}
function headerOf(start) {
  if (start.length < 4) bad("not an OSM PBF file, or damaged");
  const n = Buffer.from(start.buffer, start.byteOffset, 4).readUInt32BE(0);
  if (!n || n > MAX_HEADER || 4 + n > start.length) bad("not an OSM PBF file, or damaged");
  const r = new Reader(start.subarray(4, 4 + n));
  let type = "", size = -1;
  for (let f; f = r.next({ 1: "b", 3: "n" }); ) f === 1 ? type = text(r.bytes()) : size = r.uint();
  if (type !== "OSMHeader" || size < 0 || 4 + n + size > start.length) bad("no whole header in the first bytes");
  return readHeader(unpack(start.subarray(4 + n, 4 + n + size)));
}
var PbfFile = class {
  fd;
  size;
  header;
  blocks = [];
  constructor(path) {
    this.fd = openSync(path, "r");
    try {
      this.size = fstatSync(this.fd).size;
      let at = 0, header = null;
      while (at < this.size) {
        const n = Buffer.from(this.read(at, 4)).readUInt32BE(0);
        if (!n || n > MAX_HEADER) bad("not an OSM PBF file, or damaged");
        const r = new Reader(this.read(at + 4, n));
        let type = "", size = -1;
        for (let f; f = r.next({ 1: "b", 3: "n" }); ) f === 1 ? type = text(r.bytes()) : size = r.uint();
        if (size < 0 || size > MAX_BLOB) bad("block with an impossible size");
        const from = at + 4 + n;
        if (from + size > this.size) bad("file cut short");
        if (type === "OSMHeader") {
          if (header) bad("two headers");
          header = readHeader(unpack(this.read(from, size)));
        } else if (type === "OSMData") {
          if (!header) bad("data before the header");
          this.blocks.push({ at: from, size, has: null });
        } else bad("a kind of block that is not known");
        at = from + size;
      }
      this.header = header ?? bad("no header");
      if (!this.blocks.length) bad("no data");
    } catch (e) {
      closeSync(this.fd);
      throw e;
    }
  }
  close() {
    closeSync(this.fd);
  }
  read(at, n) {
    const b = Buffer.allocUnsafe(n);
    for (let got = 0; got < n; ) {
      const k = readSync(this.fd, b, got, n - got, at + got);
      if (!k) bad("file cut short");
      got += k;
    }
    return b;
  }
  /** Goes through the file. `only` leaves out the blocks that an earlier reading saw have none of these. */
  visit(only2, v) {
    for (const b of this.blocks) {
      if (b.has && !only2.some((w) => b.has.has(w))) continue;
      b.has = readBlock(unpack(this.read(b.at, b.size)), only2, v);
    }
  }
};
function readBlock(b, only2, v) {
  const r = new Reader(b), strings = [], groups = [], has = /* @__PURE__ */ new Set();
  let grain = 100, dateGrain = 1e3, latFrom = 0, lonFrom = 0;
  for (let f; f = r.next({ 1: "b", 2: "b", 17: "n", 18: "n", 19: "n", 20: "n" }); ) {
    if (f === 1) {
      const s = new Reader(r.bytes());
      while (s.next({ 1: "b" })) strings.push(s.bytes());
    } else if (f === 2) groups.push(r.bytes());
    else if (f === 17) grain = r.uint();
    else if (f === 18) dateGrain = r.uint();
    else if (f === 19) latFrom = r.uint();
    else lonFrom = r.uint();
  }
  if (!grain || !dateGrain) bad("block without a scale");
  const degrees = (from, n) => Math.round((from + grain * n) / 100) / 1e7;
  const word = (i) => i < strings.length ? text(strings[i]) : bad("a word that is not in the list");
  const longest = Math.max(...[...v.values].map((x) => x.length)), values = /* @__PURE__ */ new Set();
  strings.forEach((s, i) => {
    if (s.length && s.length <= longest && v.values.has(Buffer.from(s.buffer, s.byteOffset, s.length).toString("latin1"))) values.add(i);
  });
  const tagsOf = (keys, vals) => (wanted) => {
    if (keys.length !== vals.length) bad("tags that do not pair up");
    const out = {};
    keys.forEach((k, i) => {
      const name = word(k);
      if (wanted.has(name)) out[name] = word(vals[i]);
    });
    return out;
  };
  const wants = (w) => only2.includes(w);
  for (const g of groups) {
    const e = new Reader(g);
    for (let f; f = e.next({ 1: "b", 2: "b", 3: "b", 4: "b" }); ) {
      const part = e.bytes();
      has.add(f < 3 ? "node" : f === 3 ? "way" : "relation");
      if (f === 2) {
        if (wants("node")) dense(part);
      } else if (f === 1 ? wants("node") : f === 3 ? wants("way") : wants("relation")) single(f, part);
    }
  }
  return has;
  function dense(part) {
    const d = new Reader(part);
    let ids = [], lats = [], lons = [], tags = new Uint8Array();
    for (let f; f = d.next({ 1: "b", 5: "b", 8: "b", 9: "b", 10: "b" }); ) {
      const x = d.bytes();
      if (f === 1) ids = running(x);
      else if (f === 8) lats = running(x);
      else if (f === 9) lons = running(x);
      else if (f === 10) tags = x;
      else if (v.edited) {
        const info = new Reader(x);
        for (let h; h = info.next({ 2: "b", 6: "b" }); ) {
          if (h === 6) {
            if (numbers(info.bytes()).includes(0)) bad("has deleted elements: a history file is not an extract");
          } else {
            let last = 0;
            for (const t2 of running(info.bytes())) if (t2 > last) last = t2;
            if (last) v.edited(last * dateGrain);
          }
        }
      }
    }
    if (ids.length !== lats.length || ids.length !== lons.length) bad("nodes without a position");
    const t = tags.length && v.node && values.size ? numbers(tags) : null;
    let at = 0;
    for (let i = 0; i < ids.length; i++) {
      const lat = degrees(latFrom, lats[i]), lon = degrees(lonFrom, lons[i]);
      v.position?.(ids[i], lat, lon);
      if (!t) continue;
      const keys = [], vals = [];
      let hit = false;
      for (; at < t.length && t[at] !== 0; at += 2) {
        if (at + 1 >= t.length) bad("tags that do not pair up");
        keys.push(t[at]);
        vals.push(t[at + 1]);
        hit ||= values.has(t[at + 1]);
      }
      if (at >= t.length) bad("fewer tags than nodes");
      at++;
      if (hit) v.node(ids[i], lat, lon, tagsOf(keys, vals));
    }
  }
  function single(kind, part) {
    const s = new Reader(part);
    let id = NaN, keys = [], vals = [], lat = NaN, lon = NaN, refs = new Uint8Array(), types = new Uint8Array();
    const fields = kind === 1 ? { 1: "n", 2: "b", 3: "b", 4: "b", 8: "n", 9: "n" } : kind === 3 ? { 1: "n", 2: "b", 3: "b", 4: "b", 8: "b" } : { 1: "n", 2: "b", 3: "b", 4: "b", 9: "b", 10: "b" };
    for (let f; f = s.next(fields); ) {
      if (f === 1) id = kind === 1 ? s.sint() : s.uint();
      else if (f === 2) keys = numbers(s.bytes());
      else if (f === 3) vals = numbers(s.bytes());
      else if (f === 4) {
        const info = new Reader(s.bytes());
        for (let h; h = info.next({ 2: "n", 6: "n" }); ) {
          const n = info.uint();
          if (h === 6) {
            if (!n) bad("has deleted elements: a history file is not an extract");
          } else if (n) v.edited?.(n * dateGrain);
        }
      } else if (kind === 1) f === 8 ? lat = degrees(latFrom, s.sint()) : lon = degrees(lonFrom, s.sint());
      else if (f === 10) types = Uint8Array.from(s.bytes());
      else refs = Uint8Array.from(s.bytes());
    }
    if (!Number.isFinite(id)) bad("an element without a number");
    const hit = vals.some((x) => values.has(x)), tags = tagsOf(keys, vals);
    if (kind === 1) {
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) bad("nodes without a position");
      v.position?.(id, lat, lon);
      if (hit) v.node?.(id, lat, lon, tags);
    } else if (kind === 3) v.way?.(id, () => running(refs), tags, hit);
    else if (hit) v.relation?.(id, () => {
      const ids = running(refs), t = numbers(types);
      if (ids.length !== t.length || t.some((x) => x > 2)) bad("relation members that do not pair up");
      return ids.map((ref, i) => ({ ref, type: ["node", "way", "relation"][t[i]] }));
    }, tags);
  }
}

// tools/extract/select.ts
var ExtractError = class extends Error {
};
var stop = (why) => {
  throw new ExtractError(why);
};
var VALUES = /* @__PURE__ */ new Set(["pub", "cafe", "restaurant", "museum", "gallery"]);
var iso = (t) => new Date(Math.floor(t / 1e3) * 1e3).toISOString().replace(".000Z", "Z");
function md5Of(path) {
  const fd = openSync2(path, "r"), h = createHash("md5"), b = Buffer.allocUnsafe(4 * 1024 * 1024);
  try {
    for (let n; n = readSync2(fd, b, 0, b.length, null); ) h.update(b.subarray(0, n));
  } finally {
    closeSync2(fd);
  }
  return h.digest("hex");
}
function md5In(list, file) {
  const found = new Set(list.split(/\r?\n/).flatMap((l) => {
    const m = /^([0-9a-f]{32})\s+\*?(\S+)$/i.exec(l.trim());
    return m && file.test(m[2]) ? [m[1].toLowerCase()] : [];
  }));
  return found.size === 1 ? [...found][0] : stop(found.size ? "a lista de verificação tem dois valores para o mesmo ficheiro" : "a lista de verificação não fala deste ficheiro");
}
function extractCity(path, city, source, md5List, at) {
  const centre = centreOf(city) ?? stop("cidade desconhecida: " + city), origin = originOf(source, city) ?? stop(`a fonte ${source} não está permitida para ${city}`);
  const md5 = md5In(md5List, origin.file);
  if (md5Of(path) !== md5) stop("o ficheiro não é o que a fonte publicou (MD5 diferente): está incompleto, danificado ou é de outro dia");
  const near = (p) => metresApart(centre, p) <= RADIUS_M;
  const elements = [], file = new PbfFile(path);
  const report = { kinds: {}, types: { node: 0, way: 0, relation: 0 }, partial: [], lastEdit: null, producer: file.header.replicatedTo };
  try {
    let lastEdit = 0, top = -90, bottom = 90, left = 180, right = -180;
    const ways = [];
    const relations = [];
    file.visit(["node", "way", "relation"], {
      values: VALUES,
      edited: (ms) => {
        if (ms > lastEdit) lastEdit = ms;
      },
      position: (_id, lat, lon) => {
        if (lat > top) top = lat;
        if (lat < bottom) bottom = lat;
        if (lon > right) right = lon;
        if (lon < left) left = lon;
      },
      node: (id, lat, lon, tags) => {
        const local = near({ lat, lon });
        if (local || pointOf(city, "node", id)) {
          const t = tags(TAGS);
          if (local && isWanted(t) || fitsPoint(city, "node", id, t, { lat, lon })) elements.push({ type: "node", id, lat, lon, tags: t });
        }
      },
      way: (id, refs, tags, hit) => {
        if (hit) {
          const t = tags(TAGS);
          if (isWanted(t) || pointOf(city, "way", id)) ways.push({ id, refs: refs(), tags: t });
        }
      },
      relation: (id, members, tags) => {
        const t = tags(TAGS);
        if (isWanted(t)) relations.push({ id, members: members(), tags: t });
      }
    });
    const up = RADIUS_M / 111e3, side = up / Math.cos(centre.lat * Math.PI / 180), box = file.header.box;
    const covers = (b) => b.left <= centre.lon - side && b.right >= centre.lon + side && b.bottom <= centre.lat - up && b.top >= centre.lat + up;
    if (!covers({ top, bottom, left, right }) || box && !covers(box)) stop("o extrato não cobre toda a zona de " + city);
    report.lastEdit = lastEdit || null;
    const said = report.producer;
    if (said === null && !lastEdit) stop("o extrato não diz de quando são os dados");
    if (said !== null && lastEdit && said - lastEdit > 48 * HOUR) stop(`as datas não batem certo: a fonte diz ${iso(said)}, a última edição é de ${iso(lastEdit)}`);
    if (Math.max(said ?? 0, lastEdit) > at + 5 * MIN) stop("o extrato tem datas no futuro: confirma o relógio deste computador");
    const asOf = said ?? lastEdit;
    if (at - asOf >= MAX_AGE) stop(`dados de ${iso(asOf)}: têm ${Math.floor((at - asOf) / DAY)} dias e o limite é menos de 7`);
    const lines = /* @__PURE__ */ new Map(), wantedWays = new Set(relations.flatMap((r) => r.members.filter((m) => m.type === "way").map((m) => m.ref)));
    if (wantedWays.size) file.visit(["way"], { values: VALUES, way: (id, refs) => {
      if (wantedWays.has(id)) lines.set(id, refs());
    } });
    const wanted = /* @__PURE__ */ new Set(), spots = /* @__PURE__ */ new Map();
    for (const w of ways) for (const n of w.refs) wanted.add(n);
    for (const l of lines.values()) for (const n of l) wanted.add(n);
    for (const r of relations) for (const m of r.members) if (m.type === "node") wanted.add(m.ref);
    if (wanted.size) file.visit(["node"], { values: /* @__PURE__ */ new Set(), position: (id, lat, lon) => {
      if (wanted.has(id)) spots.set(id, { lat, lon });
    } });
    const middle = (ids) => {
      let t = -90, b = 90, l = 180, r = -180, missing = 0, touches = false;
      for (const id of ids) {
        const p = spots.get(id);
        if (!p) {
          missing++;
          continue;
        }
        if (p.lat > t) t = p.lat;
        if (p.lat < b) b = p.lat;
        if (p.lon > r) r = p.lon;
        if (p.lon < l) l = p.lon;
        touches ||= near(p);
      }
      const whole = ids.length > 0 && !missing;
      return { whole, touches, center: { lat: Math.round((t + b) / 2 * 1e7) / 1e7, lon: Math.round((l + r) / 2 * 1e7) / 1e7 } };
    };
    for (const w of ways) {
      const m = middle(w.refs);
      if (!m.whole) {
        if (m.touches) stop(`o extrato está incompleto dentro da zona (way/${w.id})`);
        continue;
      }
      if (near(m.center) && isWanted(w.tags) || fitsPoint(city, "way", w.id, w.tags, m.center)) elements.push({ type: "way", id: w.id, center: m.center, tags: w.tags });
    }
    for (const r of relations) {
      const parts = r.members.filter((m2) => m2.type !== "relation");
      const m = middle(parts.flatMap((p) => p.type === "node" ? [p.ref] : lines.get(p.ref) ?? [NaN]));
      if (!m.whole) {
        if (m.touches) report.partial.push("relation/" + r.id);
        continue;
      }
      if (near(m.center)) elements.push({ type: "relation", id: r.id, center: m.center, tags: r.tags });
    }
    const order = { node: 0, way: 1, relation: 2 };
    elements.sort((a, b) => order[a.type] - order[b.type] || a.id - b.id);
    for (const e of elements) {
      report.types[e.type]++;
      const kind = e.tags.tourism === "museum" || e.tags.tourism === "gallery" ? e.tags.tourism : e.tags.amenity;
      report.kinds[kind] = (report.kinds[kind] ?? 0) + 1;
    }
    const out = {
      osm3s: { timestamp_osm_base: iso(asOf), copyright: `${CREDIT}. ${LICENCE}: ${LICENCE_URL}` },
      elements,
      extract: {
        format: 1,
        city,
        centre,
        radius: RADIUS_M,
        source: { name: source, url: origin.url, md5, bytes: file.size },
        dated_by: said === null ? "last_edit" : "producer",
        made_at: iso(at),
        licence: LICENCE,
        licence_url: LICENCE_URL,
        attribution: CREDIT,
        sha256: hashOf(elements)
      }
    };
    const seen = checkExtract(city, JSON.parse(JSON.stringify(out)), at);
    if (!seen.ok) stop(seen.why === "empty" ? "nenhum café, restaurante, museu ou galeria na zona: não é de fiar" : "o resultado não passa na verificação: " + seen.why);
    return { out, report };
  } finally {
    file.close();
  }
}

// tools/extract/build.ts
function buildCity(city, source, from, out, at) {
  const base = join(from, `${source}-${city}.osm.pbf`), to = join(out, city + ".json");
  for (const f of [base, base + ".md5"]) if (!existsSync(f)) throw Error("falta o ficheiro " + f);
  const { out: made, report } = extractCity(base, city, source, readFileSync(base + ".md5", "utf8"), at);
  const asOf = made.osm3s.timestamp_osm_base;
  if (existsSync(to)) {
    let before = "";
    try {
      before = String(JSON.parse(readFileSync(to, "utf8")).osm3s.timestamp_osm_base);
    } catch {
    }
    if (before > asOf) throw Error(`já há um ficheiro mais recente (${before}); este é de ${asOf}`);
  }
  mkdirSync(out, { recursive: true });
  const part = `${to}.${process.pid}.part`;
  try {
    writeFileSync(part, JSON.stringify(made));
    renameSync(part, to);
  } finally {
    rmSync(part, { force: true });
  }
  const kinds = Object.entries(report.kinds).map(([k, n]) => `${n} ${k}`).join(", ");
  return `${city}: ${made.elements.length} locais (${kinds}), dados de ${asOf}, data ${made.extract.dated_by === "producer" ? "dada pela fonte" : "da última edição no ficheiro"}` + (report.partial.length ? `. De fora, por não estarem inteiros: ${report.partial.join(", ")}` : "");
}
var started = (url, name) => !!process.argv[1] && url === pathToFileURL(process.argv[1]).href && new RegExp(`/${name}\\.m?[jt]s$`).test(url);
var arg = (k) => {
  const i = process.argv.indexOf("--" + k);
  return i < 0 ? null : process.argv[i + 1] ?? null;
};
if (started(import.meta.url, "build")) {
  let failed = false;
  for (const city of (arg("city") ?? "lisbon,dublin").split(",").map((c) => c.trim())) {
    try {
      console.log(buildCity(city, arg("source") ?? "bbbike", arg("from") ?? "extratos", arg("out") ?? "locais", Date.now()));
    } catch (e) {
      failed = true;
      console.error(`${city}: RECUSADO. ${e.message}`);
    }
  }
  process.exitCode = failed ? 1 : 0;
}

// tools/extract/download.ts
import { closeSync as closeSync3, existsSync as existsSync2, mkdirSync as mkdirSync2, openSync as openSync3, readFileSync as readFileSync2, renameSync as renameSync2, rmSync as rmSync2, writeFileSync as writeFileSync2, writeSync } from "node:fs";
import { join as join2 } from "node:path";
var MAX = 15e8;
async function get(url, request, ms, headers = {}, fine = [200]) {
  const host = new URL(url).host;
  for (let i = 0; i < 4; i++) {
    const res = await request(url, { redirect: "manual", headers: { ...headers, "User-Agent": "Notai-extract/1.0 (+https://notaiapp.tech)" }, signal: AbortSignal.timeout(ms) });
    if (res.status < 300 || res.status > 399) {
      if (!fine.includes(res.status) || !res.body) throw Error("a fonte respondeu " + res.status);
      return res;
    }
    const to = new URL(res.headers.get("location") ?? "", url);
    if (to.protocol !== "https:" || to.host !== host) throw Error("a fonte manda para outro sítio (" + to.host + "): não segui");
    url = to.href;
  }
  throw Error("demasiados reencaminhamentos");
}
async function downloadCity(city, source, dir, at, request = fetch) {
  const origin = originOf(source, city);
  if (!origin) throw Error(`a fonte ${source} não está permitida para ${city}`);
  const base = join2(dir, `${source}-${city}.osm.pbf`), log = base + ".log.json", part = base + ".part";
  mkdirSync2(dir, { recursive: true });
  const last = existsSync2(log) ? JSON.parse(readFileSync2(log, "utf8")) : null;
  const wait = last ? last.at + (last.ok ? 3 * DAY : 6 * HOUR) - at : 0;
  if (wait > 0) throw Error(`${last.ok ? "já foi descarregado" : "falhou"} há pouco: espera mais ${Math.ceil(wait / HOUR)} h`);
  writeFileSync2(log, JSON.stringify({ at, ok: false }));
  try {
    const list = await (await get(origin.checksum, request, 3e4)).text();
    const md5 = md5In(list.slice(0, 1e5), origin.file);
    const res = await get(origin.url, request, HOUR);
    const said = Number(res.headers.get("content-length"));
    if (said > MAX) throw Error("ficheiro demasiado grande");
    const fd = openSync3(part, "w");
    let size = 0;
    try {
      for await (const chunk of res.body) {
        if ((size += chunk.length) > MAX) throw Error("ficheiro demasiado grande");
        for (let done = 0; done < chunk.length; ) done += writeSync(fd, chunk, done);
      }
    } finally {
      closeSync3(fd);
    }
    if (said && size !== said) throw Error("download incompleto");
    if (md5Of(part) !== md5) throw Error("o ficheiro não corresponde ao MD5 da fonte: pode estar a ser atualizado agora");
    renameSync2(part, base);
    writeFileSync2(base + ".md5", list);
    writeFileSync2(log, JSON.stringify({ at, ok: true }));
    return `${city}: ${(size / 1e6).toFixed(0)} MB de ${origin.url}`;
  } finally {
    rmSync2(part, { force: true });
  }
}
if (started(import.meta.url, "download")) {
  for (const city of (arg("city") ?? "lisbon,dublin").split(",").map((c) => c.trim())) {
    try {
      console.log(await downloadCity(city, arg("source") ?? "bbbike", arg("to") ?? "extratos", Date.now()));
    } catch (e) {
      process.exitCode = 1;
      console.error(`${city}: NÃO DESCARREGADO. ${e.message}`);
    }
  }
}

// tools/maps/renew.ts
var RULES = {
  /** A file younger than this is left alone: no request at all. Four days make one BBBike and one Geofabrik a week. */
  renewAfter: 4 * DAY,
  /** BBBike (weekly, small) is only worth it while its data is this young. After that, Geofabrik (daily, larger). */
  bbbikeUpTo: 60 * HOUR,
  /** After a failure, the same source is not asked for the same city again before this, whatever starts the run. */
  rest: 20 * HOUR,
  /** Less than this left means that renewals have been failing. */
  soon: 48 * HOUR,
  /** No new city is started after this long, so that what is done is always saved. */
  budget: 100 * MIN
};
var CITIES = [...new Set(routes.map((r) => r.city))];
var iso2 = (t) => new Date(Math.floor(t / 1e3) * 1e3).toISOString().replace(".000Z", "Z");
var read = (path) => {
  try {
    return JSON.parse(readFileSync3(path, "utf8"));
  } catch {
    return null;
  }
};
function save(path, text2) {
  writeFileSync3(path + ".part", text2);
  renameSync3(path + ".part", path);
}
async function dateAt(source, city, request) {
  try {
    const res = await get(originOf(source, city).url, request, 3e4, { Range: "bytes=0-65535" }, [200, 206]);
    const parts = [];
    let size = 0;
    for await (const c of res.body) {
      parts.push(c);
      if ((size += c.length) >= 65536) break;
    }
    return headerOf(Buffer.concat(parts)).replicatedTo;
  } catch {
    return null;
  }
}
async function renewAll(dir, at, request = fetch, clock = Date.now, say = console.log) {
  mkdirSync3(dir, { recursive: true });
  const begun = clock(), asked = [], late = [];
  const old = read(join3(dir, "index.json"));
  const have = new Map(CITIES.map((city) => {
    const raw = read(join3(dir, city + ".json"));
    const asOf = Date.parse(raw?.osm3s?.timestamp_osm_base ?? "");
    const whole = Number.isFinite(asOf) && checkExtract(city, raw, Math.max(asOf, Date.parse(raw.extract?.made_at ?? "") || 0)).ok;
    if (!whole) rmSync3(join3(dir, city + ".json"), { force: true });
    return [city, whole ? { asOf, source: raw.extract.source.name } : { asOf: 0, source: null }];
  }));
  const cities = {};
  for (const city of CITIES) {
    const was = old?.cities?.[city];
    cities[city] = { as_of: null, source: null, error: was?.error === "download" || was?.error === "content" ? was.error : null, tried: { ...was?.tried } };
  }
  const work = mkdtempSync(join3(tmpdir(), "maps-"));
  try {
    for (const city of [...CITIES].sort((a, b) => have.get(a).asOf - have.get(b).asOf)) {
      const row = cities[city], now = have.get(city);
      if (at - now.asOf < RULES.renewAfter) {
        row.error = null;
        continue;
      }
      if (clock() - begun > RULES.budget) {
        say(`${city}: fica para a próxima, acabou o tempo desta`);
        continue;
      }
      const rested = (s) => at - (row.tried[s] ?? 0) >= RULES.rest;
      const weekly = await dateAt("bbbike", city, request);
      const newer = weekly !== null && weekly > now.asOf && at - weekly < MAX_AGE;
      const order = newer && at - weekly <= RULES.bbbikeUpTo ? ["bbbike", "geofabrik"] : newer ? ["geofabrik", "bbbike"] : ["geofabrik"];
      for (const source of order.filter(rested)) {
        const place = join3(work, "in");
        let step = "download";
        asked.push(`${source}:${city}`);
        row.tried[source] = at;
        try {
          say(await downloadCity(city, source, place, at, request));
          step = "content";
          say(buildCity(city, source, place, dir, at));
          const made = read(join3(dir, city + ".json"));
          have.set(city, { asOf: Date.parse(made.osm3s.timestamp_osm_base), source });
          row.error = null;
          row.tried = {};
          break;
        } catch (e) {
          row.error = step;
          say(`${city}: ${source} não serviu. ${e.message}`);
        } finally {
          rmSync3(place, { recursive: true, force: true });
        }
      }
    }
  } finally {
    rmSync3(work, { recursive: true, force: true });
  }
  for (const city of CITIES) {
    const { asOf, source } = have.get(city);
    if (asOf) Object.assign(cities[city], { as_of: iso2(asOf), source });
    if (at - asOf >= MAX_AGE - RULES.soon) late.push(city);
  }
  const index = { format: 1, made_at: iso2(at), cities };
  save(join3(dir, "index.json"), JSON.stringify(index, null, 1) + "\n");
  return { index, late, asked };
}
if (started(import.meta.url, "renew")) {
  const { late, asked } = await renewAll(arg("dir") ?? "maps", Date.now());
  if (!asked.length) console.log("Nada a renovar.");
  if (late.length) {
    console.error("A expirar ou em falta: " + late.join(", "));
    process.exitCode = 1;
  }
}
export {
  CITIES,
  RULES,
  dateAt,
  renewAll
};
