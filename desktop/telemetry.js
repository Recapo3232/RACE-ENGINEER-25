/* Race Engineer 25 · lector de telemetría UDP de F1 25 (formato 2025) para la versión de PC.
   Es la misma lógica que Telemetry.java / Store.java de la app Android, en Node.js. */
"use strict";
const fs = require("fs");
const path = require("path");
const dgram = require("dgram");

const FORMAT = 2025, NCARS = 22, HDR = 29;
const LAP_SZ = 57, TEL_SZ = 60, MOT_SZ = 60, SET_SZ = 50, STA_SZ = 55;
const MAX_TRACES = 300;

class Store {
  constructor(dir) {
    this.laps = path.join(dir, "laps.jsonl");
    this.traces = path.join(dir, "traces");
    fs.mkdirSync(this.traces, { recursive: true });
  }
  saveLap(lapJson, traceJson, id) {
    try { fs.appendFileSync(this.laps, lapJson + "\n", "utf8"); } catch (e) {}
    if (traceJson) {
      try { fs.writeFileSync(path.join(this.traces, id + ".json"), traceJson, "utf8"); } catch (e) {}
      this.prune();
    }
  }
  lapsAfter(after) {
    const out = [];
    try {
      for (const line of fs.readFileSync(this.laps, "utf8").split("\n")) {
        if (!line) continue;
        const m = line.match(/"ts":(\d+)/);
        if (!m || +m[1] <= after) continue;
        out.push(line);
      }
    } catch (e) {}
    return "[" + out.join(",") + "]";
  }
  importLaps(json) {
    try {
      const o = JSON.parse(json), inp = o.laps || [], tr = o.traces || {};
      let lines = [];
      try { lines = fs.readFileSync(this.laps, "utf8").split("\n").filter(Boolean); } catch (e) {}
      const ids = new Set(lines.map(l => { try { return JSON.parse(l).id; } catch (e) { return null; } }));
      let n = 0;
      for (const l of inp) {
        if (!l || !/^[0-9a-z]+$/.test(l.id || "") || ids.has(l.id)) continue;
        if (tr[l.id]) fs.writeFileSync(path.join(this.traces, l.id + ".json"), JSON.stringify(tr[l.id]), "utf8"); else l.tr = 0;
        lines.push(JSON.stringify(l)); ids.add(l.id); n++;
      }
      if (!n) return 0;
      const ts = s => { const m = s.match(/"ts":(\d+)/); return m ? +m[1] : 0; };
      lines.sort((a, b) => ts(a) - ts(b));
      fs.writeFileSync(this.laps, lines.join("\n") + "\n", "utf8");
      this.prune();
      return n;
    } catch (e) { return -1; }
  }
  trace(id) {
    if (!id || !/^[0-9a-z]+$/.test(id)) return "null";
    try { return fs.readFileSync(path.join(this.traces, id + ".json"), "utf8"); } catch (e) { return "null"; }
  }
  bytesUsed() {
    let t = 0;
    try { t += fs.statSync(this.laps).size; } catch (e) {}
    try { for (const f of fs.readdirSync(this.traces)) t += fs.statSync(path.join(this.traces, f)).size; } catch (e) {}
    return t;
  }
  clear() {
    try { fs.unlinkSync(this.laps); } catch (e) {}
    try { for (const f of fs.readdirSync(this.traces)) fs.unlinkSync(path.join(this.traces, f)); } catch (e) {}
  }
  prune() {
    try {
      const fsx = fs.readdirSync(this.traces).map(f => ({ f, t: fs.statSync(path.join(this.traces, f)).mtimeMs }));
      if (fsx.length <= MAX_TRACES) return;
      fsx.sort((a, b) => a.t - b.t);
      for (let i = 0; i < fsx.length - MAX_TRACES; i++) fs.unlinkSync(path.join(this.traces, fsx[i].f));
    } catch (e) {}
  }
}

