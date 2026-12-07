"""Builds the assets for the 3D Arab-world map on the home page (public/assets/arab-map.js).

Not part of the site build: run it only to regenerate the map assets.
    python3 tools/map/build-map-assets.py SOURCE_DIR
Needs Python 3 with numpy, scipy and Pillow. SOURCE_DIR must hold these public-domain sources:
    bmng.jpg              NASA Blue Marble Next Generation, 5400 x 2700 (true colour)
    shadedrelief.jpg      Natural Earth shaded relief, 10800 x 5400 (used for relief detail only)
    etopo1.jpg            NOAA ETOPO1 colour relief, 5400 x 2700 (used for sea-floor depth only)
    lsmask_1.25min_i.bin  GSHHS land/sea mask, 1.25 arc-minutes (gzip, 0 sea, 1 land, 2 lake)
    earth-topology.png    land elevation, 2048 x 1024 grey (about 36 m per level)
The first four ship in the `basemap-data` Python package (mpl_toolkits/basemap_data); the last
ships in the `three-globe` npm package (example/img). All are equirectangular, -180..180, 90..-90.

Writes to public/assets/map/:
    arab-relief.webp   2048 x 1024 colour texture of the region (land true colour, sea graded to the site's ink)
    arab-height.bin    NX x NY unsigned bytes, row 0 = north; 0 = sea level, 255 = 4600 m
The region and grid size must match REGION / GRID in public/assets/arab-map.js.
"""
import gzip
import os
import sys

import numpy as np
from PIL import Image
from scipy import ndimage

Image.MAX_IMAGE_PIXELS = None
SRC = sys.argv[1] if len(sys.argv) > 1 else '.'
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public', 'assets', 'map')

LON0, LON1, LAT0, LAT1 = -19.0, 63.0, -3.0, 43.0   # west, east, south, north
TEX_W, TEX_H = 2048, 1024
NX, NY = 320, 180
H_MAX_M = 4600.0


def grid(w, h):
    """lon/lat of pixel centres for a w x h raster of the region (row 0 = north)."""
    lon = LON0 + (np.arange(w) + 0.5) / w * (LON1 - LON0)
    lat = LAT1 - (np.arange(h) + 0.5) / h * (LAT1 - LAT0)
    return np.meshgrid(lon, lat)


def sample(img, lon, lat, order=1, south_up=False):
    """Bilinear sample of an equirectangular world raster (H x W or H x W x C)."""
    h, w = img.shape[:2]
    col = (lon + 180.0) / 360.0 * w - 0.5
    row = ((lat + 90.0) if south_up else (90.0 - lat)) / 180.0 * h - 0.5
    if img.ndim == 2:
        return ndimage.map_coordinates(img, [row, col], order=order, mode='nearest')
    return np.stack([ndimage.map_coordinates(img[..., c], [row, col], order=order, mode='nearest') for c in range(img.shape[2])], -1)


def crop_world(path, pad=1.0):
    """Loads only the region (plus padding) of a big world image, as float32 0..1, with its own lon/lat frame."""
    im = Image.open(path)
    w, h = im.size
    x0 = int((LON0 - pad + 180) / 360 * w); x1 = int((LON1 + pad + 180) / 360 * w)
    y0 = int((90 - LAT1 - pad) / 180 * h); y1 = int((90 - LAT0 + pad) / 180 * h)
    arr = np.asarray(im.crop((x0, y0, x1, y1)), dtype=np.float32) / 255.0
    frame = ((x0 / w) * 360 - 180, (x1 / w) * 360 - 180, 90 - (y0 / h) * 180, 90 - (y1 / h) * 180)
    return arr, frame


def sample_crop(arr, frame, lon, lat, order=1):
    lw, le, ln, ls = frame
    h, w = arr.shape[:2]
    col = (lon - lw) / (le - lw) * w - 0.5
    row = (ln - lat) / (ln - ls) * h - 0.5
    if arr.ndim == 2:
        return ndimage.map_coordinates(arr, [row, col], order=order, mode='nearest')
    return np.stack([ndimage.map_coordinates(arr[..., c], [row, col], order=order, mode='nearest') for c in range(arr.shape[2])], -1)


def lum(rgb):
    return rgb[..., 0] * 0.2126 + rgb[..., 1] * 0.7152 + rgb[..., 2] * 0.0722


def srgb_to_lin(c):
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def lin_to_srgb(c):
    c = np.clip(c, 0, 1)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)


