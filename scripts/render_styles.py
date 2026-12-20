"""Kesim Rehberi görsellerini üretir: python scripts/render_styles.py [stil ...]  ->  public/images/stiller/*.webp
Baş 3B gövdedir; saç ve sakal tel tel uzar, derinliğe göre çizilir, her ışık için saçın içinden geçen gölge hesaplanır.
Ölçüler 400x600 birimdir: x sağa (yüz yönü), y aşağı, z izleyiciye. Gerekenler: numpy, scipy, opencv-python, torch."""
import sys
from pathlib import Path

import cv2
import numpy as np
import torch
from scipy.ndimage import distance_transform_edt, map_coordinates
from scipy.sparse import coo_matrix, diags
from scipy.sparse.linalg import spsolve
from scipy.spatial import cKDTree

OUT = Path(__file__).parent.parent / 'public/images/stiller'
W, H = 400, 600
Y, X = np.mgrid[0:H, 0:W].astype(np.float32)

HEAD = [(200, 88), (245, 93), (283, 112), (308, 142), (319, 172), (324, 194), (319, 213), (326, 232), (338, 250), (347, 262), (343, 271),
        (329, 276), (327, 284), (333, 293), (332, 299), (326, 302), (331, 308), (330, 317), (321, 324), (323, 338), (322, 352), (310, 364),
        (290, 368), (262, 361), (232, 349), (208, 333), (190, 312), (170, 315), (140, 316), (112, 298), (90, 262), (80, 222), (82, 180), (98, 140), (128, 108), (162, 92)]
NECK = [(180, 230), (236, 300), (262, 352), (249, 376), (246, 396), (250, 412), (247, 436), (262, 466), (306, 498), (356, 530), (390, 640), (-30, 640), (-10, 520), (40, 480),
        (88, 452), (108, 424), (116, 394), (115, 362), (110, 330), (101, 300), (91, 268), (86, 246), (110, 236)]
EAR = [(203, 204), (216, 199), (227, 207), (228, 222), (222, 237), (217, 250), (212, 266), (203, 272), (196, 264), (194, 248), (190, 232), (191, 215)]


def smooth(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def spline(p, closed=True, n=14):
    p = np.array(p, float)
    q = np.vstack([p[-1:], p, p[:2]]) if closed else np.vstack([p[:1], p, p[-1:]])
    t = np.linspace(0, 1, n, endpoint=False)[:, None]
    seg = [0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t**2 + (3 * b - a - 3 * c + d) * t**3) for a, b, c, d in zip(q, q[1:], q[2:], q[3:])]
    return np.vstack(seg)


def mask(pts, s=1, closed=True):
    """Yumuşak kenarlı (4x örneklenmiş) çokgen maskesi."""
    m = np.zeros((H * 4, W * 4), np.uint8)
    cv2.fillPoly(m, [np.round((spline(pts) if closed else np.array(pts)) * 4).astype(np.int32)], 255)
    return cv2.resize(m, (W * s, H * s), interpolation=cv2.INTER_AREA).astype(np.float32) / 255


def blur(a, s):
    return cv2.GaussianBlur(a, (0, 0), s)


def inflate(m, k):
    """Poisson yüzeyi: kenarda sıfır, ortada dolgun, hiçbir yerde kırık yok."""
    ys, xs = np.nonzero(m > 0.5)
    idx = -np.ones(m.shape, int)
    idx[ys, xs] = np.arange(len(ys))
    n = len(ys)
    pad = np.pad(idx, 1, constant_values=-1)
    from scipy.sparse import coo_matrix
    r, c = [], []
    for dy, dx in ((0, 1), (2, 1), (1, 0), (1, 2)):
        nb = pad[ys + dy, xs + dx]
        ok = nb >= 0
        r.append(np.nonzero(ok)[0]); c.append(nb[ok])
    r, c = np.concatenate(r), np.concatenate(c)
    A = diags([4.0], [0], shape=(n, n)) - coo_matrix((np.ones(len(r)), (r, c)), shape=(n, n))
    z = np.zeros(m.shape, np.float32)
    z[ys, xs] = np.sqrt(np.maximum(spsolve(A.tocsc(), np.ones(n)), 0) * 2) * k
    return z


