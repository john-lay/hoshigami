"""Tutorial text panels (TU/*.CAT): convert between a 4bpp 128x168 TIM and the 144x144 panel shown on screen.

Layout (from each image's sprite list): panel[0:144, 0:128] = tim[0:144, 0:128]; the panel's right
16-px column is stored as six 16x24 pieces in the TIM's bottom rows: tim[144:168, 16k:16k+16] =
panel[24k:24k+24, 128:144].
"""
import struct
import numpy as np

def read_tim4(buf, off):
    """-> (palette list of 16 c15 values, indices array 168x128, offset of pixel data, offset of clut data)"""
    p = off + 8
    clen = struct.unpack_from("<I", buf, p)[0]
    cpos = p + 12
    pal = list(struct.unpack_from("<16H", buf, cpos))
    p += clen
    w16, h = struct.unpack_from("<HH", buf, p + 8)
    d = p + 12
    raw = np.frombuffer(buf, np.uint8, w16 * 2 * h, d).reshape(h, w16 * 2)
    idx = np.empty((h, w16 * 4), np.uint8)
    idx[:, 0::2] = raw & 15
    idx[:, 1::2] = raw >> 4
    return pal, idx, d, cpos

def pack_tim4(idx):
    return ((idx[:, 1::2] << 4) | idx[:, 0::2]).astype(np.uint8).tobytes()

def tim_to_panel(idx):
    panel = np.zeros((144, 144), np.uint8)
    panel[:, :128] = idx[:144, :128]
    for k in range(6):
        panel[24 * k:24 * k + 24, 128:144] = idx[144:168, 16 * k:16 * k + 16]
    return panel

def panel_to_tim(panel, original):
    idx = original.copy()
    idx[:144, :128] = panel[:, :128]
    for k in range(6):
        idx[144:168, 16 * k:16 * k + 16] = panel[24 * k:24 * k + 24, 128:144]
    return idx

def c15_rgb(v):
    r, g, b = v & 31, (v >> 5) & 31, (v >> 10) & 31
    return ((r << 3) | (r >> 2), (g << 3) | (g >> 2), (b << 3) | (b >> 2))
