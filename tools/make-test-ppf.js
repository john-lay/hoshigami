// Builds a "do-nothing" PPF3 patch to prove the soft-patching pipeline works.
// It rewrites one byte of Track 1 with the value already there (the type byte of
// the ISO 9660 Primary Volume Descriptor in sector 16), so the game is unchanged.
//
// Usage: node tools/make-test-ppf.js "<path to Track 1 .bin>" "<output .ppf>"
// DuckStation auto-loads "<disc image name>.ppf" placed next to the .cue.

const fs = require('fs');

const [binPath, outPath] = process.argv.slice(2);
if (!binPath || !outPath) {
  console.error('Usage: node make-test-ppf.js <track1.bin> <out.ppf>');
  process.exit(1);
}

const SECTOR = 2352;      // raw Mode 2 sector size
const PVD_SECTOR = 16;    // ISO 9660 Primary Volume Descriptor
const DATA_START = 24;    // sync(12) + header(4) + subheader(8) for Mode 2 Form 1
const offset = PVD_SECTOR * SECTOR + DATA_START;

const fd = fs.openSync(binPath, 'r');
const current = Buffer.alloc(6);
fs.readSync(fd, current, 0, 6, offset);
fs.closeSync(fd);

// Sanity check: a PVD starts with type 0x01 followed by "CD001".
if (current[0] !== 0x01 || current.toString('ascii', 1, 6) !== 'CD001') {
  console.error('Unexpected data at PVD; is this the right Track 1?', current);
  process.exit(1);
}

const header = Buffer.alloc(60);
header.write('PPF30', 0, 'ascii');
header[5] = 0x02;                                            // PPF 3.0 encoding method
header.write('Hoshigami test patch (no-op)'.padEnd(50, ' '), 6, 'ascii');
header[56] = 0x00;                                           // image type: BIN
header[57] = 0x00;                                           // no blockcheck
header[58] = 0x00;                                           // no undo data
header[59] = 0x00;                                           // dummy

const record = Buffer.alloc(8 + 1 + 1);
record.writeBigUInt64LE(BigInt(offset), 0);
record[8] = 1;                                               // chunk length
record[9] = current[0];                                      // same value: no-op

fs.writeFileSync(outPath, Buffer.concat([header, record]));
console.log(`Wrote ${outPath}: offset ${offset} (0x${offset.toString(16)}), byte 0x${current[0].toString(16).padStart(2, '0')} -> unchanged`);
