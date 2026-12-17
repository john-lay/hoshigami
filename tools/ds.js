#!/usr/bin/env node
// DuckStation automation for Hoshigami development.
//
//   node tools/ds.js setup             apply automation settings to settings.ini
//   node tools/ds.js start [state]     boot the disc (or load a save state file)
//   node tools/ds.js stop              close DuckStation
//   node tools/ds.js status            is it running? window title
//   node tools/ds.js log [regex] [-n N]  show log lines (last N, default 40)
//   node tools/ds.js shot [out.png]    screenshot the game window
//   node tools/ds.js wait <secs>       wait (emulator keeps running)
//   node tools/ds.js wait-log <regex> [timeout secs]  wait until the log matches
//   node tools/ds.js press <step...>   press pad buttons, e.g.  press start 1000 down*2 cross:300
//       step = button[:hold ms][*repeat] or a bare number = pause in ms
//       buttons: up down left right cross circle square triangle start select l1 r1 l2 r2
//   node tools/ds.js save <name>       save state to states/<name>.sav
//   node tools/ds.js load <name>       load it (boots into it if not running)
//   node tools/ds.js states            list saved states
//   node tools/ds.js card <file>       memory card in slot 1 (.mcd/.mcr raw or DexDrive .gme)
//   node tools/ds.js hotkey <name>     press a DuckStation hotkey, e.g. TogglePause
//   node tools/ds.js dump <name>       save all 2 MB of RAM to out/ram/<name>.bin
//   node tools/ds.js diff <a> <b> [c]  bytes that differ (with c: changed, then changed back)
//   node tools/ds.js peek <addr> [len hex]   read RAM, e.g. peek 800ff82c 10
//   node tools/ds.js poke <addr> <hex>       write RAM, e.g. poke 800ff82f 01
//   node tools/ds.js watch <addr> <w|r|a|x> [len] [secs] [-- press steps]   (x = execute)
//       stop when the game writes/reads the address; prints where in the code
//   node tools/ds.js trace <addr> <w|r|a> [len] [hits]  list every code location touching addr
//   node tools/ds.js dis <addr> [count]      disassemble count instructions (default 32)
//   node tools/ds.js func <addr>             disassemble the whole function containing addr
//
// press briefly takes keyboard focus for the DuckStation window, then gives it back.
// Paths are fixed to this repo's layout (tools/duckstation, game/).

const fs = require("fs");
const path = require("path");
const { spawn, execFileSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const DS_DIR = path.join(ROOT, "tools", "duckstation");
const EXE = path.join(DS_DIR, "duckstation-qt-x64-ReleaseLTCG.exe");
const INI = path.join(DS_DIR, "settings.ini");
const LOG = path.join(DS_DIR, "duckstation.log");
// DS_CUE overrides the disc, e.g. the release image from tools/make-disc.js.
const CUE = process.env.DS_CUE || path.join(ROOT, "game", "Hoshigami - Ruining Blue Earth", "Hoshigami - Ruining Blue Earth.cue");
const SHOTS = path.join(ROOT, "out", "shots");
const PROC = "duckstation-qt-x64-ReleaseLTCG";
const STATES = path.join(ROOT, "states");
const SERIAL = "SLUS-01375";

// Settings the automation relies on. Everything else stays as DuckStation wrote it.
const SETTINGS = {
  Main: {
    SetupWizardIncomplete: "false",
    ConfirmPowerOff: "false",     // no "are you sure" dialog when we stop it
    SaveStateOnExit: "false",     // every run starts from a known state
    PauseOnFocusLoss: "false",    // keep running while the terminal has focus
    DisableBackgroundInput: "false",
    FastForwardSpeed: "4",        // "hotkey ToggleFastForward" runs at 4x
  },
  Hotkeys: { ToggleFastForward: "Keyboard/F5" },
  AutoUpdater: { CheckAtStartup: "false" },
  Logging: { LogToFile: "true", LogLevel: "Info", LogFileTimestamps: "false" },
  CDROM: { LoadImagePatches: "true" }, // apply <cue name>.ppf next to the disc
  Display: { ShowOSDMessages: "false" }, // keep pop-ups out of screenshots; they are in the log anyway
  Debug: { EnableGDBServer: "true", GDBServerPort: "2345" },
};

function ps(script, env = {}) {
  return execFileSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", script], {
    encoding: "utf8",
    env: { ...process.env, ...env },
  }).trim();
}

