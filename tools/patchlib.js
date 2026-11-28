// Helpers for writing patch definitions (patches/*.js).

// A 32-bit word (e.g. a MIPS instruction) as little-endian bytes.
function word(...ws) {
  const b = Buffer.alloc(4 * ws.length);
  ws.forEach((w, i) => b.writeUInt32LE(w >>> 0, i * 4));
  return b;
}

// A zero-padded ASCII string of exactly `size` bytes (must leave room for the terminator).
function str(s, size) {
  if (s.length >= size) throw new Error(`"${s}" does not fit in ${size} bytes`);
  const b = Buffer.alloc(size);
  b.write(s, "latin1");
  return b;
}

// A list of 32-bit pointers.
const ptrs = (list) => word(...list);

module.exports = { word, str, ptrs };