class Telemetry {
  constructor(dir) {
    this.store = new Store(dir);
    this.packets = 0; this.wrongFormat = 0; this.lastPacketMs = 0; this.lastFormat = -1; this.ring = [];
    this.sessionUID = 0n; this.trackId = -1; this.sessionType = -1; this.weather = 0; this.trackTemp = 0; this.airTemp = 0; this.totalLaps = 0; this.trackLength = 0;
    this.speed = 0; this.gear = 0; this.rpm = 0; this.throttle = 0; this.brake = 0; this.drs = 0; this.steer = 0; this.ers = -1; this.ersMode = 0;
    this.lapNum = 0; this.curLapMs = 0; this.lastLapMs = 0; this.sector = 0; this.s1 = 0; this.s2 = 0; this.position = 0; this.driverStatus = 0; this.pitStatus = 0; this.invalid = 0;
    this.lapDist = 0; this.posX = 0; this.posZ = 0; this.tyreSurf = [0, 0, 0, 0]; this.tyrePress = [0, 0, 0, 0]; this.lapsSaved = 0;
    this.prevLapNum = -1; this.prevS1 = 0; this.prevS2 = 0; this.prevInvalid = 0; this.prevStatus = 0; this.prevPit = 0;
    this.trace = []; this.lastSampleTime = -1; this.setup = null;
    this.sock = null; this.listening = false; this.error = "";
  }
  start(port) {
    if (this.sock) return;
    this.error = "";
    const s = dgram.createSocket({ type: "udp4", reuseAddr: true });
    s.on("message", (buf) => { try { this.handle(buf, Date.now()); } catch (e) {} });
    s.on("error", (e) => { this.error = "No se pudo abrir el puerto " + port + ": " + e.message; this.listening = false; try { s.close(); } catch (x) {} this.sock = null; });
    s.on("listening", () => { this.listening = true; });
    s.bind(port);
    this.sock = s;
  }
  stop() { if (this.sock) { try { this.sock.close(); } catch (e) {} this.sock = null; } this.listening = false; }

