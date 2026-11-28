// Goal 3, steps 3a-3c: battle EXP and DEV awards. Multiplier plus a catch-up bonus.
// See docs/notes/exp.md.
//
// Every battle award goes through the unit's battle object (unit +0 points to it): the
// formula that made it (attack, CF, item...) stores EXP at object+100 and DEV at
// object+104. Then, in GAME.BIN:
//   800f6544 / 800f6580  the pop-up task: no EXP at level 99, no DEV at deity rank 16;
//                        makes the "N Exp" / "N DEV" text (801135e4(object, amount, type)).
//   800f709c / 800f71cc  the award task: adds the amount to unit +0x2c (EXP) / +0x30 (DEV).
// The pop-up branches now call AWARD(&amount, allowed, shift), which works out the new
// amount, stores it back (so the pop-up and what is added agree) and returns it:
//   amount << shift, plus amount >> CATCHUP_SHIFT when the unit's level is below the
//   average level of the deployed, living party (roster flags 0x1 in use, 0x4 deployed,
//   0x10 player side, not 0x8 dead).
//
// AWARD lives in the old Move / Cancel handler (battle state 7, 8010a448). That code is
// dead only because move-confirm.js removes the one place that set state 7.
//
// SETTINGS
const EXP_SHIFT = 1;       // EXP x2 (0 = x1, 1 = x2, 2 = x4)
const DEV_SHIFT = 1;       // DEV x2
const CATCHUP = true;      // bonus for characters below the party's average level
const CATCHUP_SHIFT = 1;   // bonus = award >> this: 1 = +50%, 0 = +100%

const { word } = require("../tools/patchlib.js");

const jal = (a) => 0x0c000000 | ((a >>> 2) & 0x03ffffff);
const AWARD = 0x8010a448;
const TEXT = 0x801135e4;