function setIni(file, changes) {
  let lines = fs.existsSync(file) ? fs.readFileSync(file, "utf8").split(/\r?\n/) : [];
  for (const [section, kv] of Object.entries(changes)) {
    let start = lines.findIndex((l) => l.trim() === `[${section}]`);
    if (start < 0) {
      if (lines.length && lines[lines.length - 1] !== "") lines.push("");
      lines.push(`[${section}]`, "");
      start = lines.length - 2;
    }
    let end = lines.findIndex((l, i) => i > start && /^\[.*\]$/.test(l.trim()));
    if (end < 0) end = lines.length;
    for (const [key, value] of Object.entries(kv)) {
      const i = lines.findIndex((l, j) => j > start && j < end && l.split("=")[0].trim() === key);
      if (i >= 0) lines[i] = `${key} = ${value}`;
      else {
        let at = end;
        while (at > start + 1 && lines[at - 1].trim() === "") at--;
        lines.splice(at, 0, `${key} = ${value}`);
        end++;
      }
    }
  }
  fs.writeFileSync(file, lines.join("\r\n"));
}

function pid() {
  const out = ps(`(Get-Process -Name '${PROC}' -ErrorAction SilentlyContinue | Select-Object -First 1).Id`);
  return out ? Number(out) : null;
}

// Put a memory card image in slot 1. Accepts raw cards (.mcd/.mcr/.srm, 128 KB) and
// DexDrive .gme files (3904-byte header + raw card). Restart DuckStation afterwards.
const CARD = path.join(DS_DIR, "memcards", "hack_card1.mcd");
function card(file) {
  if (!file) {
    console.error("usage: card <file.gme|file.mcd>");
    process.exit(1);
  }
  let b = fs.readFileSync(file);
  if (b.length === 131072 + 3904 && b.slice(0, 11).toString("latin1") === "123-456-STD") b = b.slice(3904);
  if (b.length !== 131072 || b.slice(0, 2).toString("latin1") !== "MC") {
    console.error(`${file}: not a PS1 memory card image (${b.length} bytes)`);
    process.exit(1);
  }
  fs.mkdirSync(path.dirname(CARD), { recursive: true });
  fs.writeFileSync(CARD, b);
  setIni(INI, { MemoryCards: { Card1Type: "Shared", Card1Path: CARD } });
  for (let i = 1; i < 16; i++) {
    const d = b.slice(i * 128, i * 128 + 128);
    if (d[0] === 0x51) console.log(`  save in block ${i}: ${d.slice(10, 30).toString("latin1").replace(/\0.*/, "")}`);
  }
  console.log(`slot 1 = ${path.relative(ROOT, CARD)} (from ${file})`);
}

function setup() {
  if (!fs.existsSync(INI)) {
    console.error("settings.ini missing: run DuckStation once by hand first so it writes its defaults.");
    process.exit(1);
  }
  setIni(INI, SETTINGS);
  console.log("settings.ini updated:", Object.keys(SETTINGS).join(", "));
}

function start(state) {
  if (pid()) {
    console.error("DuckStation is already running (use stop first).");
    process.exit(1);
  }
  setup();
  try { fs.unlinkSync(LOG); } catch {}
  const args = ["-batch"];
  if (state) args.push("-statefile", path.resolve(state));
  args.push("--", CUE);
  const child = spawn(EXE, args, { cwd: DS_DIR, detached: true, stdio: "ignore" });
  child.unref();
  console.log(`started pid ${child.pid}: ${args.join(" ")}`);
}