  handle(b, now) {
    if (b.length < HDR) return;
    const format = b.readUInt16LE(0);
    this.lastFormat = format; this.lastPacketMs = now; this.packets++;
    this.ring.push(now); if (this.ring.length > 64) this.ring.shift();
    if (format !== FORMAT) { this.wrongFormat++; return; }
    const id = b.readUInt8(6), uid = b.readBigUInt64LE(7), sTime = b.readFloatLE(15), player = b.readUInt8(27);
    if (uid !== this.sessionUID && uid !== 0n) this.newSession(uid);
    if (player >= NCARS) return;
    switch (id) {
      case 0: this.motion(b, player); break;
      case 1: this.session(b); break;
      case 2: this.lapData(b, player, now); break;
      case 5: this.setups(b, player); break;
      case 6: this.carTelemetry(b, player, sTime); break;
      case 7: this.carStatus(b, player); break;
    }
  }
  pps(now) { return this.ring.filter(t => now - t <= 1000).length; }
  newSession(uid) { this.sessionUID = uid; this.prevLapNum = -1; this.trace = []; this.lastSampleTime = -1; this.setup = null; }
  session(b) {
    if (b.length < 37) return;
    this.weather = b.readUInt8(29); this.trackTemp = b.readInt8(30); this.airTemp = b.readInt8(31);
    this.totalLaps = b.readUInt8(32); this.trackLength = b.readUInt16LE(33); this.sessionType = b.readUInt8(35); this.trackId = b.readInt8(36);
  }
  motion(b, p) { const o = HDR + p * MOT_SZ; if (b.length < o + 12) return; this.posX = b.readFloatLE(o); this.posZ = b.readFloatLE(o + 8); }
  carTelemetry(b, p, sTime) {
    const o = HDR + p * TEL_SZ; if (b.length < o + TEL_SZ) return;
    this.speed = b.readUInt16LE(o); this.throttle = Math.round(b.readFloatLE(o + 2) * 100); this.steer = Math.round(b.readFloatLE(o + 6) * 100);
    this.brake = Math.round(b.readFloatLE(o + 10) * 100); this.gear = b.readInt8(o + 15); this.rpm = b.readUInt16LE(o + 16); this.drs = b.readUInt8(o + 18);
    const ts = [], tp = [];
    for (let k = 0; k < 4; k++) { ts.push(b.readUInt8(o + 30 + k)); tp.push(b.readFloatLE(o + 40 + k * 4)); }
    this.tyreSurf = ts; this.tyrePress = tp;
    if (this.prevLapNum > 0 && this.lapDist >= 0.5 && this.driverStatus !== 0 && (this.lastSampleTime < 0 || sTime - this.lastSampleTime >= 0.04 || sTime < this.lastSampleTime)) {
      this.lastSampleTime = sTime;
      if (this.trace.length <= 12000) this.trace.push([Math.round(this.lapDist), this.speed, this.throttle, this.brake, this.gear, Math.round(this.posX * 10), Math.round(this.posZ * 10), this.curLapMs, this.steer, this.ers, this.rpm]);
    }
  }
  carStatus(b, p) {
    const o = HDR + p * STA_SZ; if (b.length < o + STA_SZ) return;
    const e = b.readFloatLE(o + 37);
    if (e >= 0 && e <= 4.5e6) { this.ers = Math.round(e / 4.0e6 * 100); this.ersMode = b.readUInt8(o + 41); }
  }
  setups(b, p) {
    const o = HDR + p * SET_SZ; if (b.length < o + SET_SZ) return;
    const u = k => b.readUInt8(o + k), f = k => b.readFloatLE(o + k);
    const s = [u(0), u(1), u(2), u(3), f(4), f(8), f(12), f(16), u(20), u(21), u(22), u(23), u(24), u(25), u(26), u(27), f(41), f(37), f(33), f(29)];
    if (s[0] <= 50 && s[1] <= 50 && s[14] >= 50) this.setup = s;
  }
  lapData(b, p, now) {
    const o = HDR + p * LAP_SZ; if (b.length < o + LAP_SZ) return;
    const last = b.readUInt32LE(o), cur = b.readUInt32LE(o + 4);
    const s1v = b.readUInt16LE(o + 8) + b.readUInt8(o + 10) * 60000, s2v = b.readUInt16LE(o + 11) + b.readUInt8(o + 13) * 60000;
    const dist = b.readFloatLE(o + 20), pos = b.readUInt8(o + 32), lap = b.readUInt8(o + 33), pit = b.readUInt8(o + 34);
    const sec = b.readUInt8(o + 36), inv = b.readUInt8(o + 37), status = b.readUInt8(o + 44);
    if (lap === this.prevLapNum && dist < this.lapDist - 30) { const d = Math.round(dist); while (this.trace.length && this.trace[this.trace.length - 1][0] > d) this.trace.pop(); }
    if (this.prevLapNum > 0 && lap === this.prevLapNum + 1 && last > 0) this.completeLap(this.prevLapNum, last, this.prevS1, this.prevS2, this.prevInvalid, this.prevStatus, this.prevPit, now);
    if (lap !== this.prevLapNum) { this.trace = []; this.lastSampleTime = -1; this.prevS1 = 0; this.prevS2 = 0; this.prevPit = 0; }
    this.lastLapMs = last; this.curLapMs = cur; this.lapDist = dist; this.position = pos; this.lapNum = lap;
    this.pitStatus = pit; this.sector = sec; this.invalid = inv; this.driverStatus = status; this.s1 = s1v; this.s2 = s2v;
    this.prevLapNum = lap; if (s1v > 0) this.prevS1 = s1v; if (s2v > 0) this.prevS2 = s2v;
    this.prevInvalid = inv; this.prevStatus = status; this.prevPit = Math.max(this.prevPit, pit);
  }
  completeLap(lap, ms, a, c, inv, status, pit, now) {
    const s3 = a > 0 && c > 0 && ms > a + c ? ms - a - c : 0;
    let type = status === 3 ? "out" : status === 2 ? "in" : "fly"; if (pit > 0 && type === "fly") type = "pit";
    const id = now.toString(36), hasTrace = this.trace.length > 20;
    const j = { id, ts: now, sid: this.sessionUID.toString(16), track: this.trackId, stype: this.sessionType, weather: this.weather, lap, ms, s1: a, s2: c, s3, inv, type, pos: this.position, tlen: this.trackLength };
    if (this.setup) j.setup = this.setup.map(v => Number.isInteger(v) ? v : +v.toFixed(2));
    j.tr = hasTrace ? 1 : 0;
    let tj = null;
    if (hasTrace) {
      const keys = ["d", "v", "t", "b", "g", "x", "z", "m", "s", "e", "r"], o = {};
      keys.forEach((k, i) => { o[k] = this.trace.map(r => r[i]); });
      tj = JSON.stringify(o);
    }
    this.store.saveLap(JSON.stringify(j), tj, id);
    this.lapsSaved++;
  }
  bytes(now) { if (!this._bt || now - this._bt > 10000) { this._bt = now; this._b = this.store.bytesUsed(); } return this._b; }
  statusJson(now, ip, port) {
    return JSON.stringify({
      listening: this.listening, ip: ip || "", port, packets: this.packets, pps: this.pps(now), age: this.lastPacketMs ? now - this.lastPacketMs : -1,
      format: this.lastFormat, wrong: this.wrongFormat, track: this.trackId, stype: this.sessionType, weather: this.weather, ttemp: this.trackTemp, atemp: this.airTemp,
      tlaps: this.totalLaps, speed: this.speed, gear: this.gear, rpm: this.rpm, thr: this.throttle, brk: this.brake, drs: this.drs, ers: this.ers, lap: this.lapNum,
      cur: this.curLapMs, last: this.lastLapMs, sector: this.sector, pos: this.position, inv: this.invalid, status: this.driverStatus, saved: this.lapsSaved,
      tsurf: this.tyreSurf, tpress: this.tyrePress.map(v => +v.toFixed(1)), setup: !!this.setup, error: this.error, bytes: this.bytes(now), pc: true
    });
  }
}
module.exports = { Telemetry };
