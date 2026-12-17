// Minimal GDB remote-protocol client for DuckStation's GDB server.
// Used by ds.js to read (and later write) PS1 memory while the game runs.

const net = require("net");

const RAM_BASE = 0x80000000;
const RAM_SIZE = 0x200000; // 2 MB main RAM

function checksum(s) {
  let c = 0;
  for (const ch of s) c = (c + ch.charCodeAt(0)) & 0xff;
  return c.toString(16).padStart(2, "0");
}

class Gdb {
  constructor(port = 2345, host = "127.0.0.1") {
    this.port = port;
    this.host = host;
    this.buf = "";
    this.waiters = [];
  }

  connect(timeoutMs = 5000) {
    return new Promise((resolve, reject) => {
      this.sock = net.connect(this.port, this.host);
      const t = setTimeout(() => reject(new Error("GDB connect timeout (is DuckStation running with the GDB server on?)")), timeoutMs);
      this.sock.on("connect", () => { clearTimeout(t); resolve(); });
      this.sock.on("error", (e) => { clearTimeout(t); reject(e); });
      this.sock.on("data", (d) => { this.buf += d.toString("latin1"); this.pump(); });
    });
  }

  // Pull complete "$...#xx" packets out of the buffer; acks ("+") are dropped.
  pump() {
    for (;;) {
      this.buf = this.buf.replace(/^[+-]+/, "");
      const start = this.buf.indexOf("$");
      if (start < 0) return;
      const end = this.buf.indexOf("#", start);
      if (end < 0 || this.buf.length < end + 3) return;
      // Run-length encoding: "X*N" repeats X (N's code - 29) more times.
      const body = this.buf.slice(start + 1, end)
        .replace(/(.)\*(.)/g, (_, ch, n) => ch.repeat(n.charCodeAt(0) - 29 + 1));
      this.buf = this.buf.slice(end + 3);
      this.sock.write("+");
      const w = this.waiters.shift();
      if (w) w(body);
    }
  }

  send(cmd, timeoutMs = 5000) {
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error(`GDB timeout on '${cmd.slice(0, 20)}'`)), timeoutMs);
      this.waiters.push((body) => { clearTimeout(t); resolve(body); });
      this.sock.write(`$${cmd}#${checksum(cmd)}`);
    });
  }

  async read(addr, len, chunk = 0x800) {
    const out = Buffer.alloc(len);
    for (let off = 0; off < len; off += chunk) {
      const n = Math.min(chunk, len - off);
      const hex = await this.send(`m${((addr + off) >>> 0).toString(16)},${n.toString(16)}`);
      if (hex.startsWith("E")) throw new Error(`read error ${hex} at ${(addr + off).toString(16)}`);
      Buffer.from(hex, "hex").copy(out, off);
    }
    return out;
  }

  async write(addr, bytes) {
    const r = await this.send(`M${addr.toString(16)},${bytes.length.toString(16)}:${Buffer.from(bytes).toString("hex")}`);
    if (r !== "OK") throw new Error(`write failed: ${r}`);
  }

  // kind: "w" write, "r" read, "a" access, "x" execute (breakpoint). len: 1, 2 or 4.
  async watch(kind, addr, len, on = true) {
    const type = { x: 0, w: 2, r: 3, a: 4 }[kind];
    const r = await this.send(`${on ? "Z" : "z"}${type},${addr.toString(16)},${len}`);
    if (r !== "OK") throw new Error(`watchpoint ${on ? "set" : "clear"} failed: ${r || "(not supported)"}`);
  }

  // Resume and wait until the CPU stops (breakpoint/watchpoint hit). Returns the stop reply.
  cont(timeoutMs) { return this.send("c", timeoutMs); }

  // MIPS register file as GDB orders it: r0-r31, sr, lo, hi, bad, cause, pc.
  async regs() {
    const hex = await this.send("g");
    const v = [];
    for (let i = 0; i + 8 <= hex.length; i += 8) {
      const s = hex.slice(i, i + 8); // "xxxxxxxx" = register not available
      v.push(/^[0-9a-f]{8}$/i.test(s) ? Buffer.from(s, "hex").readUInt32LE(0) : null);
    }
    const names = ["zero", "at", "v0", "v1", "a0", "a1", "a2", "a3", "t0", "t1", "t2", "t3", "t4", "t5", "t6", "t7",
      "s0", "s1", "s2", "s3", "s4", "s5", "s6", "s7", "t8", "t9", "k0", "k1", "gp", "sp", "fp", "ra",
      "sr", "lo", "hi", "bad", "cause", "pc"];
    const out = {};
    names.forEach((n, i) => { out[n] = v[i]; });
    return out;
  }

  close() { this.sock.end(); this.sock.destroy(); }
}

module.exports = { Gdb, RAM_BASE, RAM_SIZE };