function stop() {
  const id = pid();
  if (!id) return console.log("not running");
  // Ask the window to close first so DuckStation flushes memory cards and the log.
  ps(`$p = Get-Process -Id ${id}; [void]$p.CloseMainWindow(); if (-not $p.WaitForExit(5000)) { Stop-Process -Id ${id} -Force }`);
  console.log(`stopped pid ${id}`);
}

function status() {
  const out = ps(`$p = Get-Process -Name '${PROC}' -ErrorAction SilentlyContinue | Select-Object -First 1; if ($p) { "$($p.Id)\`t$($p.MainWindowTitle)" }`);
  console.log(out ? `running: ${out}` : "not running");
}

function log(args) {
  if (!fs.existsSync(LOG)) return console.log("no log yet");
  let n = 40;
  const ni = args.indexOf("-n");
  if (ni >= 0) { n = Number(args[ni + 1]); args.splice(ni, 2); }
  let lines = fs.readFileSync(LOG, "utf8").split(/\r?\n/).filter(Boolean);
  if (args[0]) { const re = new RegExp(args[0], "i"); lines = lines.filter((l) => re.test(l)); }
  console.log(lines.slice(-n).join("\n"));
}

function shot(out) {
  if (!pid()) { console.error("not running"); process.exit(1); }
  fs.mkdirSync(SHOTS, { recursive: true });
  out = path.resolve(out || path.join(SHOTS, `shot-${Date.now()}.png`));
  // PrintWindow with PW_RENDERFULLCONTENT captures the D3D surface even if the window is covered.
  ps(`
Add-Type -AssemblyName System.Drawing
Add-Type @'
using System; using System.Runtime.InteropServices;
public static class W {
  [DllImport("user32.dll")] public static extern bool PrintWindow(IntPtr h, IntPtr dc, uint f);
  [DllImport("user32.dll")] public static extern bool GetClientRect(IntPtr h, out RECT r);
  public struct RECT { public int L, T, R, B; }
}
'@
$h = (Get-Process -Name '${PROC}' | Select-Object -First 1).MainWindowHandle
$r = New-Object W+RECT; [void][W]::GetClientRect($h, [ref]$r)
$bmp = New-Object System.Drawing.Bitmap ($r.R - $r.L), ($r.B - $r.T)
$g = [System.Drawing.Graphics]::FromImage($bmp); $dc = $g.GetHdc()
[void][W]::PrintWindow($h, $dc, 3); $g.ReleaseHdc($dc); $g.Dispose()
$bmp.Save('${out.replace(/'/g, "''")}', [System.Drawing.Imaging.ImageFormat]::Png); $bmp.Dispose()
`);
  console.log(out);
}

function sleep(ms) { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); }

function wait(secs) { sleep(Number(secs) * 1000); console.log(`waited ${secs}s`); }

function waitLog(pattern, timeout = 60) {
  const re = new RegExp(pattern, "i");
  const end = Date.now() + Number(timeout) * 1000;
  while (Date.now() < end) {
    if (fs.existsSync(LOG)) {
      const hit = fs.readFileSync(LOG, "utf8").split(/\r?\n/).find((l) => re.test(l));
      if (hit) return console.log(hit.trim());
    }
    sleep(250);
  }
  console.error(`timeout: no log line matched /${pattern}/ in ${timeout}s`);
  process.exit(1);
}