def main():
    os.makedirs(OUT, exist_ok=True)
    lon, lat = grid(TEX_W, TEX_H)

    # Land / sea mask at 1.25' (rows start at the south pole), antialiased by sampling at 2x and averaging.
    mask_world = np.frombuffer(gzip.decompress(open(os.path.join(SRC, 'lsmask_1.25min_i.bin'), 'rb').read()), np.uint8).reshape(8640, 17280)
    lon2, lat2 = grid(TEX_W * 2, TEX_H * 2)
    m2 = (sample(mask_world.astype(np.float32), lon2, lat2, order=0, south_up=True) == 1).astype(np.float32)
    land = m2.reshape(TEX_H, 2, TEX_W, 2).mean(axis=(1, 3))
    land = ndimage.gaussian_filter(land, 0.6)

    # True colour (Blue Marble), in linear light.
    bm, bmf = crop_world(os.path.join(SRC, 'bmng.jpg'))
    color = srgb_to_lin(sample_crop(bm, bmf, lon, lat, order=3).clip(0, 1))

    # Relief detail from the Natural Earth shaded relief: high-pass of its luminance.
    sr, srf = crop_world(os.path.join(SRC, 'shadedrelief.jpg'))
    srl = lum(srgb_to_lin(sr))
    srl = sample_crop(srl, srf, lon, lat, order=3)
    base = ndimage.gaussian_filter(srl, 7.0) + 1e-4
    detail = np.clip(srl / base, 0.55, 1.6)
    color = color * (detail ** 0.85)[..., None]

    # Land grade: a touch less saturated and darker than the raw photo, warm, so the saffron arcs read on top.
    l = lum(color)[..., None]
    color = l + (color - l) * 0.82
    color = color * np.array([1.0, 0.93, 0.84]) * 0.78

    # Sea: depth from the ETOPO1 colour relief (lighter blue = shallower), graded to the site's ink and lagoon.
    et, etf = crop_world(os.path.join(SRC, 'etopo1.jpg'))
    etl = lum(sample_crop(et, etf, lon, lat, order=1))
    # ETOPO1 sea luminance: about 0.37-0.45 open ocean, 0.45-0.65 deep inland seas, 0.8+ continental shelf.
    etl = ndimage.gaussian_filter(etl, 1.2)
    shallow = np.clip((etl - 0.47) / 0.36, 0, 1) ** 1.5
    deep = srgb_to_lin(np.array([16, 38, 42]) / 255.0)          # a hair lighter than the section ink #0f2427
    mid = srgb_to_lin(np.array([20, 50, 54]) / 255.0)
    shelf = srgb_to_lin(np.array([31, 78, 80]) / 255.0)
    sea = deep + (mid - deep) * np.clip(shallow * 2.2, 0, 1)[..., None]
    sea = sea + (shelf - sea) * (shallow ** 1.8)[..., None]
    # faint light along the coast
    dist = ndimage.distance_transform_edt(land < 0.5)
    coast = np.exp(-dist / 2.5) * 0.32
    sea = sea + (srgb_to_lin(np.array([62, 122, 120]) / 255.0) - sea) * (coast * (1 - land))[..., None]

    out = sea * (1 - land[..., None]) + color * land[..., None]
    rgb = (lin_to_srgb(out) * 255 + 0.5).astype(np.uint8)
    Image.fromarray(rgb).save(os.path.join(OUT, 'arab-relief.webp'), quality=86, method=6)

    # Heights for the mesh: elevation smoothed, land only, NX x NY bytes, row 0 = north.
    topo = np.asarray(Image.open(os.path.join(SRC, 'earth-topology.png')).convert('L'), dtype=np.float32) * 36.0
    hl, hla = grid(NX, NY)
    elev = sample(topo, hl, hla, order=3)
    elev = ndimage.gaussian_filter(np.clip(elev, 0, None), 0.9)
    lm = (sample(mask_world.astype(np.float32), hl, hla, order=0, south_up=True) == 1).astype(np.float32)
    lm = ndimage.gaussian_filter(lm, 0.7)
    elev = elev * np.clip(lm * 1.6, 0, 1)
    hb = np.clip(elev / H_MAX_M * 255.0 + 0.5, 0, 255).astype(np.uint8)
    hb.tofile(os.path.join(OUT, 'arab-height.bin'))
    print('texture', rgb.shape, 'heights', hb.shape, 'max m', float(elev.max()))


if __name__ == '__main__':
    main()