def bump(x, y, rx, ry, a, rot=0):
    c, s = np.cos(np.radians(rot)), np.sin(np.radians(rot))
    u, v = (X - x) * c + (Y - y) * s, -(X - x) * s + (Y - y) * c
    return a * np.exp(-((u / rx) ** 2) - (v / ry) ** 2)


def stroke(pts, w, soft):
    m = np.zeros((H * 4, W * 4), np.uint8)
    cv2.polylines(m, [np.round(spline(pts, False) * 4).astype(np.int32)], False, 255, max(1, int(w * 4)), cv2.LINE_AA)
    return blur(cv2.resize(m, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32) / 255, soft)


def relief():
    head, neck = mask(HEAD), mask(NECK)
    zh = inflate(head, 1.12)
    for b in [(316, 190, 16, 8, 5), (302, 217, 15, 11, -9, 10), (303, 220, 9, 7, 6), (286, 250, 26, 15, 6, 25), (268, 305, 24, 26, -5), (331, 264, 8, 7, 6),
              (319, 266, 5, 9, -3.5, 15), (314, 340, 17, 14, 6), (322, 297, 10, 5, 3), (321, 311, 9, 4.5, 3.5), (314, 325, 10, 4, -3), (278, 182, 22, 24, -5),
              (214, 322, 24, 16, 5, 30), (240, 225, 34, 12, 3), (312, 289, 4, 8, -2, -20), (150, 200, 70, 60, 4)]:
        zh += bump(*b)
    zh -= 2.6 * stroke([(333, 300.5), (322, 301.5), (311, 304)], 1.2, 0.9)
    zh -= 2.2 * stroke([(326, 270), (318, 262), (321, 254)], 1.5, 1.4)
    zh += 2.0 * stroke([(317, 209), (306, 208), (294, 213), (286, 221)], 2, 1.3) - 2.2 * stroke([(314, 205), (303, 203), (290, 209)], 1.5, 1.5)
    zh += 1.4 * stroke([(312, 230), (301, 231), (290, 226)], 2, 1.5)
    zh *= head > 0.02
    # kulak
    e = mask(EAR)
    ear = 13 * blur(e, 1.6) + 5 * stroke([(199, 234), (194, 219), (200, 206), (214, 201), (224, 209), (225, 222), (219, 235)], 3.4, 1.0)
    ear += 4 * stroke([(203, 226), (210, 215), (217, 216)], 2.6, 1.1) + 4 * stroke([(203, 226), (202, 240), (206, 251)], 2.8, 1.1)
    ear -= 8 * bump(212, 236, 5.5, 9, 1, 12) + 4 * stroke([(200, 222), (205, 210), (214, 207)], 2.2, 0.9)
    ear += 5 * bump(218, 238, 3, 5, 1, 10) + 3 * bump(205, 264, 6, 6, 1)
    zh += ear * smooth(0, 0.6, blur(e, 0.8))
    zn = inflate(neck, 0.74)
    zn += 4 * stroke([(188, 330), (214, 385), (244, 450)], 13, 8) + 3 * bump(246, 398, 10, 14, 1)
    return head, neck, zh, zn


SCALP = [(300, 60), (294, 108), (291, 124), (280, 141), (271, 160), (274, 177), (264, 189), (247, 195), (242, 214), (239, 247), (225, 248), (227, 208), (216, 197), (201, 199), (190, 211),
         (187, 240), (181, 272), (168, 306), (150, 326), (108, 330), (50, 330), (50, 60)]