// Pad1 bindings from settings.ini, e.g. { cross: "K", up: "UpArrow" }.
function padKeys() {
  const lines = fs.readFileSync(INI, "utf8").split(/\r?\n/);
  const start = lines.findIndex((l) => l.trim() === "[Pad1]");
  const keys = {};
  for (let i = start + 1; i < lines.length && !/^\[/.test(lines[i].trim()); i++) {
    const m = lines[i].match(/^\s*(\w+)\s*=\s*Keyboard\/(\w+)/);
    if (m) keys[m[1].toLowerCase()] = m[2];
  }
  return keys;
}

// Windows virtual-key code and "extended key" flag for a DuckStation key name.
function vk(name) {
  const special = {
    UpArrow: [0x26, 1], DownArrow: [0x28, 1], LeftArrow: [0x25, 1], RightArrow: [0x27, 1],
    Enter: [0x0d, 0], Return: [0x0d, 0], Backspace: [0x08, 0], Space: [0x20, 0], Tab: [0x09, 0],
    Escape: [0x1b, 0],
  };
  if (special[name]) return special[name];
  if (/^[A-Z0-9]$/.test(name)) return [name.charCodeAt(0), 0];
  if (/^F\d+$/.test(name)) return [0x6f + Number(name.slice(1)), 0];
  throw new Error(`no virtual-key mapping for Keyboard/${name}`);
}

function press(tokens) {
  if (!pid()) { console.error("not running"); process.exit(1); }
  if (!tokens.length) { console.error("press: give at least one button"); process.exit(1); }
  const keys = padKeys();
  const steps = [];
  for (const t of tokens) {
    if (/^\d+$/.test(t)) { steps.push({ pause: Number(t) }); continue; }
    const m = t.toLowerCase().match(/^([a-z0-9]+)(?::(\d+))?(?:\*(\d+))?$/);
    if (!m || !keys[m[1]]) {
      console.error(`unknown step '${t}'. Buttons: ${Object.keys(keys).join(" ")}`);
      process.exit(1);
    }
    const [code, ext] = vk(keys[m[1]]);
    for (let i = 0; i < Number(m[3] || 1); i++) steps.push({ vk: code, ext, hold: Number(m[2] || 100) });
  }
  sendKeys(steps);
  console.log(`pressed: ${tokens.join(" ")}`);
}

// Key bound to a DuckStation hotkey in settings.ini [Hotkeys], e.g. "F2".
function hotkeyKey(name) {
  const m = fs.readFileSync(INI, "utf8").match(new RegExp(`^\\s*${name}\\s*=\\s*Keyboard/(\\w+)`, "m"));
  if (!m) throw new Error(`hotkey ${name} has no keyboard binding in settings.ini`);
  return m[1];
}

function hotkey(name) {
  const [code, ext] = vk(hotkeyKey(name));
  sendKeys([{ vk: code, ext, hold: 100 }]);
}

// Focus the DuckStation window, send the key steps, give focus back.
// The game polls the pad once per frame (30 fps here), so hold 100 ms and leave
// 150 ms between presses so each one is seen as a separate press.
function sendKeys(steps) {
  ps(`
Add-Type @'
using System; using System.Runtime.InteropServices; using System.Threading;
public static class K {
  [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] static extern bool BringWindowToTop(IntPtr h);
  [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr h, int c);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, IntPtr p);
  [DllImport("user32.dll")] static extern bool AttachThreadInput(uint a, uint b, bool attach);
  [DllImport("user32.dll")] static extern uint MapVirtualKey(uint code, uint type);
  [DllImport("user32.dll")] static extern void keybd_event(byte vk, byte scan, uint flags, UIntPtr extra);
  [DllImport("kernel32.dll")] static extern uint GetCurrentThreadId();
  public static IntPtr Focus(IntPtr h) {
    IntPtr prev = GetForegroundWindow();
    if (IsIconic(h)) ShowWindow(h, 9);
    uint me = GetCurrentThreadId(), fg = GetWindowThreadProcessId(prev, IntPtr.Zero);
    AttachThreadInput(me, fg, true); SetForegroundWindow(h); BringWindowToTop(h); AttachThreadInput(me, fg, false);
    return prev;
  }
  public static void Key(int vk, int ext, bool up) {
    uint f = (uint)((ext != 0 ? 1 : 0) | (up ? 2 : 0));
    keybd_event((byte)vk, (byte)MapVirtualKey((uint)vk, 0), f, UIntPtr.Zero);
  }
}
'@
$h = (Get-Process -Name '${PROC}' | Select-Object -First 1).MainWindowHandle
$steps = $env:DS_STEPS | ConvertFrom-Json
$prev = [K]::Focus($h); Start-Sleep -Milliseconds 150
foreach ($s in $steps) {
  if ($s.pause) { Start-Sleep -Milliseconds $s.pause; continue }
  [K]::Key($s.vk, $s.ext, $false); Start-Sleep -Milliseconds $s.hold
  [K]::Key($s.vk, $s.ext, $true); Start-Sleep -Milliseconds 150
}
if ($prev -ne [IntPtr]::Zero -and $prev -ne $h) { [void][K]::Focus($prev) }
`, { DS_STEPS: JSON.stringify(steps) });
}

// Named save states live in states/<name>.sav (git-ignored: they hold game data).
// DuckStation's hotkeys save/load "slot 1" of the running game; we copy that file
// to and from the named one.
function statePath(name) {
  if (!name || !/^[\w.-]+$/.test(name)) { console.error("give a state name (letters, digits, - _ .)"); process.exit(1); }
  return path.join(STATES, `${name}.sav`);
}

function logLines() {
  // Drop the empty string after the final newline, or the first new line would be skipped.
  return fs.existsSync(LOG) ? fs.readFileSync(LOG, "utf8").split(/\r?\n/).filter(Boolean) : [];
}

// Wait for a log line matching re that appears after line index `from`.
function waitNewLog(re, from, timeoutMs, what) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    const lines = logLines();
    const hit = lines.slice(from).find((l) => re.test(l));
    if (hit) return hit;
    sleep(100);
  }
  console.error(`timeout waiting for ${what}`);
  process.exit(1);
}

