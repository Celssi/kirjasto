#!/usr/bin/env python3
"""Generate Kirjasto favicon, PWA icons, maskable icons, and iOS splash screens."""

from __future__ import annotations

import io
import struct
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
ICONS = PUBLIC / "icons"
SPLASH = PUBLIC / "splash"

TEAL = (15, 118, 110, 255)
SPINE = (17, 94, 89, 255)
PAGE = (255, 247, 237, 255)
LINE = (214, 211, 209, 255)
BOOKMARK = (245, 158, 11, 255)
SHADOW = (6, 40, 36, 70)

ANY_SIZES = (16, 32, 48, 72, 96, 128, 144, 152, 180, 192, 256, 384, 512)
MASKABLE_SIZES = (192, 512)

# (css_width, css_height, pixel_ratio) — portrait iPhone / iPad
SPLASH_DEVICES = (
    (320, 568, 2),
    (375, 667, 2),
    (414, 736, 3),
    (375, 812, 3),
    (414, 896, 2),
    (414, 896, 3),
    (390, 844, 3),
    (428, 926, 3),
    (393, 852, 3),
    (430, 932, 3),
    (402, 874, 3),
    (440, 956, 3),
    (768, 1024, 2),
    (834, 1112, 2),
    (834, 1194, 2),
    (1024, 1366, 2),
)


def rounded_book(draw: ImageDraw.ImageDraw, box: tuple[float, float, float, float], radius: float) -> None:
    x0, y0, x1, y1 = box
    width = x1 - x0
    height = y1 - y0
    spine_w = max(width * 0.13, 2)
    r = min(radius, spine_w / 2)

    draw.rounded_rectangle(box, radius=radius, fill=PAGE)
    draw.rounded_rectangle((x0, y0, x0 + spine_w, y1), radius=r, fill=SPINE)
    draw.rectangle((x0 + spine_w / 2, y0, x0 + spine_w, y1), fill=SPINE)

    if height < 28:
        return

    line_x0 = x0 + spine_w + width * 0.12
    line_x1 = x1 - width * 0.12
    line_h = max(height * 0.035, 1.5)
    for index in range(3):
        top = y0 + height * (0.32 + index * 0.14)
        draw.rounded_rectangle(
            (line_x0, top, line_x1, top + line_h),
            radius=line_h / 2,
            fill=LINE,
        )

    bookmark_w = width * 0.1
    bookmark_h = height * 0.2
    left = x1 - width * 0.24
    draw.polygon(
        [
            (left, y0),
            (left + bookmark_w, y0),
            (left + bookmark_w, y0 + bookmark_h),
            (left + bookmark_w / 2, y0 + bookmark_h - bookmark_w * 0.45),
            (left, y0 + bookmark_h),
        ],
        fill=BOOKMARK,
    )


def compose_icon(size: int, book_ratio: float) -> Image.Image:
    master = 1024
    canvas = Image.new("RGBA", (master, master), TEAL)
    draw = ImageDraw.Draw(canvas)

    book_h = master * book_ratio
    book_w = book_h * 0.78
    cx = cy = master / 2
    box = (cx - book_w / 2, cy - book_h / 2, cx + book_w / 2, cy + book_h / 2)

    shadow = Image.new("RGBA", (master, master), (0, 0, 0, 0))
    shadow_draw = ImageDraw.Draw(shadow)
    offset = book_h * 0.035
    shadow_draw.rounded_rectangle(
        (box[0] + offset, box[1] + offset, box[2] + offset, box[3] + offset),
        radius=book_h * 0.07,
        fill=SHADOW,
    )
    canvas.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(radius=book_h * 0.03)))

    draw = ImageDraw.Draw(canvas)
    rounded_book(draw, box, radius=book_h * 0.07)

    if size == master:
        return canvas
    return canvas.resize((size, size), Image.Resampling.LANCZOS)


def save_png(image: Image.Image, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    image.save(path, format="PNG", optimize=True)


def write_favicon(master: Image.Image) -> None:
    images = [
        master.resize((size, size), Image.Resampling.LANCZOS)
        for size in (16, 32, 48)
    ]
    entries: list[tuple[int, int, bytes]] = []
    for image in images:
        buffer = io.BytesIO()
        image.save(buffer, format="PNG")
        data = buffer.getvalue()
        width, height = image.size
        entries.append((width if width < 256 else 0, height if height < 256 else 0, data))

    offset = 6 + 16 * len(entries)
    with (PUBLIC / "favicon.ico").open("wb") as handle:
        handle.write(struct.pack("<HHH", 0, 1, len(entries)))
        blobs: list[bytes] = []
        for width, height, data in entries:
            handle.write(struct.pack("<BBBBHHII", width, height, 0, 0, 1, 32, len(data), offset))
            blobs.append(data)
            offset += len(data)
        for data in blobs:
            handle.write(data)


def write_svg() -> None:
    (PUBLIC / "icon.svg").write_text(
        """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <rect width="32" height="32" rx="6" fill="#0f766e"/>
  <rect x="8" y="6.5" width="16" height="19" rx="2.2" fill="#fff7ed"/>
  <rect x="8" y="6.5" width="3.2" height="19" rx="1.2" fill="#115e59"/>
  <rect x="14" y="12" width="7.6" height="1.3" rx="0.65" fill="#d6d3d1"/>
  <rect x="14" y="15.3" width="7.6" height="1.3" rx="0.65" fill="#d6d3d1"/>
  <rect x="14" y="18.6" width="7.6" height="1.3" rx="0.65" fill="#d6d3d1"/>
  <path d="M20.4 6.5h2.3v5.4l-1.15-.95-1.15.95z" fill="#f59e0b"/>
</svg>
""",
        encoding="utf-8",
    )


def write_splashes(book: Image.Image) -> None:
    SPLASH.mkdir(parents=True, exist_ok=True)
    for css_w, css_h, ratio in SPLASH_DEVICES:
        width, height = css_w * ratio, css_h * ratio
        canvas = Image.new("RGBA", (width, height), TEAL)
        mark = max(int(min(width, height) * 0.22), 96)
        icon = book.resize((mark, mark), Image.Resampling.LANCZOS)
        canvas.alpha_composite(icon, ((width - mark) // 2, (height - mark) // 2))
        save_png(canvas, SPLASH / f"apple-splash-{width}x{height}.png")


def main() -> None:
    ICONS.mkdir(parents=True, exist_ok=True)
    any_master = compose_icon(1024, book_ratio=0.68)
    maskable_master = compose_icon(1024, book_ratio=0.52)

    for size in ANY_SIZES:
        save_png(any_master.resize((size, size), Image.Resampling.LANCZOS), ICONS / f"icon-{size}x{size}.png")

    save_png(any_master.resize((180, 180), Image.Resampling.LANCZOS), ICONS / "apple-touch-icon.png")

    for size in MASKABLE_SIZES:
        save_png(
            maskable_master.resize((size, size), Image.Resampling.LANCZOS),
            ICONS / f"maskable-{size}x{size}.png",
        )

    write_favicon(any_master)
    write_svg()
    write_splashes(any_master)
    print(f"Wrote icons to {ICONS}")
    print(f"Wrote splash screens to {SPLASH}")
    print(f"Wrote {PUBLIC / 'favicon.ico'} and {PUBLIC / 'icon.svg'}")


if __name__ == "__main__":
    main()