BEARD = [(226, 236), (239, 236), (246, 262), (262, 284), (288, 295), (306, 288), (318, 279), (330, 281), (334, 290), (322, 296), (311, 304), (314, 314), (321, 317), (340, 322), (340, 376), (300, 384),
         (262, 374), (232, 358), (210, 338), (205, 300), (214, 268)]


def line(pts):
    xs, ys = zip(*pts)
    return lambda x: np.interp(x, xs, ys)


def mixv(a, b, t):
    t = np.asarray(t)[:, None]
    return np.asarray(a) * (1 - t) + np.asarray(b) * t


# Tarama yönleri: (x, y) -> (dx, dy, dz)
def natural(x, y):
    side = mixv((0.95, 0.12, 0), (0.1, 1, 0), smooth(112, 165, y))
    return mixv(side, (0.05, 1, 0), smooth(150, 105, x) * smooth(120, 170, y))


def forward(x, y):
    return mixv(mixv(natural(x, y), (1, 0.42, 0.1), smooth(170, 125, y) * smooth(130, 190, x)), (0.62, 0.8, 0), smooth(255, 285, x))


def ivy(x, y):
    return mixv(natural(x, y), (0.5, -0.62, 0), smooth(165, 130, y) * smooth(170, 265, x))


def swept(x, y):
    return mixv(natural(x, y), (-0.55, -0.75, 0), smooth(172, 140, y) * smooth(110, 175, x))


PART = line([(60, 150), (160, 116), (230, 122), (292, 140)])


def parted(x, y):
    low = mixv((-0.75, 0.62, 0), (-0.15, 1, 0), smooth(175, 235, y))
    return mixv(low, (-0.92, -0.3, -0.2), smooth(2, -3, y - PART(x)))


LOW = line([(50, 306), (110, 296), (160, 262), (187, 214), (212, 196), (250, 208)])
MID = line([(50, 232), (100, 228), (150, 206), (200, 178), (245, 172), (285, 170)])
CROP = line([(50, 270), (110, 262), (160, 236), (200, 190), (245, 190), (285, 186)])
TAPER = line([(50, 326), (112, 318), (160, 300), (185, 262), (215, 236), (245, 232)])
NONE = line([(50, 352), (300, 352)])

# fade: geçişin alt çizgisi, band: geçiş yüksekliği, base: geçişin altındaki iz (0 = cilt), side/top: boy, vol: kabarıklık
STYLES = {
    'low-fade': dict(fade=LOW, band=78, base=0.0, side=10, top=30, vol=9, comb=ivy, lift=0.5, mess=0.13, pull=0.6, beard=0),
    'skin-fade': dict(fade=MID, band=56, base=0.0, side=10, top=62, vol=25, comb=swept, lift=1.0, mess=0.17, pull=0.72, beard=2.4),
    'textured-crop': dict(fade=CROP, band=66, base=0.12, side=8, top=30, vol=10, comb=forward, lift=0.5, mess=0.24, pull=0.7, beard=0),
    'buzz-cut': dict(fade=TAPER, band=54, base=0.0, side=4.0, top=5.0, vol=0.5, comb=natural, lift=0.6, mess=0.2, pull=0, beard=1.8),
    'side-part': dict(fade=NONE, band=52, base=0.1, side=25, top=58, vol=13, comb=parted, lift=0.35, mess=0.06, pull=0.5, beard=0),
    'sakal': dict(fade=CROP, band=66, base=0.08, side=8, top=34, vol=9, comb=swept, lift=0.45, mess=0.1, pull=0.6, beard=27),
}