function save(name) {
  const dest = statePath(name);
  if (!pid()) { console.error("not running"); process.exit(1); }
  const from = logLines().length;
  hotkey("SaveSelectedSaveState");
  const line = waitNewLog(/Saving state to '([^']+)'/, from, 10000, "the save to start");
  waitNewLog(/State saved to/, from, 10000, "the save to finish");
  fs.mkdirSync(STATES, { recursive: true });
  fs.copyFileSync(line.match(/Saving state to '([^']+)'/)[1], dest);
  console.log(`saved ${path.relative(ROOT, dest)}`);
}

function load(name) {
  const src = statePath(name);
  if (!fs.existsSync(src)) {
    const have = fs.existsSync(STATES) ? fs.readdirSync(STATES).map((f) => f.replace(/\.sav$/, "")) : [];
    console.error(`no state '${name}'. Have: ${have.join(" ") || "(none)"}`);
    process.exit(1);
  }
  if (!pid()) {
    start(src);
    waitNewLog(/Loading state from|System booted/, 0, 20000, "the state to load");
    return console.log(`booted into ${name}`);
  }
  fs.copyFileSync(src, path.join(DS_DIR, "savestates", `${SERIAL}_1.sav`));
  const from = logLines().length;
  hotkey("LoadSelectedSaveState");
  waitNewLog(/Loading state from/, from, 10000, "the state to load");
  sleep(300); // let it run a few frames so a screenshot shows the loaded state
  console.log(`loaded ${name}`);
}

function states() {
  if (!fs.existsSync(STATES)) return console.log("(none)");
  for (const f of fs.readdirSync(STATES).filter((f) => f.endsWith(".sav"))) {
    const st = fs.statSync(path.join(STATES, f));
    console.log(`${f.replace(/\.sav$/, "").padEnd(24)} ${st.mtime.toISOString().slice(0, 16).replace("T", " ")}`);
  }
}

// RAM dumps over DuckStation's GDB server (out/ram/<name>.bin, 2 MB from 0x80000000).
const RAM_DIR = path.join(ROOT, "out", "ram");

function ramPath(name) {
  if (!name || !/^[\w.-]+$/.test(name)) { console.error("give a dump name (letters, digits, - _ .)"); process.exit(1); }
  return path.join(RAM_DIR, `${name}.bin`);
}

