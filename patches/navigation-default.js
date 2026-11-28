// Goal 2, step 1: Navigation is OFF by default.
//
// 80010dfc (SLUS_013.75 data) starts the 0x70-byte starting-state block that
// 8002e72c copies to 80097540 for a new game. Its first word is the settings word,
// and Set to Default (800f3428, MAP.BIN) reads the same word.
// Settings bit 8 = Navigation (1 = OFF). 0x046c -> 0x056c.
// Everything else stays at the original defaults (cursor 3, message 4, vibration ON,
// stereo); Permadeath (bit 14) stays 0 = OFF.

const { word } = require("../tools/patchlib.js");

module.exports = {
  name: "navigation-default",
  file: "SLUS_013.75",
  base: 0x80010000 - 0x800,
  patches: [
    {
      addr: 0x80010dfc, why: "default settings word: Navigation OFF (bit 8)",
      from: word(0x0000046c), to: word(0x0000056c),
    },
  ],
};
