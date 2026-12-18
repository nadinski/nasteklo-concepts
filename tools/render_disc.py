# Рендер стеклянного диска Ø124 × 4 мм с полностью скруглённой кромкой R2 и отверстием Ø15 (SDF + raymarching, numpy)
import numpy as np, cv2, sys

R, T, RB, RH = 62.0, 4.0, 2.0, 7.5


def smax(a, b, k):
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.maximum(a, b) + h * h * k / 4


def sdf(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    rxz = np.sqrt(x * x + z * z)
    qx = rxz - (R - RB)
    qy = np.abs(y) - (T / 2 - RB)
    d = np.sqrt(np.maximum(qx, 0) ** 2 + np.maximum(qy, 0) ** 2) + np.minimum(np.maximum(qx, qy), 0) - RB
    return smax(d, RH - rxz, 1.0)        # отверстие с мягкой фаской


def normal(p):
    e = 0.004
    n = np.stack([sdf(p + [e, 0, 0]) - sdf(p - [e, 0, 0]), sdf(p + [0, e, 0]) - sdf(p - [0, e, 0]), sdf(p + [0, 0, e]) - sdf(p - [0, 0, e])], -1)
    return n / np.linalg.norm(n, axis=-1, keepdims=True)


def env(d):
    """студия: светлый потолок, софтбокс сверху-спереди, полоса света справа, тёмная карточка сзади слева"""
    x, y, z = d[..., 0], d[..., 1], d[..., 2]
    c = 0.62 + 0.33 * np.clip(y * 1.4 + 0.2, 0, 1)
    soft = np.exp(-((x - 0.1) / 0.4) ** 4 - ((y - 0.45) / 0.22) ** 4)
    strip = np.exp(-((x - 0.92) / 0.08) ** 2) * (np.abs(y - 0.2) < 0.45)
    dark = np.exp(-((x + 0.75) / 0.25) ** 2 - ((y - 0.05) / 0.35) ** 2)
    return np.clip(c + 0.9 * soft + 0.6 * strip - 0.55 * dark, 0, 1.6)


def render(W, H, cam, look, fov, floor_y=-9.0, shadow_r=1.0):
    cam, look = np.array(cam, float), np.array(look, float)
    f = look - cam; f /= np.linalg.norm(f)
    r = np.cross(f, [0, 1, 0]); r /= np.linalg.norm(r)
    u = np.cross(r, f)
    a = np.tan(np.radians(fov) / 2)
    xs = (np.arange(W) + .5) / W * 2 - 1
    ys = 1 - (np.arange(H) + .5) / H * 2
    X, Y = np.meshgrid(xs * a * W / H, ys * a)
    d = f + X[..., None] * r + Y[..., None] * u
    d /= np.linalg.norm(d, axis=-1, keepdims=True)
    d = d.reshape(-1, 3)
    t = np.zeros(len(d)); hit = np.zeros(len(d), bool); alive = np.ones(len(d), bool)
    for _ in range(160):
        idx = np.where(alive)[0]
        if not len(idx): break
        p = cam + d[idx] * t[idx, None]
        s = sdf(p)
        h = s < 0.003
        hit[idx[h]] = True; alive[idx[h]] = False
        t[idx[~h]] += np.maximum(s[~h] * 0.9, 0.002)
        far = t[idx] > 600; alive[idx[far]] = False
    def floor_shade(p0, dd):
        tf = (floor_y - p0[:, 1]) / np.minimum(dd[:, 1], -1e-6)
        pf = p0 + dd * tf[:, None]
        rr = np.sqrt(pf[:, 0] ** 2 + pf[:, 2] ** 2)
        base = 0.985 - 0.06 * np.exp(-(rr / 140) ** 2)                     # пол чуть темнее под объектом, к краям — белый
        shadow = 0.07 * shadow_r * np.clip(1 - (rr - (R - 20)) / 28, 0, 1)
        caustic = 0.10 * shadow_r * np.exp(-((rr - (R + 1.5)) / 2.2) ** 2)  # светлый ободок-каустика от скруглённой кромки
        return base - shadow + caustic

    def bg(p0, dd):
        out = np.full(len(dd), 0.985)
        down = dd[:, 1] < -1e-4
        out[down] = floor_shade(p0[down], dd[down])
        return out

    col = np.ones((len(d), 3))
    miss = ~hit
    col[miss] = bg(np.repeat(cam[None], miss.sum(), 0), d[miss])[:, None]
    ih = np.where(hit)[0]
    p = cam + d[ih] * t[ih, None]
    n = normal(p)
    v = d[ih]
    cosi = np.clip(-(n * v).sum(-1), 0, 1)
    F = 0.04 + 0.96 * (1 - cosi) ** 5
    refl = v + 2 * cosi[:, None] * n
    E = env(refl)
    dev = 1 - np.abs(n[:, 1])
    eta = 1 / 1.46
    k = 1 - eta * eta * (1 - cosi * cosi)
    rf = eta * v + (eta * cosi - np.sqrt(np.maximum(k, 0)))[:, None] * n
    # плоская пластина возвращает луч на место; скруглённая кромка работает как линза и сильно отклоняет его
    dt = v + (rf - v) * np.clip(dev * 2.4, 0, 1)[:, None] * 2.2
    dt /= np.linalg.norm(dt, axis=-1, keepdims=True)
    through = bg(p, dt)
    through *= 1 - 0.55 * np.clip((dev - 0.55) / 0.4, 0, 1) ** 1.5         # у самого края — полное внутреннее отражение, темнее
    through += 0.25 * np.exp(-((dev - 0.35) / 0.08) ** 2)                 # светлая полоса на скруглении
    c = F * E + (1 - F) * through * 0.985
    tint = np.array([0.95, 0.975, 1.0])
    w = np.clip(dev * 1.5, 0, 1)[:, None] * 0.8 + 0.2
    col[ih] = c[:, None] * (tint * w + (1 - w))
    img = (np.clip(col, 0, 1) * 255).reshape(H, W, 3)[..., ::-1].astype(np.uint8)
    return img


if __name__ == '__main__':
    out = sys.argv[1]
    S = 2  # суперсэмплинг
    full = render(1200 * S, 620 * S, cam=(-58, 64, 150), look=(0, -6, 4), fov=36)
    cv2.imwrite(out + '/object-disc.png', cv2.resize(full, (1200, 620), interpolation=cv2.INTER_AREA))
    macro = render(560 * S, 560 * S, cam=(11, 5.2, 62 + 16), look=(2, -0.4, 60.6), fov=27, floor_y=-6)
    cv2.imwrite(out + '/object-edge.png', cv2.resize(macro, (560, 560), interpolation=cv2.INTER_AREA))
    print('ok')