async function dump(name) {
  const out = ramPath(name);
  if (!pid()) { console.error("not running"); process.exit(1); }
  const { Gdb, RAM_BASE, RAM_SIZE } = require("./gdb.js");
  const g = new Gdb(Number(SETTINGS.Debug.GDBServerPort));
  await g.connect();
  try {
    const ram = await g.read(RAM_BASE, RAM_SIZE);
    fs.mkdirSync(RAM_DIR, { recursive: true });
    fs.writeFileSync(out, ram);
  } finally {
    g.close(); // disconnecting lets the game run again
  }
  console.log(`dumped ${path.relative(ROOT, out)}`);
}

function parseAddr(s) {
  const a = parseInt(String(s).replace(/^0x/i, ""), 16);
  if (!(a >= 0x80000000 && a < 0x80200000)) { console.error(`bad RAM address '${s}' (80000000-801fffff)`); process.exit(1); }
  return a;
}

async function withGdb(fn) {
  if (!pid()) { console.error("not running"); process.exit(1); }
  const { Gdb } = require("./gdb.js");
  const g = new Gdb(Number(SETTINGS.Debug.GDBServerPort));
  await g.connect();
  try { return await fn(g); } finally { g.close(); }
}

const h8 = (v) => (v >>> 0).toString(16).padStart(8, "0");

async function peek(addr, len = "10") {
  const a = parseAddr(addr), n = parseInt(len, 16);
  const b = await withGdb((g) => g.read(a, n));
  for (let o = 0; o < n; o += 16) console.log(h8(a + o), b.slice(o, o + 16).toString("hex").match(/../g).join(" "));
}

async function poke(addr, hex) {
  const a = parseAddr(addr);
  if (!/^([0-9a-f]{2})+$/i.test(hex || "")) { console.error("give bytes as hex, e.g. 01 or 0100"); process.exit(1); }
  await withGdb((g) => g.write(a, Buffer.from(hex, "hex")));
  console.log(`wrote ${hex} at ${h8(a)}`);
}

// watch <addr> <w|r|a> [len] [timeout secs] [-- press steps...]
async function watch(args) {
  const sep = args.indexOf("--");
  const steps = sep >= 0 ? args.slice(sep + 1) : [];
  const [addr, kind = "w", len = "1", timeout = "30"] = sep >= 0 ? args.slice(0, sep) : args;
  const a = parseAddr(addr);
  if (!["w", "r", "a", "x"].includes(kind)) { console.error("kind must be w, r, a or x"); process.exit(1); }
  await withGdb(async (g) => {
    await g.watch(kind, a, Number(len));
    const stopped = g.cont(Number(timeout) * 1000);
    if (steps.length) {
      // Press buttons from a separate process while the CPU runs.
      spawn(process.execPath, [__filename, "press", ...steps], { stdio: "ignore" });
    }
    let reply;
    try { reply = await stopped; } catch {
      console.error(`no ${kind} access to ${h8(a)} within ${timeout}s`);
      await g.send("\x03").catch(() => {}); // interrupt so we can clear the watchpoint
      await g.watch(kind, a, Number(len), false).catch(() => {});
      return;
    }
    const r = await g.regs();
    console.log(`stopped (${reply}) on ${kind} ${h8(a)}`);
    console.log(`pc ${h8(r.pc)}  ra ${h8(r.ra)}  sp ${h8(r.sp)}`);
    console.log(["v0", "v1", "a0", "a1", "a2", "a3", "s0", "s1", "s2", "s3"].map((n) => `${n} ${h8(r[n])}`).join("  "));
    const { listing } = require("./mips.js");
    console.log(listing(await g.read(r.pc - 0x20, 0x40), r.pc - 0x20, r.pc));
    await g.watch(kind, a, Number(len), false);
  });
}

// trace <addr> <w|r|a> [len] [hits]: let the game run, record every distinct
// code location (pc, ra) that touches the address, up to `hits` stops.
async function trace(args) {
  const [addr, kind = "r", len = "2", hits = "200"] = args;
  const a = parseAddr(addr);
  const seen = new Map();
  await withGdb(async (g) => {
    await g.watch(kind, a, Number(len));
    for (let i = 0; i < Number(hits); i++) {
      try { await g.cont(3000); } catch { break; } // nothing touched it for 3 s
      const r = await g.regs();
      const key = h8(r.pc);
      const e = seen.get(key) || { n: 0, ra: new Set() };
      e.n++; e.ra.add(h8(r.ra)); seen.set(key, e);
    }
    await g.send("\x03").catch(() => {});
    await g.watch(kind, a, Number(len), false).catch(() => {});
  });
  for (const [pc, e] of seen) console.log(`pc ${pc}  x${e.n}  ra ${[...e.ra].join(",")}`);
  console.log(`${seen.size} distinct location(s)`);
}

