"""Turn the supplied SLEIGH sprite packs into game-ready WebP sprites.

Usage: python3 scripts/prep_sprites.py <packs-dir>
       python3 scripts/prep_sprites.py --survivor <id> <scared.png> <saved.png>
       python3 scripts/prep_sprites.py --pair <id> <nameA> <a.png> <nameB> <b.png>   (props, e.g. the finale tree)
  <packs-dir> holds the unzipped packs: queen/, glutes/, jesus/ (each with manifest.json).

For every pose: clears faint alpha noise, adds a heavy outer ink stroke to match the
key art, gives the drag queen a night-neon grade (her art was lit flat), and resizes.
Poses keep their full canvas so every pose of a character shares one bottom-centre pivot.
Gore parts are cut from the sheets (manifest rectangles) and trimmed.
"""
import json
import sys
from pathlib import Path

import cv2
import numpy as np

OUT = Path(__file__).resolve().parent.parent / 'public' / 'assets' / 'sprites'
INK = np.array([24, 8, 13], np.float32)  # #0d0818 in BGR

CHARS = {
    # name in game: (pack folder, target pose height, neon grade?)
    'queen': ('queen', 800, True),
    'gym': ('glutes', 800, False),
    'santa': ('santacon_santa', 800, False),
    'leather': ('leather_daddy', 800, False),
    'clubkid': ('club_kid', 800, False),
    'church': ('churchgoer', 800, False),
    'churchman': ('male_churchgoer', 800, False),
    'teen': ('mall_teen', 800, False),
    'pumpkin': ('pumpkin_spice_mom', 800, False),
    'sweater': ('christmas_sweater_zombie', 800, False),
    'scio': ('scientology_guy', 800, False),
    'mormon': ('mormon_bike_helmet', 800, False),
    'influencer': ('female_influencer', 800, False),
    'rocker': ('hair_band_lead_singer', 800, False),
    'rapper': ('rapper', 800, False),
    'producer': ('producer', 800, False),
    'alt': ('alt_person', 800, False),
    'furry': ('furry_person', 800, False),
    'valet': ('valet', 800, False),
    'wrapper': ('mall_gift_wrapper', 800, False),
    'lifeguard': ('rooftop_lifeguard', 800, False),
    'bouncer': ('nightclub_bouncer', 800, False),
    'baller': ('basketball_player', 800, False),
    'swimmer': ('male_swimmer', 800, False),
    'swimmer2': ('female_swimmer', 800, False),
    'partygoer': ('flamboyant_partygoer', 800, False),
    'biker': ('butch_biker', 800, False),
    'laborer': ('mexican_day_laborer', 800, False),
    'shopkeeper': ('korean_store_owner', 800, False),
    'redjacket': ('red_streetwear', 800, False),
    'bluevest': ('blue_streetwear', 800, False),
    'lowrider': ('lowrider_streetwear', 800, False),
    'choir': ('adult_choir_singer', 800, False),
    'gymreg': ('gym_regular', 800, False),
    'gymstaff': ('gym_staff', 800, False),
    'bible': ('bible_thumper', 800, False),
    'samples': ('mall_samples_worker', 800, False),
    'cart': ('shopping_cart_survivor', 800, False),
    'star': ('former_star', 800, False),
    'mallcop': ('mall_cop', 800, False),
    'king': ('king_of_the_boulevard', 800, False),
    'bombshell': ('boulevard_bombshell', 800, False),
    'reindeermom': ('lightup_reindeer_mom', 800, False),
    'contest': ('contest_winner', 800, False),
    'gaga': ('the_gaga_guy', 800, False),
    'jesus': ('jesus', 1280, False),
    'rudolph': ('rudolph', 1280, False),
    'mallsanta': ('mall_santa', 1280, False),
    'gangrene': ('lady_gangrene', 1280, False),
    'chad': ('chad', 1280, False),
}
POSES = {'walk': 'walk', 'walk_left_arm_gone': 'walk_l', 'walk_right_arm_gone': 'walk_r', 'lunge': 'lunge', 'death': 'death',
         # Rudolph's pack names forelegs instead of arms
         'walk_left_foreleg_gone': 'walk_l', 'walk_right_foreleg_gone': 'walk_r',
         # the churchgoer's low pose for clawing out of a grave
         'grave_emergence_crawl': 'crawl',
         # boss-only poses
         'throw': 'throw', 'bell': 'bell', 'hurt': 'hurt', 'split': 'split', 'pose': 'pose'}
PARTS = {'left_arm': 'arm_l', 'right_arm': 'arm_r', 'left_foreleg': 'arm_l', 'right_foreleg': 'arm_r', 'head': 'head'}


def clean(img):
    a = img[:, :, 3]
    a[a < 28] = 0
    return img


def ink_stroke(img, px):
    """Composite the sprite over a dilated ink silhouette (outer outline only)."""
    a = img[:, :, 3].astype(np.float32) / 255
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * px + 1, 2 * px + 1))
    d = cv2.dilate(a, k)
    d = cv2.GaussianBlur(d, (3, 3), 0)
    rgb = img[:, :, :3].astype(np.float32)
    out_rgb = rgb * a[..., None] + INK * (1 - a[..., None])
    out = np.dstack([out_rgb, np.maximum(a, d) * 255]).clip(0, 255).astype(np.uint8)
    return out