module.exports = {
  name: "exp-awards",
  file: "GAME.BIN",
  base: 0x800da258,
  requires: ["move-confirm"],
  patches: [
    {
      addr: 0x800f6548, why: "EXP pop-up: amount from AWARD (multiplier + catch-up)",
      from: word(
        0x00000000, // nop                     (after lw v0, 100(s2): amount)
        0x184000b7, // blez v0, 800f682c        no EXP
        0x2e620022, // sltiu v0, s3, 34
        0x86220056, // lh   v0, 86(s1)          level
        0x00000000, // nop
        0x28420063, // slti v0, v0, 99
        0x14400002, // bne  v0, zero, 800f656c
        0x02402021, // move a0, s2
        0xae400064, // sw   zero, 100(s2)       level 99: no EXP
        0x8e450064, // lw   a1, 100(s2)
        jal(TEXT), //                           "N Exp"
        0x24060002, // li   a2, 2
        0x0803d9ef, // j    800f67bc
        0x24020018, // li   v0, 24
      ),
      to: word(
        0x86250056, // lh   a1, 86(s1)          level
        0x184000b7, // blez v0, 800f682c        no EXP (that path sets a1 itself)
        0x2e620022, // sltiu v0, s3, 34         (as before)
        0x24060000 | EXP_SHIFT, // li a2, EXP_SHIFT
        0x28a50063, // slti a1, a1, 99          allowed below level 99
        jal(AWARD),
        0x26440064, // addiu a0, s2, 100        &amount
        0x00402821, // move a1, v0
        0x02402021, // move a0, s2
        jal(TEXT), //                           "N Exp"
        0x24060002, // li   a2, 2
        0x0803d9ef, // j    800f67bc
        0x24020018, // li   v0, 24
        0x00000000, // nop
      ),
    },
    {
      addr: 0x800f6584, why: "DEV pop-up: amount from AWARD (multiplier + catch-up)",
      from: word(
        0x00000000, // nop                     (after lw v0, 104(s2): amount)
        0x184000a8, // blez v0, 800f682c        no DEV
        0x2e620022, // sltiu v0, s3, 34
        0x86220064, // lh   v0, 100(s1)         deity
        0x00000000, // nop
        0x02221021, // addu v0, s1, v0
        0x90430058, // lbu  v1, 88(v0)          rank with that deity
        0x00000000, // nop
        0x2c630010, // sltiu v1, v1, 16
        0x14600002, // bne  v1, zero, 800f65b4
        0x02402021, // move a0, s2
        0xae400068, // sw   zero, 104(s2)       rank 16: no DEV
        0x8e450068, // lw   a1, 104(s2)
        jal(TEXT), //                           "N DEV"
        0x24060003, // li   a2, 3
        0x0803d9ef, // j    800f67bc
        0x24020018, // li   v0, 24
      ),
      to: word(
        0x86280064, // lh   t0, 100(s1)         deity
        0x184000a8, // blez v0, 800f682c        no DEV
        0x2e620022, // sltiu v0, s3, 34         (as before)
        0x02284021, // addu t0, s1, t0
        0x91050058, // lbu  a1, 88(t0)          rank with that deity
        0x24060000 | DEV_SHIFT, // li a2, DEV_SHIFT
        0x2ca50010, // sltiu a1, a1, 16         allowed below rank 16
        jal(AWARD),
        0x26440068, // addiu a0, s2, 104        &amount
        0x00402821, // move a1, v0
        0x02402021, // move a0, s2
        jal(TEXT), //                           "N DEV"
        0x24060003, // li   a2, 3
        0x0803d9ef, // j    800f67bc
        0x24020018, // li   v0, 24
        0x00000000, // nop
        0x00000000, // nop
      ),
    },
    {
      addr: AWARD, why: "AWARD(&amount, allowed, shift), in the dead Move / Cancel handler",
      from: word(
        0x3c028009, 0x8c434ebc, 0x27bdffe8, 0xafb00010, 0x00a08021, 0x30620020, 0x1040001e, 0xafbf0014,
        0x0c016390, 0x00002021, 0x1440000a, 0x3c048012, 0x3c038011, 0x246364a8, 0x94650016, 0x24020008,
        0xa482e268, 0x0c017a96, 0xa4650014, 0x0804294b, 0x24020007, 0x24030003, 0x3c028009, 0x244269e0,
        0xa483e268, 0x8a03002f, 0x9a03002c, 0x8a040033, 0x9a040030, 0xa8430043, 0xb8430040, 0xa8440047,
      ),
      to: word(
        0x8c820000, // lw   v0, 0(a0)           amount
        0x10a0001b, // beq  a1, zero, Z         not allowed: 0
        0x00000000, // nop
        0x00c21004, // sllv v0, v0, a2          multiplier
        0x3c088009, // lui  t0, 0x8009
        0x250875d0, // addiu t0, t0, 0x75d0     roster
        0x24090020, // li   t1, 32              slots
        0x00005021, // move t2, zero            sum of levels
        0x00005821, // move t3, zero            count
        0x8d0c0018, // L: lw t4, 24(t0)         flags
        0x850d0056, // lh   t5, 86(t0)          level
        0x318c001d, // andi t4, t4, 0x1d
        0x398c0015, // xori t4, t4, 0x15        0 = in use, deployed, player side, alive
        0x15800003, // bne  t4, zero, N
        0x2529ffff, // addiu t1, t1, -1
        0x014d5021, // addu t2, t2, t5
        0x256b0001, // addiu t3, t3, 1
        0x1520fff7, // N: bne t1, zero, L
        0x25080098, // addiu t0, t0, 0x98
        0x862d0056, // lh   t5, 86(s1)          this unit's level (s1 = unit in the caller)
        0x00000000, // nop
        0x01ab0018, // mult t5, t3
        0x00006812, // mflo t5                  level * count
        0x01aa602a, // slt  t4, t5, t2          below the average?
        0x11800002, // beq  t4, zero, D
        0x00026002 | (CATCHUP_SHIFT << 6), // srl t4, v0, CATCHUP_SHIFT
        CATCHUP ? 0x004c1021 : 0x00000000, // addu v0, v0, t4   catch-up bonus
        0x03e00008, // D: jr ra
        0xac820000, // sw   v0, 0(a0)
        0x00001021, // Z: move v0, zero
        0x03e00008, // jr   ra
        0xac800000, // sw   zero, 0(a0)
      ),
    },
  ],
};