async function disCmd(addr, count = "32") {
  const a = (parseAddr(addr) & ~3) >>> 0, n = Number(count) * 4;
  const { listing } = require("./mips.js");
  console.log(listing(await withGdb((g) => g.read(a, n)), a));
}

// Find the function containing addr: scan back to its "addiu sp, sp, -N" and
// list forward to its "jr ra" (plus the delay slot).
async function func(addr) {
  const a = (parseAddr(addr) & ~3) >>> 0;
  const { listing } = require("./mips.js");
  await withGdb(async (g) => {
    const back = await g.read(a - 0x2000, 0x2000);
    let start = null;
    for (let o = back.length - 4; o >= 0; o -= 4) {
      const w = back.readUInt32LE(o);
      if ((w >>> 16) === 0x27bd && (w & 0x8000)) { start = a - 0x2000 + o; break; }
    }
    if (start === null) { console.error("no function start within 0x2000 bytes"); return; }
    const fwd = await g.read(start, 0x3000);
    let end = fwd.length;
    for (let o = a - start; o + 4 <= fwd.length; o += 4) {
      if (fwd.readUInt32LE(o) === 0x03e00008) { end = o + 8; break; } // jr ra
    }
    console.log(`function at ${h8(start)} (${(end / 4) | 0} instructions)`);
    console.log(listing(fwd.slice(0, end), start, a));
  });
}

// diff a b      bytes that differ between a and b
// diff a b c    bytes where a == c but b differs (changed, then changed back)
function diff(names, max = 200) {
  const [a, b, c] = names.map((n) => fs.readFileSync(ramPath(n)));
  const hits = [];
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i] && (!c || a[i] === c[i])) hits.push(i);
  }
  const hex = (v) => v.toString(16).padStart(2, "0");
  for (const i of hits.slice(0, max)) {
    const addr = (0x80000000 + i).toString(16);
    console.log(`${addr}  ${hex(a[i])} -> ${hex(b[i])}${c ? ` -> ${hex(c[i])}` : ""}`);
  }
  console.log(`${hits.length} byte(s) ${c ? "changed and changed back" : "differ"}${hits.length > max ? ` (first ${max} shown)` : ""}`);
}

const [cmd, ...rest] = process.argv.slice(2);
const cmds = { setup, start: () => start(rest[0]), stop, status, log: () => log(rest), shot: () => shot(rest[0]),
  wait: () => wait(rest[0]), "wait-log": () => waitLog(rest[0], rest[1]), press: () => press(rest),
  hotkey: () => { hotkey(rest[0]); console.log(`hotkey: ${rest[0]}`); },
  card: () => card(rest[0]),
  save: () => save(rest[0]), load: () => load(rest[0]), states,
  dump: () => dump(rest[0]).catch((e) => { console.error(e.message); process.exit(1); }),
  diff: () => diff(rest),
  peek: () => peek(rest[0], rest[1]).catch(fail),
  poke: () => poke(rest[0], rest[1]).catch(fail),
  watch: () => watch(rest).catch(fail),
  dis: () => disCmd(rest[0], rest[1]).catch(fail),
  func: () => func(rest[0]).catch(fail),
  trace: () => trace(rest).catch(fail) };
function fail(e) { console.error(e.message); process.exit(1); }
if (!cmds[cmd]) {
  console.log(fs.readFileSync(__filename, "utf8").split("\n").slice(1, 31).join("\n").replace(/^\/\/ ?/gm, ""));
  process.exit(cmd ? 1 : 0);
}
cmds[cmd]();