class Body:
    """Kapalı yüzey: F = q(x, y) - z². q dışarıda da sürer ki saç yüzeyden uzaktayken de mesafe okunabilsin."""

    def __init__(self):
        head, neck, zh, zn = relief()
        self.qh, self.qn = self.field(head, zh), self.field(neck, zn)
        k = 500.0
        d = np.clip((self.qh - self.qn) / (2 * k) + 0.5, 0, 1)
        self.q = blur(self.qh * d + self.qn * (1 - d) + k * d * (1 - d), 0.6)
        self.gy, self.gx = np.gradient(self.q)

    @staticmethod
    def field(m, z):
        return np.where(m > 0.5, z**2, -150.0 * distance_transform_edt(m <= 0.5)).astype(np.float32)

    def at(self, a, p):
        return map_coordinates(a, [p[:, 1], p[:, 0]], order=1, mode='nearest')

    def normal(self, p):
        g = np.column_stack([-self.at(self.gx, p), -self.at(self.gy, p), 2 * p[:, 2]])
        size = np.linalg.norm(g, axis=1) + 1e-6
        return g / size[:, None], (p[:, 2] ** 2 - self.at(self.q, p)) / size

    def push(self, p, gap, hold):
        n, d = self.normal(p)
        return p + n * (np.clip(gap - d, 0, 6) - np.clip(d - gap - 2, 0, 6) * hold)[:, None]  # kafaya girme, havada da kopma


