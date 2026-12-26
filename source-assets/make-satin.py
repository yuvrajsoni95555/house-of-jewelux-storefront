"""Draws the maroon satin behind the home slideshow (own artwork, no stock photo)."""
import numpy as np
from PIL import Image, ImageFilter

def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)

def blur(a, sigma):
    r = int(3 * sigma); k = np.exp(-np.arange(-r, r + 1) ** 2 / (2 * sigma ** 2)); k /= k.sum()
    for axis in (0, 1):
        pad = [(r, r) if i == axis else (0, 0) for i in (0, 1)]
        a = np.apply_along_axis(np.convolve, axis, np.pad(a, pad, mode='edge'), k, 'valid')
    return a

def satin(w, h, angle, folds, seed):
    rng = np.random.default_rng(seed)
    y, x = np.mgrid[0:h, 0:w].astype(np.float32) / max(w, h)
    c, s = np.cos(angle), np.sin(angle)
    along, across = x * c + y * s, -x * s + y * c
    warp = .055 * np.sin(5.1 * along + 1.3) + .022 * np.sin(11 * along + 6 * across + .4)
    p = (across + warp) * folds
    height = np.zeros_like(x)
    for k, (f, amp) in enumerate([(1, 1), (1.73, .42), (2.9, .16)]):
        ph = p * f * 2 * np.pi + rng.uniform(0, 6) + 1.4 * np.sin(3.2 * along * f + k)
        height += amp * (1 - np.abs(np.sin(ph / 2)) ** 1.35)
    height = blur(height, max(w, h) / 200)
    gy, gx = np.gradient(height * max(w, h) * .030)
    n = np.dstack([-gx, -gy, np.ones_like(gx)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    light = np.array([-.45, -.62, .64]); light /= np.linalg.norm(light)
    diff = np.clip(n @ light, 0, 1)
    half = light + [0, 0, 1]; half /= np.linalg.norm(half)
    sheen = np.clip(n @ half, 0, 1) ** 14
    occl = .80 + .20 * smooth(.15, 1.1, height)
    base = np.array([0x6C, 0x1A, 0x2B]) / 255
    rgb = base * (.30 + .92 * diff[..., None]) * occl[..., None] + np.array([.58, .30, .32]) * .17 * sheen[..., None]
    # Woven grain: short ribs that bend with the folds, stronger where light grazes the cloth.
    px = max(w, h)
    a = (along + .020 * height) * px; b = (across + warp + .020 * height) * px
    jitter = blur(rng.normal(0, 1, (h, w)), 2.2); jitter /= jitter.std()
    ribs = np.sin(2 * np.pi * (a * .45 + b) / 9 + .9 * jitter) * (.65 + .35 * np.sin(2 * np.pi * (a - b * .35) / 11 + .9 * jitter))
    grain = blur(rng.normal(0, 1, (h, w)), .8); grain /= grain.std()
    rgb = rgb * (1 + (.15 * ribs + .035 * grain)[..., None] * (.55 + .75 * diff[..., None]))
    return np.clip(rgb, 0, 1), x * max(w, h) / w, y * max(w, h) / h

def save(name, rgb, alpha):
    a = Image.fromarray((np.clip(alpha, 0, 1) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.2))
    im = Image.fromarray((rgb * 255).astype('uint8')).convert('RGBA'); im.putalpha(a)
    im.save(name, quality=86, method=6)

# Computer: cloth falls down the right side with a flowing left edge.
rgb, u, v = satin(2000, 1222, -.62, 3.3, 7)
edge = .44 - .07 * v + .035 * np.sin(5.2 * v + .5) + .010 * np.sin(13 * v)
fold = np.exp(-np.clip(u - edge, 0, 1) / .010)
save('assets/maroon-satin.webp', rgb * (1 - .18 * fold[..., None]), (u > edge).astype(float))

# Phone: cloth covers the top, with a flowing lower edge.
rgb, u, v = satin(900, 900, -.5, 2.5, 4)
edge = .93 - .07 * u + .028 * np.sin(6 * u + .8)
fold = np.exp(-np.clip(edge - v, 0, 1) / .014)
save('assets/maroon-satin-small.webp', rgb * (1 - .18 * fold[..., None]), (v < edge).astype(float))