def neon_grade(img):
    """Night grade: violet-tinted shadows, hot-pink rim from the left, cyan rim from the right."""
    rgb = img[:, :, :3].astype(np.float32)
    a = img[:, :, 3].astype(np.float32) / 255
    lum = rgb.mean(axis=2, keepdims=True) / 255
    shadow = (1 - lum) ** 1.5
    tint = np.array([1.0, 0.80, 0.90], np.float32)  # BGR: pull green down, keep blue
    rgb = rgb * (1 - 0.35 * shadow) + rgb * tint * (0.35 * shadow)
    rgb *= 0.93
    w = max(4, img.shape[1] // 90)
    left_edge = np.clip(a - np.roll(a, w, axis=1), 0, 1)    # alpha drops to the left
    right_edge = np.clip(a - np.roll(a, -w, axis=1), 0, 1)  # alpha drops to the right
    left_edge = cv2.GaussianBlur(left_edge, (0, 0), w * 0.6)
    right_edge = cv2.GaussianBlur(right_edge, (0, 0), w * 0.6)
    pink = np.array([154, 46, 255], np.float32)
    cyan = np.array([255, 230, 46], np.float32)
    rgb = rgb * (1 - 0.55 * left_edge[..., None]) + pink * 0.55 * left_edge[..., None]
    rgb = rgb * (1 - 0.5 * right_edge[..., None]) + cyan * 0.5 * right_edge[..., None]
    img[:, :, :3] = rgb.clip(0, 255).astype(np.uint8)
    return img


def save(img, path, height=None, max_side=None):
    h, w = img.shape[:2]
    s = (height / h) if height else min(1.0, max_side / max(h, w))
    if s != 1:
        img = cv2.resize(img, (round(w * s), round(h * s)), interpolation=cv2.INTER_AREA)
    path.parent.mkdir(parents=True, exist_ok=True)
    cv2.imwrite(str(path), img, [cv2.IMWRITE_WEBP_QUALITY, 86])
    return img.shape[1], img.shape[0]


def trim(img):
    ys, xs = np.where(img[:, :, 3] > 0)
    return img[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


def main(packs):
    meta = {}
    for name, (folder, height, grade) in CHARS.items():
        root = packs / folder
        man = json.loads((root / 'manifest.json').read_text())
        files = {a['id']: root / a['path'] for a in man['assets']}
        meta[name] = {'poses': {}, 'parts': {}}
        for src_id, dst in POSES.items():
            if src_id not in files:
                continue
            img = clean(cv2.imread(str(files[src_id]), cv2.IMREAD_UNCHANGED))
            if grade:
                img = neon_grade(img)
            img = ink_stroke(img, max(3, img.shape[0] // 220))
            meta[name]['poses'][dst] = save(img, OUT / name / f'{dst}.webp', height=height)
        # gore parts: separate files if supplied, else crop the sheet
        rects = man.get('gore_sheet_rectangles_px')
        sheet = cv2.imread(str(files['gore_parts_sheet']), cv2.IMREAD_UNCHANGED)
        for part, dst in PARTS.items():
            if part not in files and part not in (rects or {}):
                continue
            if part in files:
                img = cv2.imread(str(files[part]), cv2.IMREAD_UNCHANGED)
            else:
                x, y, w, h = rects[part]
                img = sheet[y:y + h, x:x + w].copy()
            img = clean(img)
            if grade:
                img = neon_grade(img)
            img = trim(ink_stroke(np.pad(img, ((8, 8), (8, 8), (0, 0))), 4))
            meta[name]['parts'][dst] = save(img, OUT / name / f'{dst}.webp', max_side=360)
    (OUT / 'sizes.json').write_text(json.dumps(meta, indent=1))
    print(json.dumps(meta))


def survivor(sid, scared, saved):
    """Survivors: two poses (scared while in danger, saved when rescued) on a shared canvas."""
    for src, dst in ((scared, 'scared'), (saved, 'saved')):
        img = clean(cv2.imread(str(src), cv2.IMREAD_UNCHANGED))
        img = ink_stroke(img, max(3, img.shape[0] // 220))
        print(dst, save(img, OUT / sid / f'{dst}.webp', height=960))


if __name__ == '__main__':
    if sys.argv[1] == '--pair':
        _, _, sid, na, fa, nb, fb = sys.argv[:7]
        for src, dst in ((fa, na), (fb, nb)):
            img = clean(cv2.imread(src, cv2.IMREAD_UNCHANGED))
            img = ink_stroke(img, max(3, img.shape[0] // 220))
            print(dst, save(img, OUT / sid / f'{dst}.webp', height=1024))
    elif sys.argv[1] == '--survivor':
        survivor(sys.argv[2], Path(sys.argv[3]), Path(sys.argv[4]))
    else:
        main(Path(sys.argv[1]))