def scatter(body, m, count, rnd):
    """Yüzey alanına göre eşit dağılmış kökler, iki yanda da."""
    size = np.hypot(body.gx, body.gy)
    z = np.sqrt(np.maximum(body.q, 1))
    w = np.where(body.q > 1, m * np.minimum(np.hypot(size, 2 * z) / (2 * z), 14), 0).ravel()
    i = rnd.choice(w.size, count, p=w / w.sum())
    p = np.column_stack([i % W + rnd.random(count) - 0.5, i // W + rnd.random(count) - 0.5])
    z = np.sqrt(np.maximum(map_coordinates(body.q, [p[:, 1], p[:, 0]], order=1, mode='nearest'), 0.3))
    return np.column_stack([p, z * np.where(rnd.random(count) < 0.72, 1, -1)])


def grow(body, root, comb, length, lift, gap, mess, pull, clumps, rnd, steps=14, hold=0.3):
    """Tel başına yol: kökten çıkar, taranan yöne yatar, kafaya girmez, ucuna doğru tutama toplanır."""
    def path(p, length, lift, gap, mess):
        c = comb(p[:, 0], p[:, 1]).astype(float)
        c /= np.linalg.norm(c, axis=1, keepdims=True)
        c = c + rnd.normal(0, 1, c.shape) * mess
        bend = rnd.normal(0, 1, p.shape) * mess * 0.7
        out = [p]
        for k in range(steps - 1):
            t = k / (steps - 1)
            n, _ = body.normal(p)
            d = c - n * np.sum(c * n, axis=1, keepdims=True) * 0.95
            d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-6
            d = d + n * (lift * (1.5 - 2.1 * t))[:, None] + bend * t + np.array([0, 0.2, 0]) * t
            d /= np.linalg.norm(d, axis=1, keepdims=True)
            p = body.push(p + d * (length / (steps - 1))[:, None], gap * min(1, t * 3) + 0.12, hold)
            out.append(p)
        return np.stack(out, 1)

    p = path(root, length, lift, gap, mess * (0.3 if pull else 1))
    if pull:
        for share, amount in ((1, pull), (5, pull * 0.75)):  # büyük tutam, içinde küçük tutam
            pick = rnd.choice(len(root), min(clumps * share, len(root)), replace=False)
            guide = path(root[pick], length[pick], lift[pick], gap[pick] * 1.05, mess) if share == 1 else p[pick]
            near = cKDTree(root[pick]).query(root)[1]
            s = np.linspace(0, 1, steps)[None, :, None] ** 1.5 * (amount * smooth(6, 20, length))[:, None, None]
            p = p * (1 - s) + (guide[near] + (p[:, :1] - guide[near][:, :1]) * 0.4) * s
    return p


# ---- Işık ----
def unit(*v):
    return np.array(v, np.float32) / np.linalg.norm(v)


# yön (yüzeyden ışığa), renk
LIGHTS = [(unit(0.62, -0.75, 0.5), (1.75, 1.6, 1.42)), (unit(-0.75, -0.25, 0.7), (0.2, 0.23, 0.28)), (unit(-0.6, -0.75, -0.45), (1.7, 1.4, 1.05))]
SKY = [unit(0, -1, 0.15), unit(0.7, -0.4, 0.6), unit(-0.7, -0.4, 0.6), unit(0, 0.1, 1), unit(0.2, 0.7, 0.7)]
VOX, BOX = 1.6, (np.array([0, 20, -130], np.float32), np.array([400, 600, 150], np.float32))


class Shadow:
    """Saç yoğunluğu ve gövde hacmi; noktadan ışığa yürüyüp ne kadar ışık kaldığını verir."""

    def __init__(self, body, strands):
        lo, hi = BOX
        n = np.ceil((hi - lo) / VOX).astype(int)
        p = np.concatenate([(q[:, 1:] + q[:, :-1]).reshape(-1, 3) / 2 for q in strands])
        w = np.concatenate([np.linalg.norm(np.diff(q, axis=1), axis=2).ravel() for q in strands])
        i = ((p - lo) / VOX).astype(int)
        ok = np.all((i >= 0) & (i < n), axis=1)
        i = i[ok]
        hair = np.bincount(i[:, 2] * n[1] * n[0] + i[:, 1] * n[0] + i[:, 0], w[ok], n.prod()).reshape(n[2], n[1], n[0]) * 0.2 / VOX**3
        z, y, x = [lo[k] + (np.arange(n[k]) + 0.5) * VOX for k in (2, 1, 0)]
        q = map_coordinates(body.q, np.meshgrid(y, x, indexing='ij'), order=1, mode='nearest')
        solid = (q[None] - z[:, None, None] ** 2 > 60) * 0.6
        self.vol = torch.from_numpy(np.stack([hair, solid]).astype(np.float32))[None]

    def __call__(self, p, direction, reach, steps=22):
        lo, hi = BOX
        t = (np.linspace(0, 1, steps + 1)[1:] ** 1.6 * reach).astype(np.float32)
        dt = np.diff(t, prepend=0)
        p = torch.from_numpy(((p - lo) / (hi - lo) * 2 - 1).astype(np.float32))
        d = torch.from_numpy((direction / (hi - lo) * 2).astype(np.float32))
        p = p + (torch.rand(p.shape) - 0.5) * torch.from_numpy((VOX * 3 / (hi - lo)).astype(np.float32))  # ızgara halkalarını kırar
        total = torch.zeros(len(p))
        for k in range(steps):
            g = (p + d * float(t[k] + 0.9))[None, None, None]
            total += torch.nn.functional.grid_sample(self.vol, g, align_corners=False)[0].sum(0).ravel() * float(dt[k])
        return torch.exp(-total).numpy()


def film(c):
    c = np.maximum(c, 0)
    c = c * (2.51 * c + 0.03) / (c * (2.43 * c + 0.59) + 0.14)
    return (np.clip(c, 0, 1) ** (1 / 2.2) * 255).astype(np.float32)


def shade_hair(body, p, shadow, rnd, color, gloss):
    """Tel ışıması: kaymış iki parlama (beyaz ve saç renginde) + arkadan süzülen ışık."""
    n, k, _ = p.shape
    t = np.gradient(p, axis=1)
    t /= np.linalg.norm(t, axis=2, keepdims=True) + 1e-6
    t = t.reshape(-1, 3)
    q = p.reshape(-1, 3)
    normal, _ = body.normal(q)
    col = np.array(color, np.float32) * np.exp(rnd.normal(0, 0.24, (n, 1)) + rnd.normal(0, 0.05, (n, 3)))
    col = np.repeat(col, k, 0) * np.tile(np.linspace(0.75, 1.25, k), n)[:, None]
    jitter = np.repeat(rnd.normal(0, 0.09, n), k)
    view = np.array([0, 0, 1], np.float32)
    sky = sum(shadow(q, d, 55, 9) for d in SKY) / len(SKY)
    out = col * (sky**1.15 * np.repeat(rnd.uniform(0.7, 1.2, n), k))[:, None] * np.array([0.42, 0.43, 0.47])

    def lobe(half, shift, power):
        s = t + normal * (shift + jitter)[:, None]
        s /= np.linalg.norm(s, axis=1, keepdims=True)
        return np.clip(1 - (s @ half) ** 2, 0, 1) ** (power / 2)

    for d, power in LIGHTS:
        lit = shadow(q, d, 150)
        half = (d + view) / np.linalg.norm(d + view)
        diffuse = np.sqrt(np.clip(1 - (t @ d) ** 2, 0, 1)) * np.clip(0.45 + 0.55 * (normal @ d), 0.04, 1)
        face = np.clip(0.3 + normal @ d, 0, 1)
        glow = max(0.0, -d[2]) * 1.6
        spec = gloss * face[:, None] * (0.1 * lobe(half, -0.12, 130)[:, None] + 2.6 * col * lobe(half, 0.14, 34)[:, None])
        out += lit[:, None] * np.array(power) * (col * (diffuse + glow)[:, None] + spec)
    return out.reshape(n, k, 3)


S = 6  # çizim ölçeği; çıktı 2


def draw_strands(img, sets, front):
    """Bütün parçalar tek listede uzaktan yakına çizilir; teller birbirini gerçekten örter."""
    seg, col = [], []
    for p, c in sets:
        keep = (p[:, 1:, 2] + p[:, :-1, 2]) / 2 > 0
        keep = keep if front else ~keep
        seg.append(np.concatenate([p[:, :-1], p[:, 1:]], 2)[keep])
        col.append(((c[:, 1:] + c[:, :-1]) / 2)[keep])
    seg, col = np.concatenate(seg), film(np.concatenate(col))
    o = np.argsort(seg[:, 2] + seg[:, 5])
    xy = np.round((seg[o][:, [0, 1, 3, 4]] + 0.5) * S * 16).astype(int).tolist()
    line_ = cv2.line
    for (x0, y0, x1, y1), c in zip(xy, col[o].tolist()):
        line_(img, (x0, y0), (x1, y1), c, 1, cv2.LINE_AA, 4)


def big(a):
    return cv2.resize(a.astype(np.float32), (W * S, H * S), interpolation=cv2.INTER_CUBIC)


def skin_image(body, st, shadow, cover, scalp, beard, rnd):
    ys, xs = np.mgrid[0:H * 2, 0:W * 2].astype(np.float32) / 2
    flat = np.column_stack([xs.ravel(), ys.ravel()])
    z = np.sqrt(np.maximum(body.at(body.q, flat), 0))
    p = np.column_stack([flat, z])
    n, _ = body.normal(p)
    at = lambda a: body.at(a.astype(np.float32), flat)
    col = np.tile(np.array([[0.50, 0.30, 0.205]]), (len(p), 1))
    lips = at(blur(mask([(333, 291), (334, 299), (331, 311), (322, 313), (311, 305), (321, 296)]), 1.4))[:, None]
    col *= 1 - lips * np.array([0.12, 0.42, 0.42])
    dark = np.clip(at(scalp * cover) ** 0.8 * 0.72 + at(beard) * (0.8 if st['beard'] > 5 else 0.62 if st['beard'] else 0), 0, 0.85)[:, None]
    col = col * (1 - dark) + np.array([0.035, 0.024, 0.019]) * dark
    cape = smooth(0, 3, flat[:, 1] - (448 + 14 * np.sin((flat[:, 0] - 90) / 95)))[:, None]
    col = col * (1 - cape) + np.array([0.014, 0.014, 0.016]) * cape
    grain = blur(rnd.normal(0, 1, (H * 2, W * 2)).astype(np.float32), 0.9).ravel()
    sky = sum(shadow(p + n * 2, d, 70, 12) * np.clip(0.25 + n @ d, 0, 1) for d in SKY) / len(SKY)
    out = col * sky[:, None] * 0.5
    for d, power in LIGHTS:
        lit = cv2.GaussianBlur(shadow(p + n * 2.2, d, 150).reshape(H * 2, W * 2), (0, 0), 1.2).ravel()
        c = n @ d
        wrap = np.clip((c[:, None] + np.array([0.28, 0.13, 0.08])) / np.array([1.28, 1.13, 1.08]), 0, 1)  # kırmızı deride daha derine yayılır
        half = (d + np.array([0, 0, 1])) / np.linalg.norm(d + np.array([0, 0, 1]))
        sp = np.clip(n @ half, 0, 1) ** 22 * 0.075 * (1 + 0.5 * grain) * (1 - 0.7 * dark[:, 0]) * (1 - 0.7 * cape[:, 0])
        out += lit[:, None] * np.array(power) * (col * wrap * 0.62 + sp[:, None] * np.clip(c * 4, 0, 1)[:, None])
    out *= ((1 + 0.02 * grain) * (0.8 - 0.35 * smooth(350, 450, flat[:, 1])))[:, None]
    return film(out).reshape(H * 2, W * 2, 3)


def render(name, body):
    st = STYLES[name]
    rnd = np.random.default_rng(11)
    cover = st['base'] + (1 - st['base']) * smooth(0, 1, (st['fade'](X) - Y) / st['band'])
    scalp, beard = blur(mask(SCALP), 1.1), blur(mask(BEARD), 0.9)
    buzz = st['top'] < 8

    root = scatter(body, (scalp * cover) ** 0.75, 130000, rnd)
    rx, ry = root[:, 0], root[:, 1]
    c = body.at(cover.astype(np.float32), root)
    topness = smooth(196, 126, ry + (rx < 130) * (130 - rx) * 0.55)
    if name == 'side-part':
        topness = np.maximum(smooth(3, -4, ry - PART(rx)), (root[:, 2] < 0) * smooth(190, 130, ry))
    full = st['side'] + (st['top'] - st['side']) * topness
    if name == 'side-part':
        full = full * (0.16 + 0.84 * smooth(335, 170, ry)) * (1 - 0.6 * smooth(228, 244, rx) * smooth(185, 205, ry))
    if name == 'textured-crop':
        full = full * (0.75 + 0.4 * smooth(230, 285, rx))
    if name in ('skin-fade', 'sakal'):
        full = full * (0.55 + 0.5 * smooth(120, 250, rx))
    grown = np.clip((c - 0.12) / 0.88, 0, 1) ** 1.5
    length = (1.2 + (full - 1.2) * grown) * rnd.uniform(0.7, 1.1, len(rx))
    front = smooth(205, 290, rx) * topness
    lift = st['lift'] * (0.3 + 0.7 * topness) * (1 + (0.7 * front if name in ('skin-fade', 'sakal') else 0))
    gap = st['vol'] * (0.16 + 0.84 * topness) * grown * rnd.random(len(rx)) ** 0.8
    sets = [grow(body, root, st['comb'], length, lift, gap, st['mess'], st['pull'], 650 if name == 'textured-crop' else 1100, rnd, 5 if buzz else 14)]

    tip = sets[0][:, [len(sets[0][0]) // 2, -1]].reshape(-1, 3)
    sets[0] = sets[0][(body.at(blur(mask(EAR), 1), tip).reshape(-1, 2) < 0.25).all(1)]  # kulağın içinden geçen teller

    if st['beard']:
        long = st['beard'] > 5
        root = scatter(body, beard, 70000 if long else 45000, rnd)
        rx, ry = root[:, 0], root[:, 1]
        low = smooth(285, 352, ry)
        bl = (st['beard'] * (0.32 + 0.68 * low * smooth(225, 300, rx)) if long else np.full(len(rx), st['beard'])) * rnd.uniform(0.6, 1.1, len(rx))
        if long:
            bl[(ry < 304) & (rx > 298)] = 8
        comb = lambda x, y: mixv(mixv((0.25, 1, 0), (0.6, 0.8, 0), smooth(325, 365, y)), (-0.55, 0.85, 0), ((y < 304) & (x > 298)).astype(float))
        sets.append(grow(body, root, comb, bl, np.full(len(rx), 0.75 if long else 0.45), (7 if long else 0.2) * rnd.random(len(rx)) * low, 0.13, 0.5 if long else 0, 900, rnd, 8 if long else 4, 0.0))

    # kaş ve kapalı gözün kirpiği
    k = rnd.random(520)
    bx, by = 322 - k * 36, 197 - np.sin(k * 2.5) * 6 + rnd.normal(0, 1.5, 520) * (1 - k * 0.6)
    place = lambda x, y: np.column_stack([x, y, np.sqrt(np.maximum(body.q[y.astype(int), x.astype(int)], 1))])
    sets.append(grow(body, place(bx, by), lambda x, y: mixv((-0.8, -0.5, 0), (-1, 0.35, 0), smooth(315, 292, x)), np.full(520, 7.0), np.full(520, 0.2), np.full(520, 0.3), 0.1, 0, 0, rnd, 6))
    k = rnd.random(150)
    lash = place(316 - k * 25, 224 - k * 1.5 + np.sin(k * 3.14) * 3.5)
    sets.append(grow(body, lash, lambda x, y: np.tile([[0.5, 0.9, 0.2]], (len(x), 1)), np.full(150, 5.0), np.full(150, 0.5), np.full(150, 1.0), 0.12, 0, 0, rnd, 5))

    shadow = Shadow(body, sets)
    tone = [(0.04, 0.0215, 0.0118)] + [(0.042, 0.023, 0.013)] * (len(sets) - 1)
    lit = [(p, shade_hair(body, p, shadow, rnd, t, 1.0 if i == 0 else 0.6)) for i, (p, t) in enumerate(zip(sets, tone))]

    g = big(np.exp(-(((X - 205) / 200) ** 2) - ((Y - 215) / 230) ** 2))[..., None]
    img = np.array([13, 13, 15]) * (1 - g) + np.array([74, 67, 59]) * g  # sıcak stüdyo fonu
    img = np.ascontiguousarray(img.clip(0, 255).astype(np.uint8))
    draw_strands(img, lit, False)
    edge = big(blur((body.q / (np.hypot(body.gx, body.gy) + 1e-3)).clip(-3, 3), 1.1))
    al = np.clip(edge * S * 0.7 + 0.5, 0, 1)[..., None]
    skin = cv2.resize(skin_image(body, st, shadow, cover, scalp, beard, rnd), (W * S, H * S), interpolation=cv2.INTER_CUBIC)
    img = np.ascontiguousarray((img * (1 - al) + skin * al).clip(0, 255).astype(np.uint8))
    draw_strands(img, lit, True)

    img = cv2.resize(img, (W * 2, H * 2), interpolation=cv2.INTER_AREA).astype(np.float32)
    img *= 1 - 0.55 * smooth(0.55, 1.0, np.linspace(0, 1, H * 2))[:, None, None]
    OUT.mkdir(parents=True, exist_ok=True)
    cv2.imencode('.webp', img.clip(0, 255).astype(np.uint8)[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 86])[1].tofile(OUT / f'{name}.webp')  # imwrite Türkçe yol adında sessizce düşer


if __name__ == '__main__':
    body = Body()
    for name in sys.argv[1:] or STYLES:
        render(name, body)
        print('tamam', name, flush=True)
