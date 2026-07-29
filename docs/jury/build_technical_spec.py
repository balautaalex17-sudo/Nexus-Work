"""Build the Nexas Work InfoEducatie 2026 jury technical specification.

Design contract
---------------
Base preset: ``standard_business_brief``.

Named override: ``nexas_a4_jury_dossier``.
The override changes the page to A4, uses the product's Georgia/Calibri
typographic pairing, applies the Nexas Work moss/clay/cream palette, widens the
content area to 6.867 inches (9,888 DXA), and introduces reusable screenshot,
diagram, metric, evidence, and callout components.

Run this file with the Codex bundled Python runtime. It writes the editable
DOCX to ``docs/jury/`` and keeps generated image assets under
``tmp/jury-spec/``.
"""

from __future__ import annotations

from pathlib import Path
from random import Random
from re import IGNORECASE, finditer
from textwrap import wrap
from typing import Iterable, Sequence

from PIL import Image, ImageDraw, ImageFilter, ImageFont
from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor
from reportlab.graphics.barcode.qr import QrCodeWidget


ROOT = Path(__file__).resolve().parents[2]
ASSET_DIR = ROOT / "tmp" / "jury-spec" / "assets"
SCREENSHOT_DIR = ROOT / "docs" / "jury" / "screenshots"
OUTPUT_DOCX = (
    ROOT
    / "docs"
    / "jury"
    / "Nexas_Work_InfoEducatie_2026_Specificatie_Tehnica_RO_FINAL.docx"
)

LOGO_PATH = ROOT / "public" / "logo-emblem-transparent.png"
MASCOT_PATH = ROOT / "public" / "mascot" / "feature-think.webp"

FONT_GEORGIA = Path("C:/Windows/Fonts/georgia.ttf")
FONT_GEORGIA_BOLD = Path("C:/Windows/Fonts/georgiab.ttf")
FONT_CALIBRI = Path("C:/Windows/Fonts/calibri.ttf")
FONT_CALIBRI_BOLD = Path("C:/Windows/Fonts/calibrib.ttf")
FONT_CALIBRI_ITALIC = Path("C:/Windows/Fonts/calibrii.ttf")

PAGE_W_IN = 8.2677
PAGE_H_IN = 11.6929
PAGE_MARGIN_X_IN = 0.70
PAGE_MARGIN_Y_IN = 0.75
CONTENT_WIDTH_IN = 6.8677
CONTENT_WIDTH_DXA = 9888
TABLE_INDENT_DXA = 120

CREAM = "FDFCF8"
SURFACE = "FEFEFA"
INK = "2C2C24"
INK_MID = "45403A"
MUTED = "676256"
MOSS = "5D7052"
MOSS_DARK = "486040"
MOSS_PALE = "E9EDE7"
CLAY = "8F5E35"
CLAY_PALE = "F2E8DE"
SAND = "E6DCCD"
STONE = "F0EBE5"
BORDER = "DED8CF"
BLUE = "183F73"
BLUE_PALE = "E7EDF5"
RED = "A85448"
WHITE = "FFFFFF"

URL = "https://nexaswork.com"
TEST_EMAIL = "test@nexuswork.app"
TEST_PASSWORD = "NexusDemo2026!"
EDITION_DATE = "28 IULIE 2026"

SOURCE_TS_COUNT = sum(
    1 for path in (ROOT / "src").rglob("*") if path.suffix in {".ts", ".tsx"}
)
REACT_COMPONENT_COUNT = sum(
    1 for path in (ROOT / "src" / "components").rglob("*.tsx")
)
PAGE_ROUTE_COUNT = sum(1 for _ in (ROOT / "src" / "app").rglob("page.tsx"))
TEST_FILE_COUNT = sum(
    1
    for directory in (ROOT / "src", ROOT / "tests")
    if directory.exists()
    for path in directory.rglob("*")
    if path.suffix in {".ts", ".tsx"}
    and (".test." in path.name or ".spec." in path.name)
)
MIGRATION_FILES = tuple(sorted((ROOT / "supabase" / "migrations").glob("*.sql")))
MIGRATION_COUNT = len(MIGRATION_FILES)
PUBLIC_TABLE_COUNT = len(
    {
        match.group(1).lower()
        for migration in MIGRATION_FILES
        for match in finditer(
            r"create\s+table\s+(?:if\s+not\s+exists\s+)?public\.([a-zA-Z0-9_]+)",
            migration.read_text(encoding="utf-8"),
            flags=IGNORECASE,
        )
    }
)


def rgb(value: str) -> RGBColor:
    value = value.lstrip("#")
    return RGBColor(int(value[0:2], 16), int(value[2:4], 16), int(value[4:6], 16))


def pil_font(path: Path, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(path), size=size)


def rounded_panel(
    image: Image.Image,
    box: tuple[int, int, int, int],
    *,
    fill: str,
    radius: int = 42,
    shadow: bool = True,
) -> None:
    if shadow:
        shadow_layer = Image.new("RGBA", image.size, (0, 0, 0, 0))
        shadow_draw = ImageDraw.Draw(shadow_layer)
        x0, y0, x1, y1 = box
        shadow_draw.rounded_rectangle(
            (x0 + 8, y0 + 18, x1 + 8, y1 + 18),
            radius=radius,
            fill=(44, 44, 36, 28),
        )
        shadow_layer = shadow_layer.filter(ImageFilter.GaussianBlur(24))
        image.alpha_composite(shadow_layer)
    ImageDraw.Draw(image).rounded_rectangle(box, radius=radius, fill=f"#{fill}")


def fit_text(
    draw: ImageDraw.ImageDraw,
    text: str,
    font_path: Path,
    max_width: int,
    starting_size: int,
    minimum_size: int,
) -> ImageFont.FreeTypeFont:
    size = starting_size
    while size > minimum_size:
        font = pil_font(font_path, size)
        if draw.textbbox((0, 0), text, font=font)[2] <= max_width:
            return font
        size -= 2
    return pil_font(font_path, minimum_size)


def draw_centered_wrapped(
    draw: ImageDraw.ImageDraw,
    box: tuple[int, int, int, int],
    text: str,
    font: ImageFont.FreeTypeFont,
    *,
    fill: str,
    spacing: int = 10,
    max_chars: int = 30,
) -> None:
    lines = []
    for paragraph in text.split("\n"):
        lines.extend(wrap(paragraph, width=max_chars) or [""])
    joined = "\n".join(lines)
    bounds = draw.multiline_textbbox((0, 0), joined, font=font, spacing=spacing, align="center")
    width = bounds[2] - bounds[0]
    height = bounds[3] - bounds[1]
    x0, y0, x1, y1 = box
    draw.multiline_text(
        (x0 + (x1 - x0 - width) / 2, y0 + (y1 - y0 - height) / 2),
        joined,
        font=font,
        fill=f"#{fill}",
        spacing=spacing,
        align="center",
    )


def create_cover() -> Path:
    path = ASSET_DIR / "cover.png"
    canvas = Image.new("RGBA", (2480, 3508), f"#{CREAM}")
    draw = ImageDraw.Draw(canvas)
    random = Random(2026)

    # Quiet paper grain and soft organic fields, matching the product surface.
    grain = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    grain_draw = ImageDraw.Draw(grain)
    for _ in range(9000):
        x = random.randrange(canvas.width)
        y = random.randrange(canvas.height)
        alpha = random.randrange(2, 11)
        grain_draw.point((x, y), fill=(44, 44, 36, alpha))
    canvas.alpha_composite(grain)

    draw.ellipse((-430, -300, 1280, 1220), fill=(93, 112, 82, 18))
    draw.ellipse((1550, 90, 2920, 1660), fill=(143, 94, 53, 17))
    draw.rounded_rectangle((1770, 0, 2480, 3508), radius=110, fill=f"#{MOSS}")
    draw.rounded_rectangle((1810, 0, 1870, 3508), radius=28, fill=f"#{CLAY}")

    rounded_panel(canvas, (105, 105, 980, 510), fill=CREAM, radius=70, shadow=True)
    logo = Image.open(LOGO_PATH).convert("RGBA")
    logo.thumbnail((310, 310), Image.Resampling.LANCZOS)
    canvas.alpha_composite(logo, (160, 150))

    small = pil_font(FONT_CALIBRI_BOLD, 60)
    kicker = pil_font(FONT_CALIBRI_BOLD, 50)
    title = pil_font(FONT_GEORGIA_BOLD, 154)
    subtitle = pil_font(FONT_GEORGIA, 56)
    body = pil_font(FONT_CALIBRI, 43)
    meta = pil_font(FONT_CALIBRI_BOLD, 42)

    draw.text((510, 235), "NEXAS WORK", font=small, fill=f"#{MOSS}", spacing=4)
    draw.text((160, 730), "INFOEDUCAȚIE 2026", font=kicker, fill=f"#{CLAY}")
    draw.multiline_text(
        (150, 900),
        "SPECIFICAȚIE\nTEHNICĂ",
        font=title,
        fill=f"#{INK}",
        spacing=10,
    )
    draw.multiline_text(
        (160, 1490),
        "Dosar de inginerie pentru o platformă\nlingvistică bazată pe dovezi",
        font=subtitle,
        fill=f"#{INK_MID}",
        spacing=18,
    )
    draw.rounded_rectangle((160, 1845, 940, 1861), radius=8, fill=f"#{CLAY}")
    draw.multiline_text(
        (160, 1930),
        "Experiență de produs | Arhitectură | Fluxuri AI\n"
        "Securitate | Date | Calitate | Dovezi pentru juriu",
        font=body,
        fill=f"#{MUTED}",
        spacing=20,
    )

    mascot = Image.open(MASCOT_PATH).convert("RGBA")
    mascot.thumbnail((760, 1050), Image.Resampling.LANCZOS)
    mascot_x = 1640
    mascot_y = 2120
    canvas.alpha_composite(mascot, (mascot_x, mascot_y))

    draw.text((160, 3170), "REALIZAT DE ALEX | DEZVOLTATOR UNIC", font=meta, fill=f"#{INK}")
    draw.text((160, 3245), f"EDIȚIA PENTRU JURIU 01 | {EDITION_DATE}", font=body, fill=f"#{MUTED}")
    draw.text((1915, 3330), "A1-C2", font=pil_font(FONT_GEORGIA_BOLD, 78), fill=f"#{WHITE}")

    canvas.convert("RGB").save(path, quality=95)
    return path


def create_access_qr() -> Path:
    path = ASSET_DIR / "qr-nexaswork.png"
    image = Image.new("RGBA", (1000, 1000), f"#{SURFACE}")
    draw = ImageDraw.Draw(image)
    rounded_panel(image, (24, 24, 976, 976), fill=SURFACE, radius=70, shadow=False)

    qr = QrCodeWidget(URL)
    qr.qr.make()
    modules = qr.qr.modules
    quiet_zone = 4
    module_size = 24
    total_modules = len(modules) + quiet_zone * 2
    origin = (1000 - total_modules * module_size) // 2
    for row_index, row in enumerate(modules):
        for column_index, filled in enumerate(row):
            if not filled:
                continue
            x0 = origin + (column_index + quiet_zone) * module_size
            y0 = origin + (row_index + quiet_zone) * module_size
            draw.rectangle(
                (x0, y0, x0 + module_size - 1, y0 + module_size - 1),
                fill=f"#{MOSS_DARK}",
            )

    label = pil_font(FONT_CALIBRI_BOLD, 36)
    label_text = "DESCHIDE NEXASWORK.COM"
    label_width = draw.textbbox((0, 0), label_text, font=label)[2]
    draw.text(
        ((1000 - label_width) / 2, 918),
        label_text,
        font=label,
        fill=f"#{MUTED}",
    )
    image.convert("RGB").save(path, quality=95)
    return path


def draw_arrow(
    draw: ImageDraw.ImageDraw,
    start: tuple[int, int],
    end: tuple[int, int],
    *,
    color: str = MOSS,
    width: int = 10,
) -> None:
    draw.line((start, end), fill=f"#{color}", width=width)
    x1, y1 = start
    x2, y2 = end
    if abs(x2 - x1) >= abs(y2 - y1):
        direction = 1 if x2 > x1 else -1
        points = [(x2, y2), (x2 - 24 * direction, y2 - 16), (x2 - 24 * direction, y2 + 16)]
    else:
        direction = 1 if y2 > y1 else -1
        points = [(x2, y2), (x2 - 16, y2 - 24 * direction), (x2 + 16, y2 - 24 * direction)]
    draw.polygon(points, fill=f"#{color}")


def diagram_box(
    image: Image.Image,
    box: tuple[int, int, int, int],
    title: str,
    subtitle: str,
    *,
    fill: str = SURFACE,
    outline: str = BORDER,
    title_color: str = INK,
    accent: str = MOSS,
) -> None:
    rounded_panel(image, box, fill=fill, radius=34, shadow=True)
    draw = ImageDraw.Draw(image)
    x0, y0, x1, y1 = box
    draw.rounded_rectangle(box, radius=34, outline=f"#{outline}", width=3)
    draw.rounded_rectangle((x0, y0, x0 + 18, y1), radius=8, fill=f"#{accent}")
    title_font = fit_text(draw, title, FONT_CALIBRI_BOLD, x1 - x0 - 80, 38, 26)
    subtitle_font = pil_font(FONT_CALIBRI, 26)
    draw.text((x0 + 48, y0 + 32), title, font=title_font, fill=f"#{title_color}")
    lines = "\n".join(wrap(subtitle, width=max(18, int((x1 - x0) / 20))))
    draw.multiline_text((x0 + 48, y0 + 88), lines, font=subtitle_font, fill=f"#{MUTED}", spacing=7)


def create_learning_loop() -> Path:
    path = ASSET_DIR / "learning-loop.png"
    image = Image.new("RGBA", (1800, 650), f"#{CREAM}")
    draw = ImageDraw.Draw(image)
    boxes = [
        (80, 160, 430, 470, "1. DIAGNOSTIC", "Nivel inițial, istoric și zone slabe", MOSS),
        (500, 160, 850, 470, "2. EXERSARE", "Sarcini autentice și conținut propriu", CLAY),
        (920, 160, 1270, 470, "3. EXPLICAȚIE", "Punctaj, feedback și exemple", BLUE),
        (1340, 160, 1690, 470, "4. ADAPTARE", "Greșeli, plan de studiu și recapitulare", MOSS_DARK),
    ]
    for x0, y0, x1, y1, title, subtitle, accent in boxes:
        diagram_box(image, (x0, y0, x1, y1), title, subtitle, accent=accent)
    for left, right in zip(boxes, boxes[1:]):
        draw_arrow(draw, (left[2] + 15, 315), (right[0] - 15, 315), color=MOSS, width=9)
    draw_arrow(draw, (1515, 505), (255, 505), color=CLAY, width=7)
    caption = pil_font(FONT_CALIBRI_BOLD, 27)
    draw.text((600, 535), "Fiecare încercare îmbunătățește următoarea decizie", font=caption, fill=f"#{CLAY}")
    image.convert("RGB").save(path, quality=95)
    return path


def create_architecture_diagram() -> Path:
    path = ASSET_DIR / "architecture.png"
    image = Image.new("RGBA", (1800, 1120), f"#{CREAM}")
    draw = ImageDraw.Draw(image)
    diagram_box(
        image,
        (600, 55, 1200, 230),
        "BROWSERUL CURSANTULUI",
        "Client Next.js, interfață responsive și service worker PWA",
        accent=BLUE,
    )
    diagram_box(
        image,
        (525, 340, 1275, 555),
        "STRATUL APLICAȚIEI VERCEL",
        "Next.js 15 App Router, Server Components, Server Actions, middleware și rute programate",
        fill=MOSS_PALE,
        outline=MOSS,
        accent=MOSS,
    )
    diagram_box(
        image,
        (60, 735, 535, 1005),
        "SUPABASE",
        "Autentificare, Postgres, Row Level Security și Storage",
        accent=MOSS,
    )
    diagram_box(
        image,
        (660, 735, 1140, 1005),
        "OPENROUTER",
        "Generare, evaluare, clasificare, sinteză și transcriere vocală",
        accent=CLAY,
    )
    diagram_box(
        image,
        (1265, 735, 1740, 1005),
        "SERVICII DE LIVRARE",
        "Fallback Azure Speech, Web Push și distribuție de conținut",
        accent=BLUE,
    )
    draw_arrow(draw, (900, 240), (900, 325), color=BLUE)
    draw_arrow(draw, (670, 570), (300, 715), color=MOSS)
    draw_arrow(draw, (900, 570), (900, 715), color=CLAY)
    draw_arrow(draw, (1130, 570), (1500, 715), color=BLUE)
    image.convert("RGB").save(path, quality=95)
    return path


def create_generation_diagram() -> Path:
    path = ASSET_DIR / "generation-pipeline.png"
    image = Image.new("RGBA", (1800, 1050), f"#{CREAM}")
    draw = ImageDraw.Draw(image)
    items = [
        (60, 110, 355, 330, "PROMPT", "Contract pentru examen, probă, limbă și CEFR", MOSS),
        (430, 110, 725, 330, "OPENROUTER", "Rutare centrală și concurență limitată", CLAY),
        (800, 110, 1095, 330, "NORMALIZARE", "Repară variații JSON previzibile", BLUE),
        (1170, 110, 1465, 330, "ZOD", "Validare în timpul rulării", MOSS_DARK),
        (1510, 110, 1760, 330, "INVARIANTE", "Verificări semantice specifice probei", RED),
    ]
    for x0, y0, x1, y1, title, subtitle, accent in items:
        diagram_box(image, (x0, y0, x1, y1), title, subtitle, accent=accent)
    for left, right in zip(items, items[1:]):
        draw_arrow(draw, (left[2] + 8, 220), (right[0] - 8, 220), color=MOSS, width=8)
    diagram_box(
        image,
        (270, 610, 780, 900),
        "REZULTAT VALID",
        "Este afișat, salvat și pregătit pentru punctare",
        fill=MOSS_PALE,
        outline=MOSS,
        accent=MOSS,
    )
    diagram_box(
        image,
        (1020, 610, 1530, 900),
        "REPARAȚIE LIMITATĂ",
        "O reîncercare strictă; unele probe au fallback verificat",
        fill=CLAY_PALE,
        outline=CLAY,
        accent=CLAY,
    )
    draw_arrow(draw, (1635, 350), (1275, 590), color=CLAY)
    draw_arrow(draw, (1530, 755), (1760, 410), color=CLAY)
    draw_arrow(draw, (1510, 380), (525, 590), color=MOSS)
    image.convert("RGB").save(path, quality=95)
    return path


def create_scoring_diagram() -> Path:
    path = ASSET_DIR / "scoring-pipeline.png"
    image = Image.new("RGBA", (1800, 1050), f"#{CREAM}")
    draw = ImageDraw.Draw(image)
    diagram_box(image, (610, 45, 1190, 220), "ÎNCERCARE TRIMISĂ", "Exercițiu și răspunsuri cu chei stabile", accent=BLUE)
    diagram_box(
        image,
        (90, 365, 555, 640),
        "PUNCTARE DETERMINISTĂ",
        "Comparare exactă pentru itemii obiectivi",
        accent=MOSS,
    )
    diagram_box(
        image,
        (670, 365, 1130, 640),
        "VERIFICARE VARIANTE",
        "AI evaluează variante plauzibile doar când potrivirea exactă este prea strictă",
        accent=CLAY,
    )
    diagram_box(
        image,
        (1245, 365, 1710, 640),
        "EVALUARE PE RUBRICĂ",
        "Scrierea și vorbirea urmează criteriile examenului",
        accent=BLUE,
    )
    diagram_box(
        image,
        (495, 790, 1305, 1000),
        "REZULTAT AUDITABIL",
        "Punctaj per item, variante acceptate, feedback, greșeli și istoric",
        fill=MOSS_PALE,
        outline=MOSS,
        accent=MOSS,
    )
    for target in ((322, 345), (900, 345), (1475, 345)):
        draw_arrow(draw, (900, 235), target, color=BLUE)
    for source in ((322, 660), (900, 660), (1475, 660)):
        draw_arrow(draw, source, (900, 775), color=MOSS)
    image.convert("RGB").save(path, quality=95)
    return path


def create_speech_diagram() -> Path:
    path = ASSET_DIR / "speech-pipeline.png"
    image = Image.new("RGBA", (1800, 1080), f"#{CREAM}")
    draw = ImageDraw.Draw(image)
    diagram_box(image, (65, 60, 475, 270), "TEXT DE ASCULTARE", "Transcriere împărțită în blocuri memorate separat", accent=MOSS)
    diagram_box(image, (695, 60, 1105, 270), "PROFIL VOCAL", "Localizare, tip, voce, viteză și pronunție", accent=CLAY)
    diagram_box(image, (1325, 60, 1735, 270), "RUTARE TTS", "Voci OpenRouter; Azure este fallback-ul final", accent=BLUE)
    diagram_box(image, (695, 420, 1105, 630), "SUPABASE STORAGE", "Hash-ul versionat previne coliziunile audio", accent=MOSS)
    diagram_box(image, (65, 790, 475, 1000), "ÎNREGISTRARE BROWSER", "Audio WebM sau M4A nativ de la cursant", accent=BLUE)
    diagram_box(image, (695, 790, 1105, 1000), "RUTARE STT", "Transcriere OpenRouter; fallback Azure", accent=CLAY)
    diagram_box(image, (1325, 790, 1735, 1000), "EVALUARE", "Transcrierea și semnalele audio generează feedback", accent=MOSS_DARK)
    draw_arrow(draw, (485, 165), (685, 165), color=MOSS)
    draw_arrow(draw, (1115, 165), (1315, 165), color=CLAY)
    draw_arrow(draw, (1530, 285), (930, 405), color=BLUE)
    draw_arrow(draw, (930, 645), (930, 770), color=MOSS)
    draw_arrow(draw, (485, 895), (685, 895), color=BLUE)
    draw_arrow(draw, (1115, 895), (1315, 895), color=CLAY)
    image.convert("RGB").save(path, quality=95)
    return path


def create_data_diagram() -> Path:
    path = ASSET_DIR / "data-model.png"
    image = Image.new("RGBA", (1800, 1100), f"#{CREAM}")
    draw = ImageDraw.Draw(image)
    diagram_box(
        image,
        (610, 65, 1190, 255),
        "UTILIZATOR AUTENTIFICAT",
        "Identitatea Supabase Auth este ancora proprietății",
        fill=BLUE_PALE,
        outline=BLUE,
        accent=BLUE,
    )
    nodes = [
        (50, 390, 380, 620, "PROFIL", "Limbă, examen, nivel și setări", MOSS),
        (405, 390, 735, 620, "ISTORIC", "Încercări, feedback și greșeli", CLAY),
        (760, 390, 1090, 620, "STUDIU", "Planuri, plasare și recapitulare", BLUE),
        (1115, 390, 1445, 620, "GRAF LINGVISTIC", "Vocabular și repetiție spațiată", MOSS_DARK),
        (1470, 390, 1750, 620, "CLASĂ", "Clase, teme și note", CLAY),
    ]
    for x0, y0, x1, y1, title, subtitle, accent in nodes:
        diagram_box(image, (x0, y0, x1, y1), title, subtitle, accent=accent)
        draw_arrow(draw, (900, 275), ((x0 + x1) // 2, 370), color=accent, width=7)
    diagram_box(
        image,
        (300, 800, 1500, 1015),
        "CACHE-URI COMUNE, ADRESATE DUPĂ CONȚINUT",
        "Exercițiile, articolele, audio și lemele sunt reutilizabile și separate de datele private",
        fill=STONE,
        outline=BORDER,
        accent=MOSS,
    )
    image.convert("RGB").save(path, quality=95)
    return path


def create_verification_diagram() -> Path:
    path = ASSET_DIR / "verification-chain.png"
    image = Image.new("RGBA", (1800, 480), f"#{CREAM}")
    draw = ImageDraw.Draw(image)
    boxes = [
        (70, 85, 395, 390, "1. BUILD", "Compilare de producție și fonturi", MOSS),
        (505, 85, 830, 390, "2. TESTE", "Vitest, contracte și verificări deterministe", CLAY),
        (940, 85, 1265, 390, "3. PREVIEW", "Deploy-ul ramurii ajunge READY", BLUE),
        (1375, 85, 1700, 390, "4. BROWSER", "Stări reale, viewport și consolă", MOSS_DARK),
    ]
    for x0, y0, x1, y1, title, subtitle, accent in boxes:
        diagram_box(image, (x0, y0, x1, y1), title, subtitle, accent=accent)
    for left, right in zip(boxes, boxes[1:]):
        draw_arrow(draw, (left[2] + 10, 238), (right[0] - 10, 238), color=MOSS, width=8)
    image.convert("RGB").save(path, quality=95)
    return path


def create_back_cover(qr_code: Path) -> Path:
    path = ASSET_DIR / "back-cover.png"
    canvas = Image.new("RGBA", (2480, 3508), f"#{MOSS}")
    draw = ImageDraw.Draw(canvas)
    draw.ellipse((-650, 2280, 1380, 4300), fill=(255, 255, 255, 16))
    draw.ellipse((1580, -500, 3100, 1100), fill=(143, 94, 53, 56))

    logo = Image.open(LOGO_PATH).convert("RGBA")
    logo.thumbnail((270, 270), Image.Resampling.LANCZOS)
    # Make the mark readable on moss by placing it on a cream tile.
    rounded_panel(canvas, (150, 130, 500, 480), fill=CREAM, radius=70, shadow=True)
    canvas.alpha_composite(logo, (190, 170))

    heading = pil_font(FONT_GEORGIA_BOLD, 148)
    subtitle = pil_font(FONT_GEORGIA, 60)
    body = pil_font(FONT_CALIBRI, 43)
    bold = pil_font(FONT_CALIBRI_BOLD, 43)
    small = pil_font(FONT_CALIBRI_BOLD, 32)
    closing = pil_font(FONT_GEORGIA_BOLD, 58)

    draw.multiline_text(
        (150, 710),
        "VEZI PRODUSUL.\nAPOI ÎNTREABĂ DE CE.",
        font=heading,
        fill=f"#{WHITE}",
        spacing=14,
    )
    draw.multiline_text(
        (160, 1240),
        "Fiecare decizie vizibilă din Nexas Work are în spate\n"
        "o decizie tehnică pe care dezvoltatorul o poate explica.",
        font=subtitle,
        fill=f"#{STONE}",
        spacing=16,
    )

    qr_image = Image.open(qr_code).convert("RGBA")
    qr_image.thumbnail((780, 780), Image.Resampling.LANCZOS)
    canvas.alpha_composite(qr_image, (150, 1840))
    draw.text((1020, 1910), "APLICAȚIE LIVE", font=small, fill=f"#{SAND}")
    draw.text((1020, 1980), URL, font=bold, fill=f"#{WHITE}")
    draw.text((1020, 2100), "CONT DEMO", font=small, fill=f"#{SAND}")
    draw.text((1020, 2170), TEST_EMAIL, font=body, fill=f"#{WHITE}")
    draw.text((1020, 2240), TEST_PASSWORD, font=body, fill=f"#{WHITE}")
    draw.multiline_text(
        (1020, 2380),
        "Scanează pentru aplicația live.\nAdresa scrisă rămâne disponibilă.",
        font=body,
        fill=f"#{STONE}",
        spacing=12,
    )

    draw.multiline_text(
        (150, 2760),
        "CONSTRUIT PENTRU A EXPLICA.\nVALIDAT PENTRU A ÎNVĂȚA.",
        font=closing,
        fill=f"#{MOSS_DARK}",
        spacing=12,
    )
    draw.rounded_rectangle((150, 3150, 2330, 3172), radius=11, fill=f"#{CLAY}")
    draw.text((150, 3230), "NEXAS WORK | INFOEDUCAȚIE 2026", font=small, fill=f"#{MOSS_DARK}")
    canvas.convert("RGB").save(path, quality=95)
    return path


def prepare_assets() -> dict[str, Path]:
    ASSET_DIR.mkdir(parents=True, exist_ok=True)
    qr_code = create_access_qr()
    screenshot_files = (
        "01-public-hero.png",
        "02-dashboard-populated.png",
        "03-practice-selector.png",
        "04-exercise-part1.png",
        "05-writing-feedback.png",
        "06-mistakes-populated.png",
        "07-article-word-panel.png",
        "08-classroom-progress.png",
    )
    screenshots = {
        f"screenshot_{number}": SCREENSHOT_DIR / filename
        for number, filename in enumerate(screenshot_files, start=1)
    }
    missing_screenshots = [
        path for path in screenshots.values() if not path.is_file()
    ]
    if missing_screenshots:
        missing = ", ".join(str(path.relative_to(ROOT)) for path in missing_screenshots)
        raise FileNotFoundError(f"Missing verified jury screenshots: {missing}")
    return {
        "cover": create_cover(),
        "qr_code": qr_code,
        "learning_loop": create_learning_loop(),
        "architecture": create_architecture_diagram(),
        "generation": create_generation_diagram(),
        "scoring": create_scoring_diagram(),
        "speech": create_speech_diagram(),
        "data": create_data_diagram(),
        "verification": create_verification_diagram(),
        "back_cover": create_back_cover(qr_code),
        **screenshots,
    }


def set_run_font(
    run,
    *,
    name: str = "Calibri",
    size: float | None = None,
    color: str | None = None,
    bold: bool | None = None,
    italic: bool | None = None,
    all_caps: bool | None = None,
) -> None:
    run.font.name = name
    run._element.get_or_add_rPr().rFonts.set(qn("w:ascii"), name)
    run._element.get_or_add_rPr().rFonts.set(qn("w:hAnsi"), name)
    run._element.get_or_add_rPr().rFonts.set(qn("w:eastAsia"), name)
    if size is not None:
        run.font.size = Pt(size)
    if color is not None:
        run.font.color.rgb = rgb(color)
    if bold is not None:
        run.bold = bold
    if italic is not None:
        run.italic = italic
    if all_caps is not None:
        run.font.all_caps = all_caps


def set_cell_shading(cell, fill: str) -> None:
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = tc_pr.find(qn("w:shd"))
    if shd is None:
        shd = OxmlElement("w:shd")
        tc_pr.append(shd)
    shd.set(qn("w:fill"), fill)
    shd.set(qn("w:val"), "clear")


def set_cell_margins(
    cell,
    *,
    top: int = 120,
    start: int = 150,
    bottom: int = 120,
    end: int = 150,
) -> None:
    tc_pr = cell._tc.get_or_add_tcPr()
    tc_mar = tc_pr.first_child_found_in("w:tcMar")
    if tc_mar is None:
        tc_mar = OxmlElement("w:tcMar")
        tc_pr.append(tc_mar)
    for tag, value in (("top", top), ("start", start), ("bottom", bottom), ("end", end)):
        node = tc_mar.find(qn(f"w:{tag}"))
        if node is None:
            node = OxmlElement(f"w:{tag}")
            tc_mar.append(node)
        node.set(qn("w:w"), str(value))
        node.set(qn("w:type"), "dxa")


def set_cell_borders(cell, **edges: dict[str, str | int]) -> None:
    tc_pr = cell._tc.get_or_add_tcPr()
    tc_borders = tc_pr.first_child_found_in("w:tcBorders")
    if tc_borders is None:
        tc_borders = OxmlElement("w:tcBorders")
        tc_pr.append(tc_borders)
    for edge_name, settings in edges.items():
        edge = tc_borders.find(qn(f"w:{edge_name}"))
        if edge is None:
            edge = OxmlElement(f"w:{edge_name}")
            tc_borders.append(edge)
        edge.set(qn("w:val"), str(settings.get("val", "single")))
        edge.set(qn("w:sz"), str(settings.get("sz", 8)))
        edge.set(qn("w:space"), str(settings.get("space", 0)))
        edge.set(qn("w:color"), str(settings.get("color", BORDER)))


def set_paragraph_bottom_border(paragraph, *, color: str = BORDER, size: int = 8) -> None:
    p_pr = paragraph._p.get_or_add_pPr()
    p_bdr = p_pr.find(qn("w:pBdr"))
    if p_bdr is None:
        p_bdr = OxmlElement("w:pBdr")
        p_pr.append(p_bdr)
    bottom = p_bdr.find(qn("w:bottom"))
    if bottom is None:
        bottom = OxmlElement("w:bottom")
        p_bdr.append(bottom)
    bottom.set(qn("w:val"), "single")
    bottom.set(qn("w:sz"), str(size))
    bottom.set(qn("w:space"), "4")
    bottom.set(qn("w:color"), color)


def mark_header_row(row) -> None:
    tr_pr = row._tr.get_or_add_trPr()
    marker = OxmlElement("w:tblHeader")
    marker.set(qn("w:val"), "true")
    tr_pr.append(marker)


def set_table_geometry(
    table,
    widths_dxa: Sequence[int],
    *,
    indent_dxa: int = TABLE_INDENT_DXA,
) -> None:
    total = sum(widths_dxa)
    table.autofit = False
    table.alignment = WD_TABLE_ALIGNMENT.LEFT
    tbl_pr = table._tbl.tblPr

    tbl_w = tbl_pr.find(qn("w:tblW"))
    if tbl_w is None:
        tbl_w = OxmlElement("w:tblW")
        tbl_pr.append(tbl_w)
    tbl_w.set(qn("w:w"), str(total))
    tbl_w.set(qn("w:type"), "dxa")

    tbl_ind = tbl_pr.find(qn("w:tblInd"))
    if tbl_ind is None:
        tbl_ind = OxmlElement("w:tblInd")
        tbl_pr.append(tbl_ind)
    tbl_ind.set(qn("w:w"), str(indent_dxa))
    tbl_ind.set(qn("w:type"), "dxa")

    layout = tbl_pr.find(qn("w:tblLayout"))
    if layout is None:
        layout = OxmlElement("w:tblLayout")
        tbl_pr.append(layout)
    layout.set(qn("w:type"), "fixed")

    grid = table._tbl.tblGrid
    for child in list(grid):
        grid.remove(child)
    for width in widths_dxa:
        col = OxmlElement("w:gridCol")
        col.set(qn("w:w"), str(width))
        grid.append(col)

    for row in table.rows:
        for index, cell in enumerate(row.cells):
            width = widths_dxa[index]
            tc_pr = cell._tc.get_or_add_tcPr()
            tc_w = tc_pr.find(qn("w:tcW"))
            if tc_w is None:
                tc_w = OxmlElement("w:tcW")
                tc_pr.append(tc_w)
            tc_w.set(qn("w:w"), str(width))
            tc_w.set(qn("w:type"), "dxa")
            cell.width = Inches(width / 1440)
            cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
            set_cell_margins(cell)


def add_numbering_definition(document: Document, *, kind: str) -> int:
    numbering = document.part.numbering_part.element
    abstract_ids = [
        int(node.get(qn("w:abstractNumId")))
        for node in numbering.findall(qn("w:abstractNum"))
        if node.get(qn("w:abstractNumId")) is not None
    ]
    num_ids = [
        int(node.get(qn("w:numId")))
        for node in numbering.findall(qn("w:num"))
        if node.get(qn("w:numId")) is not None
    ]
    abstract_id = max(abstract_ids, default=0) + 1
    num_id = max(num_ids, default=0) + 1

    abstract = OxmlElement("w:abstractNum")
    abstract.set(qn("w:abstractNumId"), str(abstract_id))
    multi = OxmlElement("w:multiLevelType")
    multi.set(qn("w:val"), "singleLevel")
    abstract.append(multi)

    level = OxmlElement("w:lvl")
    level.set(qn("w:ilvl"), "0")
    start = OxmlElement("w:start")
    start.set(qn("w:val"), "1")
    level.append(start)
    num_fmt = OxmlElement("w:numFmt")
    num_fmt.set(qn("w:val"), "bullet" if kind == "bullet" else "decimal")
    level.append(num_fmt)
    lvl_text = OxmlElement("w:lvlText")
    lvl_text.set(qn("w:val"), "•" if kind == "bullet" else "%1.")
    level.append(lvl_text)
    suff = OxmlElement("w:suff")
    suff.set(qn("w:val"), "tab")
    level.append(suff)
    p_pr = OxmlElement("w:pPr")
    tabs = OxmlElement("w:tabs")
    tab = OxmlElement("w:tab")
    tab.set(qn("w:val"), "num")
    tab.set(qn("w:pos"), "540")
    tabs.append(tab)
    p_pr.append(tabs)
    indent = OxmlElement("w:ind")
    indent.set(qn("w:left"), "540")
    indent.set(qn("w:hanging"), "280")
    p_pr.append(indent)
    spacing = OxmlElement("w:spacing")
    spacing.set(qn("w:after"), "90")
    spacing.set(qn("w:line"), "276")
    spacing.set(qn("w:lineRule"), "auto")
    p_pr.append(spacing)
    level.append(p_pr)
    r_pr = OxmlElement("w:rPr")
    r_fonts = OxmlElement("w:rFonts")
    r_fonts.set(qn("w:ascii"), "Calibri")
    r_fonts.set(qn("w:hAnsi"), "Calibri")
    r_pr.append(r_fonts)
    color = OxmlElement("w:color")
    color.set(qn("w:val"), MOSS if kind == "bullet" else CLAY)
    r_pr.append(color)
    level.append(r_pr)
    abstract.append(level)
    numbering.append(abstract)

    num = OxmlElement("w:num")
    num.set(qn("w:numId"), str(num_id))
    abstract_ref = OxmlElement("w:abstractNumId")
    abstract_ref.set(qn("w:val"), str(abstract_id))
    num.append(abstract_ref)
    numbering.append(num)
    return num_id


def apply_numbering(paragraph, num_id: int) -> None:
    p_pr = paragraph._p.get_or_add_pPr()
    num_pr = p_pr.find(qn("w:numPr"))
    if num_pr is None:
        num_pr = OxmlElement("w:numPr")
        p_pr.append(num_pr)
    ilvl = OxmlElement("w:ilvl")
    ilvl.set(qn("w:val"), "0")
    num_pr.append(ilvl)
    num_id_el = OxmlElement("w:numId")
    num_id_el.set(qn("w:val"), str(num_id))
    num_pr.append(num_id_el)


def add_field(paragraph, instruction: str) -> None:
    run = paragraph.add_run()
    begin = OxmlElement("w:fldChar")
    begin.set(qn("w:fldCharType"), "begin")
    instr = OxmlElement("w:instrText")
    instr.set(qn("xml:space"), "preserve")
    instr.text = instruction
    separate = OxmlElement("w:fldChar")
    separate.set(qn("w:fldCharType"), "separate")
    value = OxmlElement("w:t")
    value.text = "1"
    end = OxmlElement("w:fldChar")
    end.set(qn("w:fldCharType"), "end")
    run._r.extend([begin, instr, separate, value, end])


def set_image_alt(inline_shape, alt_text: str) -> None:
    doc_pr = inline_shape._inline.docPr
    doc_pr.set("descr", alt_text)
    doc_pr.set("title", alt_text[:120])


def add_picture(
    document: Document,
    path: Path,
    *,
    width: float,
    alt_text: str,
    align=WD_ALIGN_PARAGRAPH.CENTER,
    before: float = 2,
    after: float = 5,
):
    paragraph = document.add_paragraph()
    paragraph.alignment = align
    paragraph.paragraph_format.space_before = Pt(before)
    paragraph.paragraph_format.space_after = Pt(after)
    run = paragraph.add_run()
    inline = run.add_picture(str(path), width=Inches(width))
    set_image_alt(inline, alt_text)
    return inline


def configure_background(document: Document) -> None:
    background = document._element.find(qn("w:background"))
    if background is None:
        background = OxmlElement("w:background")
        document._element.insert(0, background)
    background.set(qn("w:color"), CREAM)


def configure_styles(document: Document) -> None:
    styles = document.styles

    normal = styles["Normal"]
    normal.font.name = "Calibri"
    normal._element.rPr.rFonts.set(qn("w:ascii"), "Calibri")
    normal._element.rPr.rFonts.set(qn("w:hAnsi"), "Calibri")
    normal.font.size = Pt(10.5)
    normal.font.color.rgb = rgb(INK)
    normal.paragraph_format.space_before = Pt(0)
    normal.paragraph_format.space_after = Pt(5.5)
    normal.paragraph_format.line_spacing = 1.15

    for style_name, size, color, before, after in (
        ("Title", 34, INK, 0, 9),
        ("Subtitle", 14, MUTED, 0, 10),
        ("Heading 1", 23, INK, 11, 7),
        ("Heading 2", 15, MOSS_DARK, 9, 4),
        ("Heading 3", 11.5, CLAY, 6, 3),
    ):
        style = styles[style_name]
        style.font.name = "Georgia"
        style._element.rPr.rFonts.set(qn("w:ascii"), "Georgia")
        style._element.rPr.rFonts.set(qn("w:hAnsi"), "Georgia")
        style.font.size = Pt(size)
        style.font.color.rgb = rgb(color)
        style.font.bold = style_name != "Subtitle"
        style.paragraph_format.space_before = Pt(before)
        style.paragraph_format.space_after = Pt(after)
        style.paragraph_format.line_spacing = 1.0 if style_name == "Title" else 1.08
        style.paragraph_format.keep_with_next = True
        style.paragraph_format.widow_control = True

    caption = styles["Caption"]
    caption.font.name = "Calibri"
    caption._element.rPr.rFonts.set(qn("w:ascii"), "Calibri")
    caption._element.rPr.rFonts.set(qn("w:hAnsi"), "Calibri")
    caption.font.size = Pt(8.8)
    caption.font.italic = True
    caption.font.color.rgb = rgb(MUTED)
    caption.paragraph_format.space_before = Pt(2)
    caption.paragraph_format.space_after = Pt(7)
    caption.paragraph_format.keep_with_next = True


def configure_section(section, *, cover: bool = False) -> None:
    section.page_width = Inches(PAGE_W_IN)
    section.page_height = Inches(PAGE_H_IN)
    if cover:
        section.top_margin = Inches(0.25)
        section.bottom_margin = Inches(0.25)
        section.left_margin = Inches(0.25)
        section.right_margin = Inches(0.25)
        section.header_distance = Inches(0.1)
        section.footer_distance = Inches(0.1)
    else:
        section.top_margin = Inches(PAGE_MARGIN_Y_IN)
        section.bottom_margin = Inches(PAGE_MARGIN_Y_IN)
        section.left_margin = Inches(PAGE_MARGIN_X_IN)
        section.right_margin = Inches(PAGE_MARGIN_X_IN)
        section.header_distance = Inches(0.27)
        section.footer_distance = Inches(0.30)


def clear_story(story) -> None:
    for paragraph in story.paragraphs:
        for run in list(paragraph.runs):
            paragraph._p.remove(run._r)
    for table in list(story.tables):
        story._element.remove(table._tbl)


def add_running_header(section, logo_path: Path) -> None:
    section.header.is_linked_to_previous = False
    header = section.header
    clear_story(header)
    table = header.add_table(rows=1, cols=2, width=Inches(CONTENT_WIDTH_IN))
    set_table_geometry(table, [6500, 3388], indent_dxa=0)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    left, right = table.rows[0].cells
    for cell in (left, right):
        set_cell_margins(cell, top=20, bottom=50, start=0, end=0)
        set_cell_borders(cell, bottom={"val": "single", "sz": 7, "color": BORDER})

    p = left.paragraphs[0]
    p.paragraph_format.space_after = Pt(0)
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    run = p.add_run()
    inline = run.add_picture(str(logo_path), width=Inches(0.24))
    set_image_alt(inline, "Sigla Nexas Work")
    name = p.add_run("  NEXAS WORK")
    set_run_font(name, size=8.4, color=INK, bold=True, all_caps=True)
    label = p.add_run("  /  SPECIFICAȚIE TEHNICĂ")
    set_run_font(label, size=8.2, color=MUTED, bold=True, all_caps=True)

    p = right.paragraphs[0]
    p.paragraph_format.space_after = Pt(0)
    p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    run = p.add_run("INFOEDUCAȚIE 2026")
    set_run_font(run, size=8.2, color=MOSS, bold=True, all_caps=True)


def add_running_footer(section) -> None:
    section.footer.is_linked_to_previous = False
    footer = section.footer
    clear_story(footer)
    table = footer.add_table(rows=1, cols=2, width=Inches(CONTENT_WIDTH_IN))
    set_table_geometry(table, [7600, 2288], indent_dxa=0)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    left, right = table.rows[0].cells
    for cell in (left, right):
        set_cell_margins(cell, top=55, bottom=10, start=0, end=0)
        set_cell_borders(cell, top={"val": "single", "sz": 7, "color": BORDER})
    p = left.paragraphs[0]
    p.paragraph_format.space_after = Pt(0)
    run = p.add_run(f"EDIȚIA JURIULUI 01  |  {EDITION_DATE}")
    set_run_font(run, size=7.8, color=MUTED, bold=True)
    p = right.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    p.paragraph_format.space_after = Pt(0)
    run = p.add_run("PAGINA ")
    set_run_font(run, size=7.8, color=MUTED, bold=True)
    add_field(p, "PAGE")


def add_kicker(document: Document, text: str, *, color: str = CLAY) -> None:
    paragraph = document.add_paragraph()
    paragraph.paragraph_format.space_before = Pt(3)
    paragraph.paragraph_format.space_after = Pt(4)
    paragraph.paragraph_format.keep_with_next = True
    run = paragraph.add_run(text.upper())
    set_run_font(run, size=8.5, color=color, bold=True, all_caps=True)
    run.font.letter_spacing = Pt(1.2)


def add_page_title(
    document: Document,
    *,
    kicker: str,
    title: str,
    lead: str,
    accent: str = MOSS,
) -> None:
    add_kicker(document, kicker, color=accent)
    heading = document.add_paragraph(style="Heading 1")
    heading.paragraph_format.space_before = Pt(0)
    heading.paragraph_format.space_after = Pt(5)
    run = heading.add_run(title)
    set_run_font(run, name="Georgia", size=23, color=INK, bold=True)
    lead_p = document.add_paragraph()
    lead_p.paragraph_format.space_after = Pt(8)
    lead_p.paragraph_format.line_spacing = 1.14
    lead_p.paragraph_format.keep_with_next = True
    run = lead_p.add_run(lead)
    set_run_font(run, size=11.1, color=MUTED)
    set_paragraph_bottom_border(lead_p, color=SAND, size=9)


def add_heading(
    document: Document,
    text: str,
    *,
    level: int = 2,
    compact: bool = False,
) -> None:
    paragraph = document.add_paragraph(style=f"Heading {level}")
    run = paragraph.add_run(text)
    if compact:
        paragraph.paragraph_format.space_before = Pt(5)
        paragraph.paragraph_format.space_after = Pt(2.5)
        paragraph.paragraph_format.line_spacing = 1.04
        set_run_font(run, name="Georgia", size=11.5, color=CLAY, bold=True)


def add_body(
    document: Document,
    text: str,
    *,
    bold_prefix: str | None = None,
    color: str = INK,
    after: float = 5.5,
    keep_with_next: bool = False,
) -> None:
    paragraph = document.add_paragraph()
    paragraph.paragraph_format.space_after = Pt(after)
    paragraph.paragraph_format.line_spacing = 1.15
    paragraph.paragraph_format.widow_control = True
    paragraph.paragraph_format.keep_with_next = keep_with_next
    if bold_prefix and text.startswith(bold_prefix):
        strong = paragraph.add_run(bold_prefix)
        set_run_font(strong, size=10.5, color=color, bold=True)
        rest = paragraph.add_run(text[len(bold_prefix) :])
        set_run_font(rest, size=10.5, color=color)
    else:
        run = paragraph.add_run(text)
        set_run_font(run, size=10.5, color=color)


def add_bullets(
    document: Document,
    items: Iterable[str],
    *,
    num_id: int,
    size: float = 10.2,
    after: float = 4.5,
) -> None:
    for item in items:
        paragraph = document.add_paragraph()
        apply_numbering(paragraph, num_id)
        paragraph.paragraph_format.space_after = Pt(after)
        paragraph.paragraph_format.line_spacing = 1.15
        paragraph.paragraph_format.widow_control = True
        run = paragraph.add_run(item)
        set_run_font(run, size=size, color=INK)


def add_callout(
    document: Document,
    label: str,
    text: str,
    *,
    fill: str = MOSS_PALE,
    accent: str = MOSS,
) -> None:
    table = document.add_table(rows=1, cols=1)
    set_table_geometry(table, [CONTENT_WIDTH_DXA])
    cell = table.cell(0, 0)
    set_cell_shading(cell, fill)
    set_cell_margins(cell, top=150, bottom=150, start=190, end=190)
    set_cell_borders(
        cell,
        start={"val": "single", "sz": 24, "color": accent},
        top={"val": "single", "sz": 6, "color": BORDER},
        bottom={"val": "single", "sz": 6, "color": BORDER},
        end={"val": "single", "sz": 6, "color": BORDER},
    )
    p = cell.paragraphs[0]
    p.paragraph_format.space_after = Pt(2)
    label_run = p.add_run(label.upper())
    set_run_font(label_run, size=8.2, color=accent, bold=True, all_caps=True)
    body_p = cell.add_paragraph()
    body_p.paragraph_format.space_after = Pt(0)
    body_p.paragraph_format.line_spacing = 1.12
    body_run = body_p.add_run(text)
    set_run_font(body_run, size=10.2, color=INK)
    spacer = document.add_paragraph()
    spacer.paragraph_format.space_after = Pt(1)


def add_caption(document: Document, text: str) -> None:
    paragraph = document.add_paragraph(style="Caption")
    paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
    paragraph.add_run(text)


def add_metric_strip(
    document: Document,
    metrics: Sequence[tuple[str, str, str]],
) -> None:
    widths = [CONTENT_WIDTH_DXA // len(metrics)] * len(metrics)
    widths[-1] += CONTENT_WIDTH_DXA - sum(widths)
    table = document.add_table(rows=1, cols=len(metrics))
    set_table_geometry(table, widths)
    for index, (value, label, accent) in enumerate(metrics):
        cell = table.cell(0, index)
        set_cell_shading(cell, SURFACE)
        set_cell_borders(
            cell,
            top={"val": "single", "sz": 8, "color": BORDER},
            bottom={"val": "single", "sz": 8, "color": BORDER},
            start={"val": "single", "sz": 8, "color": BORDER},
            end={"val": "single", "sz": 8, "color": BORDER},
        )
        set_cell_margins(cell, top=145, bottom=140, start=110, end=110)
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_after = Pt(1)
        value_run = p.add_run(value)
        set_run_font(value_run, name="Georgia", size=19, color=accent, bold=True)
        label_p = cell.add_paragraph()
        label_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        label_p.paragraph_format.space_after = Pt(0)
        label_run = label_p.add_run(label)
        set_run_font(label_run, size=8.5, color=MUTED, bold=True)
    spacer = document.add_paragraph()
    spacer.paragraph_format.space_after = Pt(2)


def add_data_table(
    document: Document,
    headers: Sequence[str],
    rows: Sequence[Sequence[str]],
    widths_dxa: Sequence[int],
    *,
    font_size: float = 8.9,
) -> None:
    table = document.add_table(rows=1, cols=len(headers))
    set_table_geometry(table, widths_dxa)
    mark_header_row(table.rows[0])
    for index, header in enumerate(headers):
        cell = table.cell(0, index)
        set_cell_shading(cell, MOSS)
        set_cell_borders(
            cell,
            top={"val": "single", "sz": 8, "color": MOSS},
            bottom={"val": "single", "sz": 8, "color": MOSS},
            start={"val": "single", "sz": 8, "color": MOSS},
            end={"val": "single", "sz": 8, "color": MOSS},
        )
        p = cell.paragraphs[0]
        p.paragraph_format.space_after = Pt(0)
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        run = p.add_run(header.upper())
        set_run_font(run, size=8.2, color=WHITE, bold=True, all_caps=True)

    for row_index, row in enumerate(rows):
        cells = table.add_row().cells
        for index, value in enumerate(row):
            cell = cells[index]
            set_cell_shading(cell, SURFACE if row_index % 2 == 0 else CREAM)
            set_cell_borders(
                cell,
                top={"val": "single", "sz": 5, "color": BORDER},
                bottom={"val": "single", "sz": 5, "color": BORDER},
                start={"val": "single", "sz": 5, "color": BORDER},
                end={"val": "single", "sz": 5, "color": BORDER},
            )
            p = cell.paragraphs[0]
            p.paragraph_format.space_after = Pt(0)
            p.paragraph_format.line_spacing = 1.08
            run = p.add_run(str(value))
            set_run_font(run, size=font_size, color=INK)
    set_table_geometry(table, widths_dxa)
    spacer = document.add_paragraph()
    spacer.paragraph_format.space_after = Pt(2)


def finish_page(document: Document) -> None:
    document.add_page_break()


def add_screenshot_page(
    document: Document,
    *,
    number: int,
    title: str,
    lead: str,
    image_path: Path,
    caption: str,
    observations: Sequence[str],
    bullet_num_id: int,
    accent: str,
) -> None:
    add_page_title(
        document,
        kicker=f"Visual product tour / Screen {number:02d}",
        title=title,
        lead=lead,
        accent=accent,
    )
    add_picture(
        document,
        image_path,
        width=6.55,
        alt_text=f"Verified product screenshot {number}: {title}",
        before=3,
        after=2,
    )
    add_caption(document, caption)
    add_heading(document, "What the jury should notice", level=2, compact=True)
    add_bullets(document, observations, num_id=bullet_num_id, size=9.9, after=3.4)
    finish_page(document)


def build_document(assets: dict[str, Path]) -> Path:
    document = Document()
    configure_background(document)
    configure_styles(document)
    document.core_properties.title = "Nexas Work - InfoEducatie 2026 Technical Specification"
    document.core_properties.subject = "Jury engineering dossier"
    document.core_properties.author = "Alex"
    document.core_properties.keywords = "Nexas Work, InfoEducatie, technical specification, education, AI"
    document.core_properties.comments = "Generated from the verified Nexas Work repository snapshot dated 28 July 2026."

    bullet_num_id = add_numbering_definition(document, kind="bullet")

    # Cover.
    cover_section = document.sections[0]
    configure_section(cover_section, cover=True)
    cover_section.header.is_linked_to_previous = False
    cover_section.footer.is_linked_to_previous = False
    clear_story(cover_section.header)
    clear_story(cover_section.footer)
    add_picture(
        document,
        assets["cover"],
        width=7.75,
        alt_text="Cover of the Nexas Work InfoEducatie 2026 technical specification",
        before=0,
        after=0,
    )

    # Body starts on a fresh A4 section with running page furniture.
    body_section = document.add_section(WD_SECTION.NEW_PAGE)
    configure_section(body_section)
    add_running_header(body_section, LOGO_PATH)
    add_running_footer(body_section)

    # Page 2 - quick start.
    add_page_title(
        document,
        kicker="Jury quick start",
        title="Open the product in under 30 seconds",
        lead="The specification is designed to work as both a printed booklet and a live demonstration companion.",
        accent=CLAY,
    )
    table = document.add_table(rows=1, cols=2)
    set_table_geometry(table, [3350, 6538])
    left, right = table.rows[0].cells
    set_cell_shading(left, SURFACE)
    set_cell_shading(right, MOSS_PALE)
    for cell in (left, right):
        set_cell_margins(cell, top=170, bottom=170, start=180, end=180)
        set_cell_borders(
            cell,
            top={"val": "single", "sz": 7, "color": BORDER},
            bottom={"val": "single", "sz": 7, "color": BORDER},
            start={"val": "single", "sz": 7, "color": BORDER},
            end={"val": "single", "sz": 7, "color": BORDER},
        )
    p = left.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    inline = p.add_run().add_picture(str(assets["qr_code"]), width=Inches(2.05))
    set_image_alt(inline, "QR code that opens nexaswork.com")
    p = right.paragraphs[0]
    p.paragraph_format.space_after = Pt(4)
    r = p.add_run("LIVE APPLICATION")
    set_run_font(r, size=8.5, color=MOSS, bold=True, all_caps=True)
    p = right.add_paragraph()
    p.paragraph_format.space_after = Pt(9)
    r = p.add_run(URL)
    set_run_font(r, name="Georgia", size=19, color=INK, bold=True)
    for label, value in (("EMAIL", TEST_EMAIL), ("PASSWORD", TEST_PASSWORD)):
        p = right.add_paragraph()
        p.paragraph_format.space_before = Pt(3)
        p.paragraph_format.space_after = Pt(1)
        r = p.add_run(label)
        set_run_font(r, size=8.1, color=CLAY, bold=True, all_caps=True)
        p = right.add_paragraph()
        p.paragraph_format.space_after = Pt(5)
        r = p.add_run(value)
        set_run_font(r, name="Consolas", size=11.2, color=INK, bold=True)
    p = right.add_paragraph()
    p.paragraph_format.space_before = Pt(6)
    p.paragraph_format.space_after = Pt(0)
    r = p.add_run("Scan the QR code or use the typed URL.")
    set_run_font(r, size=9.2, color=MUTED, italic=True)
    add_heading(document, "Suggested five-minute jury route", level=2)
    add_bullets(
        document,
        [
            "Start at the dashboard and identify the recommended next action.",
            "Open one real exam part, submit it, and inspect the per-item feedback.",
            "Open Mistakes to show how a wrong answer becomes targeted future practice.",
            "Open Learn to demonstrate leveled reading and instant contextual word help.",
            "Finish in Classes to show the teacher and assignment layer.",
        ],
        num_id=bullet_num_id,
        size=10,
        after=3.7,
    )
    finish_page(document)

    # Page 3 - contents.
    add_page_title(
        document,
        kicker="Document map",
        title="Inside the engineering dossier",
        lead="Six sections connect the visible product to the code, data, safeguards, and evidence behind it.",
        accent=MOSS,
    )
    contents_rows = [
        ("01", "Product", "Purpose, scale, learning loop and feature map", "4-8"),
        ("02", "Visual tour", "Eight deliberate spaces for final product screenshots", "9-16"),
        ("03", "Engineering", "Architecture, generation, scoring, speech, data and security", "17-24"),
        ("04", "Quality", "Performance, accessibility, localization and verification", "25-27"),
        ("05", "Operations", "Deployment, privacy, limitations and roadmap", "28-31"),
        ("06", "Appendices", "Evidence map, capture plan, glossary and jury Q&A", "32-35"),
    ]
    add_data_table(document, ["Section", "Area", "Contents", "Pages"], contents_rows, [900, 1900, 6000, 1088], font_size=9.3)
    add_callout(
        document,
        "How to read it",
        "A non-technical juror can follow the first half as a product story. A technical juror can jump directly to the engineering and evidence sections, where every important claim names the implementing layer or file.",
        fill=CLAY_PALE,
        accent=CLAY,
    )
    add_heading(document, "Specification status", level=2)
    add_body(
        document,
        "Edition 01 is the complete design and content foundation. The engineering claims, counts, credentials, and production URL reflect the repository snapshot reviewed on 28 July 2026.",
    )
    finish_page(document)

    # Page 4 - executive summary.
    add_page_title(
        document,
        kicker="01 / Product",
        title="Executive summary",
        lead="Nexas Work turns language-exam preparation into a clear evidence loop: diagnose, practise, explain, and adapt.",
        accent=MOSS,
    )
    add_callout(
        document,
        "One-sentence product definition",
        "Nexas Work is an AI-assisted language learning and exam preparation platform that gives learners realistic practice, immediate evidence-based feedback, and a clear next action.",
        fill=MOSS_PALE,
        accent=MOSS,
    )
    add_heading(document, "What makes it different", level=2)
    add_body(
        document,
        "The application is not a generic chatbot wrapped in a dashboard. It models real exam structures, validates generated exercises before learners see them, scores objective work deterministically, reserves AI judgement for genuinely ambiguous answers, and preserves every attempt as evidence for future recommendations.",
    )
    add_body(
        document,
        "Exam preparation and broader language acquisition share one platform but remain analytically separated. A learner can prepare for Cambridge, IELTS, TOEFL, DELE, DELF/DALF, or Goethe exams, then switch to leveled news, vocabulary review, speaking practice, or a teacher assignment without corrupting exam-readiness statistics.",
    )
    add_heading(document, "Engineering thesis", level=2)
    add_bullets(
        document,
        [
            "Correctness before novelty: Zod runtime schemas and part-specific invariants gate generated content.",
            "Evidence before decoration: the dashboard prioritizes the next useful action over vanity metrics.",
            "Database-enforced privacy: Row Level Security remains the authorization boundary even if application code makes a mistake.",
            "Graceful degradation: cached items, visible transcripts, retries, and provider fallbacks keep individual failures from becoming blank screens.",
            "Explainable decisions: architecture, scoring, AI routing, and known limitations are documented rather than hidden.",
        ],
        num_id=bullet_num_id,
        size=9.9,
        after=3.8,
    )
    finish_page(document)

    # Page 5 - purpose and users.
    add_page_title(
        document,
        kicker="01 / Product",
        title="Purpose, audience, and design principles",
        lead="The product is designed for students who have limited time and need to know what to practise, why it matters, and whether their effort is working.",
        accent=CLAY,
    )
    add_heading(document, "Problem", level=2)
    add_body(
        document,
        "Traditional preparation separates practice papers, marking, vocabulary review, teacher feedback, and progress tracking across disconnected tools. Students often complete work without understanding the pattern behind their errors or the best next use of their study time.",
    )
    add_heading(document, "Primary users", level=2)
    add_bullets(
        document,
        [
            "Independent secondary-school learners preparing for an official language exam.",
            "Learners developing English, Spanish, French, or German across CEFR A1-C2.",
            "Teachers who need assignments, automatic marking, class insight, and printable materials.",
            "Students who want broader language growth through reading, vocabulary, speaking, and spaced repetition.",
        ],
        num_id=bullet_num_id,
        size=10.1,
    )
    add_heading(document, "Product design principles", level=2)
    principles = [
        ("Next action first", "The student should identify the next useful task within five seconds."),
        ("Specific evidence", "Recommendations explain which recent result or mistake produced them."),
        ("Honest progress", "Completed work is quieter than unfinished work; metrics do not overclaim readiness."),
        ("Accessible operation", "Keyboard access, visible focus, reduced motion, contrast, and touch targets are explicit requirements."),
        ("Calm academic tone", "The interface feels supportive and serious without using pressure loops or empty gamification."),
    ]
    add_data_table(document, ["Principle", "Visible consequence"], principles, [2600, 7288], font_size=9.3)
    finish_page(document)

    # Page 6 - verified scale.
    add_page_title(
        document,
        kicker="01 / Product",
        title="Verified product scale",
        lead="These figures were derived from the current repository, not estimated for presentation.",
        accent=BLUE,
    )
    add_metric_strip(
        document,
        [
            ("26", "exam codes", MOSS),
            ("48", "exercise types", CLAY),
            ("4", "target languages", BLUE),
            ("4", "interface languages", MOSS_DARK),
        ],
    )
    add_metric_strip(
        document,
        [
            (str(PAGE_ROUTE_COUNT), "page routes", CLAY),
            (str(PUBLIC_TABLE_COUNT), "RLS-protected tables", MOSS),
            (str(TEST_FILE_COUNT), "test files", BLUE),
            (str(MIGRATION_COUNT), "database migrations", MOSS_DARK),
        ],
    )
    add_heading(document, "Exam coverage", level=2)
    add_body(
        document,
        "The 26 exam codes cover five Cambridge levels, IELTS Academic and General Training, six DELE levels, six French DELF/DALF levels, six Goethe levels, and TOEFL iBT. A central exam registry supplies scoring scale, target level, language, voice locale, supported task types, and selector metadata.",
    )
    add_heading(document, "Technical breadth", level=2)
    add_body(
        document,
        f"The TypeScript source contains {SOURCE_TS_COUNT} files and {REACT_COMPONENT_COUNT} React component files. That count is not presented as quality by itself; it demonstrates that the product is a multi-surface system with independently modeled exercises, classroom flows, speech processing, learning content, diagnostics, account controls, and operations.",
    )
    add_callout(
        document,
        "Counting rule",
        "Routes count page.tsx entries, tests count repository *.test.* and *.spec.* files, and database counts are unique CREATE TABLE statements with matching Row Level Security enablement across the migration history.",
        fill=BLUE_PALE,
        accent=BLUE,
    )
    finish_page(document)

    # Page 7 - learner loop.
    add_page_title(
        document,
        kicker="01 / Product",
        title="The learner experience loop",
        lead="Every major surface contributes to one continuous decision cycle instead of becoming an isolated feature.",
        accent=MOSS,
    )
    add_picture(
        document,
        assets["learning_loop"],
        width=6.62,
        alt_text="Four-stage Nexas Work learner loop: diagnose, practise, explain, adapt",
        before=4,
        after=2,
    )
    add_caption(document, "Figure 01. The same attempt becomes a score, an explanation, a mistake record, and evidence for the next recommendation.")
    add_heading(document, "Why this loop matters", level=2)
    add_body(
        document,
        "A diagnostic or placement session estimates the starting point. Practice then uses an authentic exam part or learner-supplied content. The result page reveals marks, accepted variants, explanations, and rubric feedback. Finally, the Mistake Hub, study plan, dashboard, and spaced-repetition queues turn that evidence into future work.",
    )
    add_callout(
        document,
        "Presentation sentence",
        "The platform does not end when it marks an answer. The mark becomes structured evidence that changes what the learner sees next.",
        fill=CLAY_PALE,
        accent=CLAY,
    )
    finish_page(document)

    # Page 8 - feature map.
    add_page_title(
        document,
        kicker="01 / Product",
        title="Feature landscape",
        lead="Four connected product areas serve learners, teachers, and the engineering goal of reliable personalized practice.",
        accent=CLAY,
    )
    feature_rows = [
        ("Exam Practice", "Real task formats, mocks, placement, custom text and word lists", "Immediate marks and exam-specific evidence"),
        ("Adaptive Review", "Mistake Hub, exact retries, similar practice, history and study plans", "Errors become targeted future work"),
        ("Learn", "Leveled news, tap-to-gloss reading, vocabulary graph, theory and speaking conversations", "Language growth beyond test drilling"),
        ("Classroom", "Classes, join codes, assignments, gradebook, student papers and printable tests", "Teacher oversight without duplicating the learner engine"),
        ("Account", "Profile, language, exam date, export, deletion and sign-out controls", "Durable preferences and user-controlled data"),
        ("Platform", "PWA, localization, responsive layouts, caching, quotas and audit logs", "A reliable product rather than a prototype screen"),
    ]
    add_data_table(document, ["Area", "Core capabilities", "Student or teacher value"], feature_rows, [1900, 4550, 3438], font_size=8.9)
    add_heading(document, "A deliberate boundary", level=2)
    add_body(
        document,
        "Teaching Mode reuses infrastructure such as speech, history storage, and learning profiles, but teaching sessions are separated from exam-readiness aggregates through a dedicated mode. Casual reading cannot inflate a learner's exam score.",
    )
    finish_page(document)

    # Pages 9-16 - screenshot tour.
    screenshot_pages = [
        (
            1,
            "The public promise proves itself",
            "The landing page leads with an interactive self-marking example, then explains exam breadth, speaking, Learn, and the journey.",
            "Figure 02. Final capture: landing hero with the live marking proof visible.",
            [
                "The product demonstrates marking before asking the visitor to trust an AI claim.",
                "The hierarchy keeps one primary action: start practising.",
                "Motion is decorative and respects reduced-motion preferences.",
            ],
            MOSS,
        ),
        (
            2,
            "The dashboard answers: what should I do now?",
            "The authenticated home combines exam context, recent evidence, progress, and one visually dominant recommendation.",
            "Figure 03. Final capture: populated dashboard at a representative desktop width.",
            [
                "The next action appears before secondary statistics.",
                "The recommendation can cite weak areas, pending review, or the study plan.",
                "Completed work is visually quieter than unfinished work.",
            ],
            CLAY,
        ),
        (
            3,
            "A registry-driven exam selector",
            "The same selector supports different scoring scales, languages, voice locales, and task rosters without separate applications.",
            "Figure 04. Final capture: exam and part selection with several families visible.",
            [
                "Exam families stay recognizable while sharing one interaction model.",
                "Supported parts come from the central registry rather than UI-only hardcoding.",
                "The selector also links mocks, custom content, and speaking laboratories.",
            ],
            BLUE,
        ),
        (
            4,
            "An exercise feels like focused work",
            "The workspace preserves instructions, source text, question numbering, answer controls, progress, and submission states.",
            "Figure 05. Final capture: a real exercise before submission.",
            [
                "The renderer dispatches by validated exercise type.",
                "Question keys remain stable across display, scoring, history, and mistakes.",
                "Responsive layouts preserve reading order and usable controls.",
            ],
            MOSS_DARK,
        ),
        (
            5,
            "AI feedback is constrained by a rubric",
            "Writing and speaking use exam-specific criteria, structured output, quoted evidence, and concrete next priorities.",
            "Figure 06. Final capture: a submitted writing or speaking result with detailed feedback.",
            [
                "Feedback is stored with the attempt rather than disappearing after generation.",
                "Objective items remain deterministic; AI is used only where judgement adds value.",
                "The learner sees priorities and examples, not only a score.",
            ],
            CLAY,
        ),
        (
            6,
            "Mistakes become a practice queue",
            "The Mistake Hub groups unresolved errors and supports exact retry, similar practice, custom drill sets, and completed-paper review.",
            "Figure 07. Final capture: populated Mistake Hub with a clear practice action.",
            [
                "Each error retains its item key, answers, correct answer, miss count, and resolution state.",
                "A repeat miss updates the same record instead of producing an unrelated duplicate.",
                "Review can target one mistake while preserving the original paper.",
            ],
            RED,
        ),
        (
            7,
            "Learn turns reading into language acquisition",
            "Learners browse leveled articles, tap words for instant glosses, request grammar context, save vocabulary, and review through spaced repetition.",
            "Figure 08. Final capture: article reader with contextual word help open.",
            [
                "Article difficulty is independently tuned per language and CEFR level.",
                "Durable glosses appear immediately; deeper grammar is fetched only on demand.",
                "The Personal Language Graph connects reading exposure to later review.",
            ],
            MOSS,
        ),
        (
            8,
            "The classroom reuses the same evidence engine",
            "Teachers create classes and assignments, while student attempts flow into gradebook, paper review, and class-level insight.",
            "Figure 09. Final capture: safe demonstration class and gradebook.",
            [
                "Teachers and students are separated by database policies, not visual convention alone.",
                "Assignments reuse validated exercise and scoring paths.",
                "Printable worksheets and answer keys extend the app into the physical classroom.",
            ],
            BLUE,
        ),
    ]
    for number, title, lead, caption, observations, accent in screenshot_pages:
        add_screenshot_page(
            document,
            number=number,
            title=title,
            lead=lead,
            image_path=assets[f"screenshot_{number}"],
            caption=caption,
            observations=observations,
            bullet_num_id=bullet_num_id,
            accent=accent,
        )

    # Page 17 - architecture.
    add_page_title(
        document,
        kicker="03 / Engineering",
        title="System architecture",
        lead="A Next.js application on Vercel coordinates browser interaction, authenticated server logic, data ownership, AI providers, and resilient delivery.",
        accent=BLUE,
    )
    add_picture(
        document,
        assets["architecture"],
        width=6.45,
        alt_text="Nexas Work architecture from browser through Vercel to Supabase, OpenRouter, and delivery services",
        before=3,
        after=2,
    )
    add_caption(document, "Figure 10. High-level deployment architecture and external service boundaries.")
    add_body(
        document,
        "The browser never receives service-role credentials or provider secrets. Authenticated mutations cross Server Actions, which validate identity and inputs before reaching Postgres or external AI services. Supabase Row Level Security remains active beneath those actions.",
    )
    finish_page(document)

    # Page 18 - application layers.
    add_page_title(
        document,
        kicker="03 / Engineering",
        title="Application layers and responsibilities",
        lead="Clear boundaries make features easier to explain, test, and extend without duplicating security or business rules.",
        accent=MOSS,
    )
    layer_rows = [
        ("Routes", "src/app", "Pages, layouts, loading states, print surfaces and the small number of scheduled handlers"),
        ("Components", "src/components", "Reusable interface, exercise renderers, dashboard, Learn, classroom and accessibility behavior"),
        ("Server Actions", "src/actions", "Authenticated mutations and reads called directly from the App Router"),
        ("Domain Logic", "src/lib", "Pure scoring, validation, exam registry, study planning, speech, caching and diagnostics"),
        ("Data Definition", "supabase/migrations", "Tables, constraints, policies, functions and sequential schema evolution"),
        ("Localization", "messages + src/i18n", "Four interface catalogs, locale resolution and parity checks"),
    ]
    add_data_table(document, ["Layer", "Location", "Responsibility"], layer_rows, [1500, 2100, 6288], font_size=9.1)
    add_heading(document, "Server Action", level=2)
    add_body(
        document,
        "A Server Action is a Next.js function that runs only on the server and can be invoked directly from a component. Nexas Work uses this seam for generation, submission, account changes, classes, placement, study plans, and teaching features. It removes a duplicated REST layer while keeping authentication and validation server-side.",
    )
    add_heading(document, "Type safety plus runtime safety", level=2)
    add_body(
        document,
        "TypeScript catches incompatible code during development. Zod validates untrusted data while the application is running, including model output and persisted exercise JSON. Both are needed because a type annotation cannot control a network response.",
    )
    finish_page(document)

    # Page 19 - generation.
    add_page_title(
        document,
        kicker="03 / Engineering",
        title="Exercise generation pipeline",
        lead="Generated content crosses multiple deterministic gates before it can become a learner-facing exercise.",
        accent=CLAY,
    )
    add_picture(
        document,
        assets["generation"],
        width=6.50,
        alt_text="Exercise generation pipeline from prompt through OpenRouter, normalization, Zod, invariants, and bounded repair",
        before=2,
        after=1,
    )
    add_caption(document, "Figure 11. Model creativity is enclosed by a deterministic validation boundary.")
    add_bullets(
        document,
        [
            "Prompt contracts include exam, part, content language, CEFR target, answer keys, and exact JSON expectations.",
            "All text generation routes through OpenRouter and one central generation-model setting.",
            "Normalization repairs predictable shape variation without inventing missing educational content.",
            "The Zod discriminated union selects one of 48 exercise schemas by its type field.",
            "Part-specific invariants catch semantic defects such as missing gap tokens or invalid task shapes.",
            "A failed validation can trigger one stricter repair attempt; caching occurs only after acceptance.",
        ],
        num_id=bullet_num_id,
        size=9.3,
        after=2.8,
    )
    finish_page(document)

    # Page 20 - scoring.
    add_page_title(
        document,
        kicker="03 / Engineering",
        title="Scoring, grading, and mistake evidence",
        lead="The platform separates answers that can be proven mechanically from answers that require language judgement.",
        accent=MOSS,
    )
    add_picture(
        document,
        assets["scoring"],
        width=6.48,
        alt_text="Scoring pipeline with deterministic scoring, alternative answer checking, rubric graders, and auditable result",
        before=2,
        after=1,
    )
    add_caption(document, "Figure 12. AI judgement supplements deterministic scoring; it does not replace it.")
    add_bullets(
        document,
        [
            "Objective parts use exact answer keys and stable item identifiers such as gap1 or q1.",
            "Open cloze, word formation, and transformation tasks can ask an AI verifier to accept a linguistically valid alternative.",
            "Writing is graded separately against four exam-specific bands; speaking combines transcript and available audio evidence.",
            "Accepted overrides, per-item marks, feedback, and the original exercise are stored in history.",
            "The mistake log updates on each retry and records first answer, latest answer, correct answer, miss count, and resolution.",
        ],
        num_id=bullet_num_id,
        size=9.3,
        after=2.9,
    )
    finish_page(document)

    # Page 21 - speech.
    add_page_title(
        document,
        kicker="03 / Engineering",
        title="Listening and speaking pipeline",
        lead="Speech is treated as a multi-stage capability: synthesis, delivery, recording, transcription, and assessment can fail independently.",
        accent=BLUE,
    )
    add_picture(
        document,
        assets["speech"],
        width=6.50,
        alt_text="Nexas Work listening and speaking flow with OpenRouter primary speech routes and Azure fallbacks",
        before=2,
        after=1,
    )
    add_caption(document, "Figure 13. Versioned audio caching and provider fallbacks protect the learner experience.")
    add_body(
        document,
        "Text-to-speech resolves a locale and content profile before trying benchmark-selected OpenRouter voices. Azure remains the last configured fallback. Every clip is cached by model, voice, locale, content type, speed, format, and normalized text, so a provider or voice change cannot collide with stale media.",
    )
    add_body(
        document,
        "Browser recordings are sent in their native WebM or M4A form to OpenRouter transcription first, with Azure as fallback. Empty transcripts are rejected rather than allowing the exercise to advance. Listening remains usable as visible transcript content if audio delivery fails.",
        after=3,
    )
    finish_page(document)

    # Page 22 - data model.
    add_page_title(
        document,
        kicker="03 / Engineering",
        title="Data model and ownership",
        lead="Supabase Auth supplies identity; Postgres stores learner evidence; Row Level Security decides who can see each row.",
        accent=MOSS,
    )
    add_picture(
        document,
        assets["data"],
        width=6.48,
        alt_text="Simplified Nexas Work data ownership model centered on the authenticated user",
        before=2,
        after=1,
    )
    add_caption(document, "Figure 14. User-owned learning records are separated from reusable shared content caches.")
    add_bullets(
        document,
        [
            "history is the source of truth for attempts across objective, writing, speaking, mock, and teaching work.",
            "Exercise definitions are stored as JSONB and validated again with Zod when read.",
            "Profiles hold durable language, exam, level, date, and preference choices.",
            "Classroom tables model many-user relationships through explicit memberships and assignments.",
            "Shared caches contain content-addressed exercises, articles, audio, media, or lemmas rather than private learner rows.",
        ],
        num_id=bullet_num_id,
        size=9.4,
        after=2.9,
    )
    finish_page(document)

    # Page 23 - security.
    add_page_title(
        document,
        kicker="03 / Engineering",
        title="Security model: defence in depth",
        lead="Security is enforced at the browser boundary, server boundary, database boundary, and provider boundary.",
        accent=RED,
    )
    security_rows = [
        ("Authentication", "Middleware protects private routes; every sensitive Server Action re-checks the signed-in user."),
        ("Authorization", "Postgres Row Level Security restricts rows by auth identity and controls teacher-student relationships."),
        ("Validation", "Zod parses untrusted payloads; SQL constraints preserve valid exam, part, role, and ownership states."),
        ("Secrets", "OpenRouter, Azure, and Supabase service-role keys remain server-only environment variables."),
        ("Abuse control", "Per-user minute and daily AI quotas are updated atomically in Postgres."),
        ("Load control", "A counted semaphore bounds concurrent AI calls and rejects excessive queues cleanly."),
        ("Auditability", "Sensitive actions can append structured audit events without exposing secret values."),
        ("Transport", "Production is served over HTTPS through Vercel; storage access follows public or private bucket policy."),
    ]
    add_data_table(document, ["Control", "Implementation"], security_rows, [1900, 7988], font_size=9.0)
    add_callout(
        document,
        "Why RLS matters",
        "Row Level Security is a database rule applied to every query. Even if a future server action forgets an application-level ownership check, the database still refuses access to another learner's row.",
        fill=CLAY_PALE,
        accent=RED,
    )
    finish_page(document)

    # Page 24 - AI governance.
    add_page_title(
        document,
        kicker="03 / Engineering",
        title="AI governance, cost, and explainability",
        lead="The application treats models as fallible external services, not as trusted databases or invisible decision-makers.",
        accent=CLAY,
    )
    add_heading(document, "Model routing", level=2)
    add_body(
        document,
        "Content generation is centralized on google/gemini-3.5-flash-lite:nitro by default and can be changed through one environment variable. Grading and classification use a separate evaluation model. Speech has dedicated capability routes. This prevents a model migration from silently changing unrelated evaluation behavior.",
    )
    add_heading(document, "Deterministic boundaries", level=2)
    add_bullets(
        document,
        [
            "Structured JSON is parsed, normalized, and validated before use.",
            "Objective scoring remains local and deterministic.",
            "AI alternative-answer decisions are stored as explicit accepted overrides.",
            "Rubric feedback is persisted with the learner's attempt for later review.",
            "Bounded retries prevent an invalid response from creating an infinite or expensive loop.",
        ],
        num_id=bullet_num_id,
        size=10,
        after=3.6,
    )
    add_heading(document, "Cost and capacity controls", level=2)
    add_body(
        document,
        "A shared exercise pool serves reviewed papers without paying for a live generation every time. Content-addressed caches reuse identical audio, articles, images, and word analysis. Atomic quotas control per-user spend, while server-instance backpressure prevents latency collapse during bursts.",
    )
    add_callout(
        document,
        "Honest claim",
        "The system can constrain, validate, observe, and recover from model output. It cannot guarantee that an external model will always be correct or respond within a fixed maximum latency.",
        fill=BLUE_PALE,
        accent=BLUE,
    )
    finish_page(document)

    # Page 25 - reliability.
    add_page_title(
        document,
        kicker="04 / Quality",
        title="Performance and reliability strategy",
        lead="Fast experiences come from serving reviewed work immediately and paying slow provider costs only when a cache truly misses.",
        accent=MOSS,
    )
    reliability_rows = [
        ("Exercise pool", "Pre-generated, judge-vetted papers serve first; live generation remains the safety net."),
        ("Content hashing", "Audio, images, articles, and media are keyed by inputs that affect their output."),
        ("Single-flight work", "In-flight synthesis and generation are deduplicated so identical requests do not multiply provider cost."),
        ("Independent first block", "The first listening block is synthesized separately so optional later blocks cannot delay playback."),
        ("Bounded waiting", "Provider timeouts, queue limits, and retries prevent silent indefinite loading."),
        ("Visible degradation", "Transcript, error, retry, empty, and cached states remain understandable when one provider fails."),
        ("Durable jobs", "Long-running article generation persists state and can be polled instead of depending on one browser request."),
    ]
    add_data_table(document, ["Mechanism", "Reliability effect"], reliability_rows, [2200, 7688], font_size=9.2)
    add_heading(document, "Failure philosophy", level=2)
    add_body(
        document,
        "A feature-level dependency outage should remove the smallest possible capability. OpenRouter failure can still leave pooled practice available. Speech failure keeps listening text visible. Push failure does not affect study. The current database and hosting providers remain system-level dependencies and are documented as such.",
    )
    finish_page(document)

    # Page 26 - accessibility/i18n/PWA.
    add_page_title(
        document,
        kicker="04 / Quality",
        title="Accessibility, localization, and mobile delivery",
        lead="The interface is designed to remain understandable across input methods, motion preferences, screen sizes, and four interface languages.",
        accent=BLUE,
    )
    add_heading(document, "Accessibility requirements", level=2)
    add_bullets(
        document,
        [
            "WCAG 2.1 AA contrast is the target for text and interactive controls.",
            "Keyboard navigation and visible focus are required for actionable surfaces.",
            "Touch controls target at least 44 by 44 pixels on touch interfaces.",
            "State is not communicated by color alone; text, icons, and structure reinforce it.",
            "Reduced-motion preferences disable decorative transitions and animated indicators.",
            "Mobile layouts preserve a meaningful source order rather than stacking desktop columns mechanically.",
        ],
        num_id=bullet_num_id,
        size=9.7,
        after=3.2,
    )
    add_heading(document, "Localization", level=2)
    add_body(
        document,
        "The interface catalogs cover English, Romanian, Spanish, and French. The content-learning axis is independent: the platform teaches English, Spanish, French, and German. A learner can therefore use a Romanian interface while studying German. Catalog parity is checked automatically against English.",
    )
    add_heading(document, "Progressive Web App", level=2)
    add_body(
        document,
        "A web app manifest, install icons, standalone display mode, service worker, offline route, theme colors, safe-area handling, and mobile viewport behavior let Nexas Work operate like an installable application while remaining a standard URL.",
    )
    finish_page(document)

    # Page 27 - verification.
    add_page_title(
        document,
        kicker="04 / Quality",
        title="Testing and verification",
        lead="Verification combines fast deterministic tests, compiler checks, build checks, catalog checks, and targeted browser validation.",
        accent=CLAY,
    )
    add_metric_strip(
        document,
        [
            (str(TEST_FILE_COUNT), "test files", BLUE),
            ("Vitest", "regular suite", MOSS),
            ("TypeScript", "compile gate", CLAY),
            ("Vercel", "preview gate", MOSS_DARK),
        ],
    )
    testing_rows = [
        ("Unit and domain tests", "Scoring, item details, readiness, study queues, placement, article validation, speech profiles, caches, SRS and more."),
        ("Contract tests", "OpenRouter request shape, audio keys, localization configuration and exercise invariants."),
        ("Live AI tests", "Provider sampling exists but remains opt-in so ordinary test runs are deterministic and do not consume credits."),
        ("Static verification", "TypeScript, production build, font preload, localization parity, hardcoded UI, placement bank and theory checks."),
        ("Browser verification", "Representative desktop and mobile states, console errors, loading, empty, completed, keyboard, focus and overflow."),
        ("Deployment verification", "Every change is built locally, pushed to a branch preview, waited to READY, then opened for the final check."),
    ]
    add_data_table(document, ["Layer", "What it proves"], testing_rows, [2100, 7788], font_size=9.1)
    add_callout(
        document,
        "Scope honesty",
        "Playwright now covers the public experience in Chromium, Firefox, and mobile WebKit, including WCAG AA, keyboard, touch targets, zoom, overflow, CSP, and runtime errors. Broader authenticated workflow regression, chaos testing, and production monitoring remain improvement areas.",
        fill=CLAY_PALE,
        accent=CLAY,
    )
    add_heading(document, "Final verification chain", level=2, compact=True)
    add_picture(
        document,
        assets["verification"],
        width=6.38,
        alt_text="Four-stage verification chain: build, test, preview, and browser",
        before=1,
        after=1,
    )
    finish_page(document)

    # Page 28 - deployment.
    add_page_title(
        document,
        kicker="05 / Operations",
        title="Deployment and release workflow",
        lead="The working branch produces an isolated Vercel preview; production is promoted only through an explicit release decision.",
        accent=BLUE,
    )
    deploy_rows = [
        ("1. Local gate", "Run the production build or standalone TypeScript check before consuming cloud build minutes."),
        ("2. Version control", "Commit only the intended change on the current codex/* working branch."),
        ("3. Preview build", "Push the branch; Vercel's Git integration creates an immutable preview deployment."),
        ("4. Readiness wait", "Poll deployment status until READY, then open the preview rather than assuming the build succeeded."),
        ("5. Product check", "Use the test account to verify the changed state at representative viewport sizes."),
        ("6. Production", "Promote only after an explicit instruction; the production domains remain nexaswork.com and www.nexaswork.com."),
    ]
    add_data_table(document, ["Stage", "Release rule"], deploy_rows, [1900, 7988], font_size=9.3)
    add_heading(document, "Environment separation", level=2)
    add_body(
        document,
        "Secrets remain in local and Vercel environment settings, never in Git. Public Supabase values are statically exposed only where required by the browser. Service-role, provider, and signing keys remain server-only. Sequential SQL migrations make the expected database state reviewable.",
    )
    add_heading(document, "Operational ownership", level=2)
    add_body(
        document,
        "This is currently a solo-developed competition project. The workflow therefore favors explicit gates, repeatable checklists, written failure runbooks, and reversible preview deployments over complex team process.",
    )
    finish_page(document)

    # Page 29 - privacy.
    add_page_title(
        document,
        kicker="05 / Operations",
        title="Privacy and data lifecycle",
        lead="The application exposes real data controls today while clearly separating implemented behavior from legal work still in progress.",
        accent=RED,
    )
    privacy_rows = [
        ("Account", "Email, display name and authentication identity", "Until account deletion"),
        ("Learning profile", "Native language, interface language, target exam, level, date and preferences", "Until account deletion"),
        ("Practice evidence", "Exercises, answers, scores, feedback, mistakes and explanations", "Until account deletion"),
        ("Vocabulary and study", "Word knowledge, SRS state, plans, placement and engagement", "Until account deletion"),
        ("Classroom", "Memberships, assignments and grades", "Current product retention"),
        ("Speaking media", "Private user-scoped recordings used for assessment", "Accessible only to the owner; physical cleanup gap noted below"),
    ]
    add_data_table(document, ["Category", "Examples", "Current retention"], privacy_rows, [1900, 4850, 3138], font_size=8.8)
    add_heading(document, "Implemented user controls", level=2)
    add_bullets(
        document,
        [
            "Export stored profile and learning data as JSON.",
            "Delete the authentication account and cascade-delete user-owned database rows.",
            "Sign out all active devices.",
            "Update visible language, exam, level, date, and learning preferences.",
        ],
        num_id=bullet_num_id,
        size=9.7,
        after=3.1,
    )
    add_callout(
        document,
        "Known privacy work",
        "The privacy policy is still a draft requiring legal review. A minors-consent or age-policy decision is required before unrestricted public launch. Deleted users' private speaking files become inaccessible through policy, but an automated physical Storage cleanup job is still backlog.",
        fill=CLAY_PALE,
        accent=RED,
    )
    finish_page(document)

    # Page 30 - limitations.
    add_page_title(
        document,
        kicker="05 / Operations",
        title="Known limitations and risk register",
        lead="A credible technical specification names material weaknesses, their impact, and the next mitigation instead of presenting a perfect fiction.",
        accent=RED,
    )
    risk_rows = [
        ("Legal readiness", "Privacy terms and minors handling are not finalized", "High", "Legal review plus explicit age/consent product flow"),
        ("Recovery", "Free-tier database recovery can lose up to roughly one day", "High", "Upgrade to point-in-time recovery before material real-user scale"),
        ("Provider dependency", "AI and speech features rely on external services", "Medium", "Caches, pools, fallbacks, visible degradation and monitoring"),
        ("Storage cleanup", "Deleted-user speaking objects are not physically swept automatically", "Medium", "Scheduled orphan-object cleanup"),
        ("End-to-end tests", "Browser regression coverage is still targeted rather than comprehensive", "Medium", "Automate core sign-in, practice, Learn and classroom journeys"),
        ("Solo operation", "No formal on-call or paging process", "Low now", "Add monitoring and escalation when usage justifies it"),
    ]
    add_data_table(document, ["Risk", "Current weakness", "Impact", "Next mitigation"], risk_rows, [1500, 3700, 1050, 3638], font_size=8.3)
    add_heading(document, "Risk posture", level=2)
    add_body(
        document,
        "None of these items prevents a controlled jury demonstration. They do determine what should happen before broad public use with minors or important learning records. The project distinguishes competition readiness from production maturity.",
    )
    add_callout(
        document,
        "Jury-ready answer",
        "The strongest part of the risk posture is not claiming that the system cannot fail. It is knowing where it can fail, limiting the blast radius, and recording the next responsible improvement.",
        fill=BLUE_PALE,
        accent=BLUE,
    )
    finish_page(document)

    # Page 31 - roadmap.
    add_page_title(
        document,
        kicker="05 / Operations",
        title="Roadmap from jury edition to public maturity",
        lead="The next steps prioritize evidence quality and operational responsibility before adding new feature breadth.",
        accent=MOSS,
    )
    roadmap_rows = [
        ("Release evidence", "Use verified screenshots, a tested QR destination, proofed print colors, and a tagged demo build."),
        ("Before jury day", "Run the five-minute route on the production account, verify audio and AI credits, and keep a transcript-first fallback ready."),
        ("Before public minors", "Finalize privacy terms, age policy, parental consent decision, and clear signup disclosure."),
        ("Before real-user scale", "Upgrade database recovery, add monitoring, automate storage cleanup, and rehearse restore procedures."),
        ("Engineering maturity", "Expand browser end-to-end tests around auth, practice submission, Learn word help, classroom assignment, export, and deletion."),
        ("Measured improvement", "Use real learner outcomes and failure data to calibrate recommendations rather than introducing unsupported readiness claims."),
    ]
    add_data_table(document, ["Horizon", "Outcome"], roadmap_rows, [2250, 7638], font_size=9.2)
    add_heading(document, "Scope principle", level=2)
    add_body(
        document,
        "The platform already has substantial feature breadth. The best next investment is not another dashboard module. It is stronger evidence: real screenshots, repeatable demo data, legal clarity, recovery guarantees, browser automation, and measured learner impact.",
    )
    add_callout(
        document,
        "Definition of done for this booklet",
        "Every screenshot represents a verified deployed state, every technical claim maps to evidence, the final QR opens the intended domain, and the printed copy remains readable under ordinary classroom lighting.",
        fill=MOSS_PALE,
        accent=MOSS,
    )
    finish_page(document)

    # Page 32 - evidence map.
    add_page_title(
        document,
        kicker="06 / Appendices",
        title="Evidence map: where the claims live",
        lead="The following source locations let a technical juror trace the most important architectural claims quickly.",
        accent=BLUE,
    )
    evidence_rows = [
        ("Exam coverage", "src/lib/exercises/types.ts; src/lib/exams/registry.ts", "26 exam codes, 48 task slugs, scales, languages and supported parts"),
        ("Generation", "src/actions/practice.ts; src/lib/gemini/*; src/lib/exercises/generate.ts", "Prompt, OpenRouter call, normalization, validation and retries"),
        ("Scoring", "src/lib/exercises/validators.ts; aiCheck.ts; aiWritingFeedback.ts", "Deterministic marks, alternative answers and rubric feedback"),
        ("Mistakes", "src/lib/exercises/mistakeLog.ts; itemDetails.ts", "Stable item keys and retry evidence"),
        ("Speech", "src/lib/speech/*; src/lib/listening/*", "Locale profiles, OpenRouter routes, Azure fallback and cache identity"),
        ("Data security", "supabase/migrations/*; src/lib/supabase/*", "Tables, constraints, RLS policies and server clients"),
        ("Localization", "messages/*; src/i18n/*; scripts/check-i18n-parity.mjs", "Four UI catalogs and parity validation"),
        ("Product surfaces", "src/app/*; src/components/*", f"{PAGE_ROUTE_COUNT} page routes and reusable interface components"),
        ("Testing", "vitest.config.ts; *.test.ts; package.json", "Regular suite, opt-in live tests and build commands"),
    ]
    add_data_table(document, ["Claim", "Primary evidence", "What to inspect"], evidence_rows, [1500, 4200, 4188], font_size=8.2)
    add_callout(
        document,
        "Historical namespace",
        "The src/lib/gemini directory name is historical. Its shared client calls OpenRouter and does not import a Gemini SDK. The namespace was preserved to avoid an unrelated large refactor.",
        fill=CLAY_PALE,
        accent=CLAY,
    )
    finish_page(document)

    # Page 33 - screenshot capture plan.
    add_page_title(
        document,
        kicker="06 / Appendices",
        title="Final screenshot capture plan",
        lead="Each verified screenshot has a precise purpose, state, and privacy rule so the booklet tells one coherent product story.",
        accent=CLAY,
    )
    capture_rows = [
        ("01", "Landing", "Desktop hero, marking demo complete", "No account data"),
        ("02", "Dashboard", "Populated recommendation and progress", "Demo account only"),
        ("03", "Practice", "Exam family plus part choice", "Stable selector state"),
        ("04", "Exercise", "Real task before submission", "Readable content and controls"),
        ("05", "Feedback", "Submitted writing or speaking", "Use safe authored response"),
        ("06", "Mistakes", "Populated unresolved mistake queue", "No accidental personal text"),
        ("07", "Learn", "Article word panel open", "Real cached article"),
        ("08", "Classroom", "Teacher gradebook or assignment", "Demo names only"),
    ]
    add_data_table(document, ["No.", "Surface", "Required state", "Privacy / quality"], capture_rows, [700, 1800, 4450, 2938], font_size=8.8)
    add_heading(document, "Capture standard", level=2)
    add_bullets(
        document,
        [
            "Use the READY Vercel or production deployment, never a stale localhost state.",
            "Capture desktop at 1440 x 1000 or similar, with browser zoom at 100 percent.",
            "Avoid cursor tooltips, loading flashes, open developer tools, and clipped fixed navigation.",
            "Use one consistent demo account and deliberately seeded realistic data.",
            "Verify every screenshot against the live page immediately before insertion.",
            "Replace the image in Word rather than deleting the surrounding caption and explanation.",
        ],
        num_id=bullet_num_id,
        size=9.6,
        after=3.0,
    )
    finish_page(document)

    # Page 34 - glossary.
    add_page_title(
        document,
        kicker="06 / Appendices",
        title="Technical glossary",
        lead="Short definitions for the engineering terms most likely to appear in a jury discussion.",
        accent=MOSS,
    )
    glossary_rows = [
        ("Server Action", "A Next.js function that executes on the server and can be called directly from a component."),
        ("Async", "Work that can wait for a network, database, or file result without blocking the entire application."),
        ("Type", "A compile-time description of the shape and allowed values of data."),
        ("Zod schema", "A runtime validator that accepts or rejects real incoming data."),
        ("Migration", "A sequential SQL file that moves the database from one known structure to the next."),
        ("RLS", "Row Level Security: database policies deciding which rows the current user can read or change."),
        ("Cache", "A stored reusable result that avoids repeating expensive work."),
        ("Content hash", "A deterministic identifier derived from every input that can change an output."),
        ("PWA", "Progressive Web App: an installable website with a manifest, service worker, and app-like display."),
        ("SRS", "Spaced Repetition System: schedules a word for review when memory is likely to need reinforcement."),
        ("Backpressure", "A limit that slows or rejects excess work before a server becomes overloaded."),
        ("CDN", "A distributed delivery layer that serves cached files close to the user."),
    ]
    add_data_table(document, ["Term", "Plain-language definition"], glossary_rows, [2200, 7688], font_size=8.8)
    finish_page(document)

    # Page 35 - jury Q&A.
    add_page_title(
        document,
        kicker="06 / Appendices",
        title="Likely jury questions and concise answers",
        lead="These answers are deliberately short enough to use in a live technical presentation.",
        accent=CLAY,
    )
    qa = [
        (
            "Why use AI if exam scoring should be reliable?",
            "AI generates varied content and judges open language where several answers can be correct. Objective scoring stays deterministic, and generated structures must pass runtime validation before use.",
        ),
        (
            "How do you stop one student seeing another student's data?",
            "The browser and server check identity, but the final boundary is Supabase Row Level Security. Policies are evaluated by Postgres for every protected query.",
        ),
        (
            "What happens when an AI provider is slow or unavailable?",
            "The app uses reviewed exercise pools, content caches, timeouts, bounded retries, capacity limits, provider fallbacks, and visible degraded states such as transcript-only listening.",
        ),
        (
            "How can you add another exam?",
            "A central registry defines scale, language, voice locale, and supported parts. A new exercise type then joins a known checklist: Zod, model schema, prompt, normalization, scoring, display, renderer, selector, and migration.",
        ),
        (
            "What is the most important technical decision?",
            "The strongest decision is keeping untrusted AI output inside deterministic boundaries: schemas, semantic checks, exact scoring, explicit overrides, and stored evidence.",
        ),
        (
            "What is not finished?",
            "Legal privacy review and minors handling, stronger recovery guarantees, automated storage cleanup, and broader end-to-end browser coverage are the main maturity gaps.",
        ),
    ]
    for index, (question, answer) in enumerate(qa, start=1):
        add_heading(document, f"Q{index} | {question}", level=2, compact=True)
        add_body(document, answer, after=4.0)

    # Back cover begins as a new section, so no extra page break here.
    back_section = document.add_section(WD_SECTION.NEW_PAGE)
    configure_section(back_section, cover=True)
    back_section.header.is_linked_to_previous = False
    back_section.footer.is_linked_to_previous = False
    clear_story(back_section.header)
    clear_story(back_section.footer)
    add_picture(
        document,
        assets["back_cover"],
        width=7.75,
        alt_text="Back cover with Nexas Work live application details and QR code",
        before=0,
        after=0,
    )

    # Keep Word from compressing images aggressively on open/save.
    settings = document.settings._element
    do_not_compress = settings.find(qn("w:doNotAutoCompressPictures"))
    if do_not_compress is None:
        do_not_compress = OxmlElement("w:doNotAutoCompressPictures")
        settings.append(do_not_compress)
    do_not_compress.set(qn("w:val"), "true")

    OUTPUT_DOCX.parent.mkdir(parents=True, exist_ok=True)
    document.save(OUTPUT_DOCX)
    return OUTPUT_DOCX


def add_screenshot_pair_page(
    document: Document,
    *,
    pair_number: int,
    first_number: int,
    first_title: str,
    first_caption: str,
    second_number: int,
    second_title: str,
    second_caption: str,
    assets: dict[str, Path],
    accent: str,
) -> None:
    add_page_title(
        document,
        kicker=f"02 / Tur vizual / Perechea {pair_number:02d}",
        title=f"{first_title} + {second_title}",
        lead="Două capturi verificate din aplicația publicată, folosind exclusiv date demo.",
        accent=accent,
    )
    add_picture(
        document,
        assets[f"screenshot_{first_number}"],
        width=6.35,
        alt_text=f"Captură verificată {first_number}: {first_title}",
        before=1,
        after=0,
    )
    add_caption(document, f"Figura {first_number + 1:02d}. {first_caption}")
    add_picture(
        document,
        assets[f"screenshot_{second_number}"],
        width=6.35,
        alt_text=f"Captură verificată {second_number}: {second_title}",
        before=0,
        after=0,
    )
    add_caption(document, f"Figura {second_number + 1:02d}. {second_caption}")
    finish_page(document)


def build_compact_romanian_document(assets: dict[str, Path]) -> Path:
    """Build the compact Romanian jury edition.

    The page plan is intentionally compact: only major chapter boundaries and
    the four screenshot spreads receive hard page breaks. Sections inside each
    chapter flow continuously so Word fills the lower page area instead of
    reproducing the large unused spaces from the original 36-page edition.
    """

    document = Document()
    configure_background(document)
    configure_styles(document)
    document.core_properties.title = "Nexas Work - Specificație tehnică InfoEducație 2026"
    document.core_properties.subject = "Dosar tehnic pentru juriu"
    document.core_properties.author = "Alex"
    document.core_properties.keywords = (
        "Nexas Work, InfoEducație, specificație tehnică, educație, inteligență artificială"
    )
    document.core_properties.comments = (
        "Ediție compactă în limba română, bazată pe repository-ul verificat la 28 iulie 2026."
    )

    bullet_num_id = add_numbering_definition(document, kind="bullet")

    # Pagina 1: copertă.
    cover_section = document.sections[0]
    configure_section(cover_section, cover=True)
    cover_section.header.is_linked_to_previous = False
    cover_section.footer.is_linked_to_previous = False
    clear_story(cover_section.header)
    clear_story(cover_section.footer)
    add_picture(
        document,
        assets["cover"],
        width=7.75,
        alt_text="Coperta specificației tehnice Nexas Work pentru InfoEducație 2026",
        before=0,
        after=0,
    )

    body_section = document.add_section(WD_SECTION.NEW_PAGE)
    configure_section(body_section)
    add_running_header(body_section, LOGO_PATH)
    add_running_footer(body_section)

    # Pagina 2: acces rapid și hartă.
    add_page_title(
        document,
        kicker="Start rapid pentru juriu",
        title="Produsul, documentul și traseul demonstrației",
        lead="Această ediție funcționează ca broșură tipărită și ca ghid pentru prezentarea live.",
        accent=CLAY,
    )
    table = document.add_table(rows=1, cols=2)
    set_table_geometry(table, [2650, 7238])
    left, right = table.rows[0].cells
    for cell, fill in ((left, SURFACE), (right, MOSS_PALE)):
        set_cell_shading(cell, fill)
        set_cell_margins(cell, top=120, bottom=120, start=150, end=150)
        set_cell_borders(
            cell,
            top={"val": "single", "sz": 7, "color": BORDER},
            bottom={"val": "single", "sz": 7, "color": BORDER},
            start={"val": "single", "sz": 7, "color": BORDER},
            end={"val": "single", "sz": 7, "color": BORDER},
        )
    p = left.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    inline = p.add_run().add_picture(str(assets["qr_code"]), width=Inches(1.42))
    set_image_alt(inline, "Cod QR care deschide nexaswork.com")
    p = right.paragraphs[0]
    p.paragraph_format.space_after = Pt(3)
    r = p.add_run("APLICAȚIE LIVE")
    set_run_font(r, size=8.2, color=MOSS, bold=True, all_caps=True)
    p = right.add_paragraph()
    p.paragraph_format.space_after = Pt(5)
    r = p.add_run(URL)
    set_run_font(r, name="Georgia", size=16, color=INK, bold=True)
    for label, value in (("EMAIL DEMO", TEST_EMAIL), ("PAROLĂ DEMO", TEST_PASSWORD)):
        p = right.add_paragraph()
        p.paragraph_format.space_before = Pt(1)
        p.paragraph_format.space_after = Pt(0)
        r = p.add_run(label)
        set_run_font(r, size=7.8, color=CLAY, bold=True, all_caps=True)
        p = right.add_paragraph()
        p.paragraph_format.space_after = Pt(2)
        r = p.add_run(value)
        set_run_font(r, name="Consolas", size=9.8, color=INK, bold=True)
    p = right.add_paragraph()
    p.paragraph_format.space_before = Pt(2)
    p.paragraph_format.space_after = Pt(0)
    r = p.add_run("Scanează codul QR sau folosește adresa scrisă.")
    set_run_font(r, size=8.6, color=MUTED, italic=True)

    add_heading(document, "Traseu recomandat pentru demonstrația de 5 minute", level=2)
    add_bullets(
        document,
        [
            "Panou: arată recomandarea principală și motivul ei.",
            "Practică: rezolvă o probă reală și deschide feedbackul per item.",
            "Greșeli: transformă un răspuns greșit într-o recapitulare țintită.",
            "Learn și Clase: încheie cu lectura adaptată și stratul pentru profesori.",
        ],
        num_id=bullet_num_id,
        size=9.5,
        after=2.5,
    )
    add_data_table(
        document,
        ["Capitol", "Conținut", "Pagini"],
        [
            ("00-01 Start + Produs", "Acces, scop, amploare și buclă", "2-4"),
            ("02 Tur vizual", "Opt capturi verificate ale aplicației", "5-8"),
            ("03 Inginerie", "Arhitectură, AI, punctare, voce, date", "9-12"),
            ("04 Dovezi", "Calitate, operațiuni, riscuri și întrebări", "12-14"),
            ("05 Barem oficial", "Trasabilitate pentru toate cele 100 de puncte", "15"),
        ],
        [1900, 6188, 1800],
        font_size=8.8,
    )
    add_data_table(
        document,
        ["Pentru", "Începe cu", "Urmărește"],
        [
            ("Juriu de produs", "Paginile 3-8", "Problemă, valoare, parcurs și capturi"),
            ("Juriu tehnic", "Paginile 9-15", "Frontiere, validare, date și verificare"),
            ("Discuția live", "Paginile 13-15", "Riscuri, dovezi și răspunsuri scurte"),
        ],
        [2000, 2600, 5288],
        font_size=8.5,
    )
    add_callout(
        document,
        "Starea ediției",
        "Textul, cele opt capturi și codul QR sunt finale și verificate. Cifrele sunt calculate direct din repository-ul din 28 iulie 2026.",
        fill=CLAY_PALE,
        accent=CLAY,
    )
    # Flux continuu în capitolul Produs.

    # Pagina 3: rezumat și amploare.
    add_page_title(
        document,
        kicker="01 / Produs",
        title="Rezumat executiv și amploare verificată",
        lead="Nexas Work transformă pregătirea lingvistică într-o buclă clară: diagnostic, exersare, explicație și adaptare.",
        accent=MOSS,
    )
    add_callout(
        document,
        "Definiția produsului",
        "Nexas Work este o platformă de învățare și pregătire pentru examene care oferă practică realistă, feedback imediat bazat pe dovezi și o următoare acțiune clară.",
        fill=MOSS_PALE,
        accent=MOSS,
    )
    add_metric_strip(
        document,
        [
            ("26", "coduri de examen", MOSS),
            ("48", "tipuri de probe", CLAY),
            ("4", "limbi studiate", BLUE),
            ("4", "limbi de interfață", MOSS_DARK),
        ],
    )
    add_metric_strip(
        document,
        [
            (str(PAGE_ROUTE_COUNT), "rute de pagină", CLAY),
            (str(PUBLIC_TABLE_COUNT), "tabele cu RLS", MOSS),
            (str(TEST_FILE_COUNT), "fișiere de test", BLUE),
            (str(MIGRATION_COUNT), "migrări de date", MOSS_DARK),
        ],
    )
    finish_page(document)
    add_heading(document, "Teza de inginerie", level=2)
    add_bullets(
        document,
        [
            "Corectitudine înainte de noutate: schemele Zod și regulile probei validează conținutul generat.",
            "Dovezi înainte de decor: recomandările pornesc din rezultate, greșeli și planul de studiu.",
            "Confidențialitate impusă de bază: RLS protejează rândurile chiar dacă stratul aplicației greșește.",
            "Degradare controlată: cache-uri, retry, transcript vizibil și provideri de rezervă evită ecranele goale.",
        ],
        num_id=bullet_num_id,
        size=9.6,
        after=3.0,
    )
    add_body(
        document,
        "Cele 26 de examene acoperă Cambridge, IELTS, TOEFL, DELE, DELF/DALF și Goethe. Registrul central stabilește scala, nivelul CEFR, limba, vocea și probele disponibile, astfel încât produsul nu dublează logica pentru fiecare familie.",
        after=2.5,
    )
    add_heading(document, "De ce cifrele sunt relevante", level=2)
    add_data_table(
        document,
        ["Dovadă", "Interpretare corectă"],
        [
            (f"{SOURCE_TS_COUNT} fișiere TypeScript/TSX", "Arată un sistem cu mai multe suprafețe, nu calitate prin volum."),
            (f"{REACT_COMPONENT_COUNT} componente React", "Exercițiile, clasele, Learn și contul au interfețe modelate separat."),
            (f"{PUBLIC_TABLE_COUNT} tabele protejate prin RLS", "Autorizarea rămâne în baza de date, aproape de informația privată."),
            (f"{MIGRATION_COUNT} migrări SQL", "Evoluția schemei este secvențială, repetabilă și poate fi auditată."),
        ],
        [2600, 7288],
        font_size=8.8,
    )
    add_callout(
        document,
        "Metodă de verificare",
        "Rutele provin din fișierele page.tsx, testele din *.test.* și *.spec.*, iar tabelele sunt numărate din instrucțiunile CREATE TABLE cu activarea RLS din istoricul migrărilor.",
        fill=BLUE_PALE,
        accent=BLUE,
    )
    # Flux continuu în capitolul Produs.

    # Pagina 4: utilizatori și peisaj funcțional.
    add_page_title(
        document,
        kicker="01 / Produs",
        title="Problemă, utilizatori și peisaj funcțional",
        lead="Elevul trebuie să înțeleagă în mai puțin de cinci secunde ce are de făcut, de ce contează și cât efort presupune.",
        accent=CLAY,
    )
    add_heading(document, "Problema rezolvată", level=2)
    add_body(
        document,
        "Pregătirea tradițională separă testele, corectarea, vocabularul, feedbackul profesorului și progresul în instrumente diferite. Elevul termină activități, dar nu vede tiparul greșelilor și nici cea mai bună folosire a următoarelor 20 de minute.",
    )
    feature_rows = [
        ("Practică de examen", "Probe reale, simulări, plasare și text propriu", "Punctaj și dovezi specifice examenului"),
        ("Recapitulare adaptivă", "Greșeli, reîncercări, istoric și plan de studiu", "Eroarea devine muncă viitoare țintită"),
        ("Learn", "Știri pe nivel, glosare, vocabular, teorie și conversații", "Creștere lingvistică dincolo de test"),
        ("Clase", "Coduri de acces, teme, catalog și teste tipăribile", "Control pentru profesor, același motor de evaluare"),
        ("Cont și platformă", "Preferințe, export, ștergere, PWA, localizare și cote", "Date controlate și experiență stabilă"),
    ]
    add_data_table(
        document,
        ["Zonă", "Capabilități", "Valoare"],
        feature_rows,
        [1900, 4450, 3538],
        font_size=8.7,
    )
    add_heading(document, "Utilizatori principali", level=2)
    add_bullets(
        document,
        [
            "Elevi de gimnaziu și liceu care pregătesc un examen oficial.",
            "Cursanți A1-C2 de engleză, spaniolă, franceză sau germană.",
            "Profesori care au nevoie de teme, corectare automată și imagine de ansamblu.",
        ],
        num_id=bullet_num_id,
        size=9.5,
        after=2.8,
    )
    add_data_table(
        document,
        ["Principiu", "Consecință vizibilă"],
        [
            ("Acțiunea următoare prima", "O singură recomandare domină panoul."),
            ("Dovezi specifice", "Recomandarea numește rezultatul sau greșeala care a produs-o."),
            ("Progres onest", "Munca terminată este mai discretă decât cea rămasă."),
            ("Ton academic calm", "Fără presiune artificială și fără gamification gol."),
        ],
        [2850, 7038],
        font_size=8.6,
    )
    add_callout(
        document,
        "Limită deliberată",
        "Activitățile de învățare generală reutilizează infrastructura, dar nu măresc artificial indicatorii de pregătire pentru examen.",
        fill=CLAY_PALE,
        accent=CLAY,
    )
    finish_page(document)

    # Pagina 5: experiență și sistem.
    add_page_title(
        document,
        kicker="01 / Produs",
        title="Bucla cursantului și arhitectura de ansamblu",
        lead="Fiecare suprafață vizibilă contribuie la aceeași decizie de învățare, iar fiecare serviciu are un rol bine delimitat.",
        accent=BLUE,
    )
    add_picture(
        document,
        assets["learning_loop"],
        width=6.45,
        alt_text="Bucla Nexas Work în patru etape: diagnostic, exersare, explicație și adaptare",
        before=1,
        after=0,
    )
    add_caption(
        document,
        "Figura 01. O încercare devine simultan punctaj, explicație, greșeală structurată și dovadă pentru recomandarea următoare.",
    )
    add_picture(
        document,
        assets["architecture"],
        width=5.65,
        alt_text="Arhitectura de ansamblu a platformei Nexas Work",
        before=1,
        after=0,
    )
    add_caption(
        document,
        "Figura 02. Browserul comunică prin aplicația Next.js cu datele Supabase și cu furnizorii AI centralizați prin OpenRouter.",
    )
    add_callout(
        document,
        "Fraza pentru prezentare",
        "Platforma nu se oprește când notează un răspuns. Nota devine dovadă structurată care schimbă ce vede elevul în continuare.",
        fill=BLUE_PALE,
        accent=BLUE,
    )
    add_metric_strip(
        document,
        [
            ("Next.js 15", "stratul aplicației", MOSS),
            ("Supabase", "identitate și date", CLAY),
            ("OpenRouter", "rutare AI centrală", BLUE),
        ],
    )
    finish_page(document)

    # Paginile 5-8: opt capturi, două pe pagină.
    add_screenshot_pair_page(
        document,
        pair_number=1,
        first_number=1,
        first_title="Promisiunea publică",
        first_caption="Captură finală: hero-ul public cu demonstrația de punctare live.",
        second_number=2,
        second_title="Următoarea acțiune",
        second_caption="Captură finală: panoul populat, cu o recomandare dominantă și progres verificabil.",
        assets=assets,
        accent=MOSS,
    )
    add_screenshot_pair_page(
        document,
        pair_number=2,
        first_number=3,
        first_title="Alegerea examenului",
        first_caption="Captură finală: registrul de examene și probe, într-o stare stabilă.",
        second_number=4,
        second_title="Spațiul de lucru",
        second_caption="Captură finală: exercițiu real înainte de trimitere, cu instrucțiuni și progres.",
        assets=assets,
        accent=BLUE,
    )
    add_screenshot_pair_page(
        document,
        pair_number=3,
        first_number=5,
        first_title="Feedback care explică",
        first_caption="Captură finală: rezultat la scriere sau vorbire cu rubrică și priorități.",
        second_number=6,
        second_title="Greșeli care devin practică",
        second_caption="Captură finală: coadă populată de greșeli, retry exact și practică similară.",
        assets=assets,
        accent=CLAY,
    )
    add_screenshot_pair_page(
        document,
        pair_number=4,
        first_number=7,
        first_title="Lectură cu ajutor instant",
        first_caption="Captură finală: articol pe nivel cu panoul contextual al unui cuvânt.",
        second_number=8,
        second_title="Profesor, temă și catalog",
        second_caption="Captură finală: clasă demo cu progresul temei și numai identități fictive.",
        assets=assets,
        accent=MOSS_DARK,
    )

    # Pagina 10: arhitectură aplicativă.
    add_page_title(
        document,
        kicker="03 / Inginerie",
        title="Stack tehnic și traseul unei cereri",
        lead="Arhitectura favorizează validarea la granițe, mutațiile pe server și o singură sursă de adevăr pentru fiecare încercare.",
        accent=MOSS,
    )
    add_data_table(
        document,
        ["Strat", "Tehnologie", "Responsabilitate"],
        [
            ("Interfață", "Next.js 15, React 19, TypeScript, Tailwind", "Rute App Router, componente responsive și PWA"),
            ("Mutații", "Server Actions", "Operații apelate din componente, executate și autorizate pe server"),
            ("Date", "Supabase Auth, Postgres, Storage", "Identitate, istoric, profiluri, clase și fișiere audio"),
            ("Validare", "Zod + TypeScript", "Tipuri la compilare și validarea datelor reale în timpul rulării"),
            ("Inteligență", "OpenRouter", "Rutare unică pentru generare, evaluare, TTS și STT"),
            ("Livrare", "Vercel + CDN", "Build de producție, preview izolat și distribuție globală"),
        ],
        [1650, 3150, 5088],
        font_size=8.6,
    )
    add_heading(document, "Traseul unei acțiuni protejate", level=2)
    add_bullets(
        document,
        [
            "Middleware-ul oprește accesul neautentificat la suprafețele protejate.",
            "Server Action verifică din nou utilizatorul și validează inputul cu Zod.",
            "Operațiile AI consumă o cotă și respectă limitele de concurență.",
            "Postgres aplică RLS la fiecare interogare, independent de interfață.",
            "Rezultatul validat este salvat, iar interfața primește doar forma necesară.",
        ],
        num_id=bullet_num_id,
        size=9.5,
        after=2.8,
    )
    add_data_table(
        document,
        ["Decizie", "Motiv"],
        [
            ("Server Actions, nu API-uri pentru fiecare mutație", "Mai puține frontiere duplicate și autorizare aproape de operație."),
            ("Un singur tabel history pentru încercări", "Rezultatul, feedbackul și greșelile rămân în aceeași urmă auditabilă."),
            ("Registry central pentru examene", "Scala, nivelul, limba și probele nu sunt hardcodate în fiecare ecran."),
            ("Client OpenRouter centralizat", "Modelele se pot schimba fără a împrăștia logica providerului prin produs."),
        ],
        [3600, 6288],
        font_size=8.5,
    )
    add_callout(
        document,
        "Concept cheie: Server Action",
        "O funcție Next.js care rulează pe server, dar poate fi apelată direct dintr-o componentă. Secretul și autorizarea nu ajung în browser.",
        fill=MOSS_PALE,
        accent=MOSS,
    )
    # Flux continuu în capitolul Inginerie.

    # Pagina 11: generare.
    add_page_title(
        document,
        kicker="03 / Inginerie",
        title="Fluxul de generare AI: flexibilitate în limite deterministe",
        lead="Modelul poate propune conținut variat, dar aplicația decide dacă structura și semantica sunt suficient de sigure pentru cursant.",
        accent=CLAY,
    )
    add_picture(
        document,
        assets["generation"],
        width=6.25,
        alt_text="Fluxul de generare: prompt, OpenRouter, normalizare, Zod și invariante",
        before=1,
        after=0,
    )
    add_caption(document, "Figura 11. Ieșirea modelului nu este folosită direct; trece prin normalizare, validare și o reparație limitată.")
    add_data_table(
        document,
        ["Etapă", "Control tehnic"],
        [
            ("Contract", "Promptul fixează examenul, proba, limba, nivelul CEFR și schema JSON."),
            ("Rutare", "Toate apelurile trec prin OpenRouter; modelul de generare este centralizat și versionabil."),
            ("Normalizare", "Variațiile JSON previzibile sunt transformate într-o formă unică, fără a inventa răspunsuri."),
            ("Validare", "Uniunea discriminată Zod și regulile probei resping chei, goluri sau forme imposibile."),
            ("Recuperare", "O singură reîncercare mai strictă; doar familiile aprobate pot folosi fallback verificat."),
        ],
        [1850, 8038],
        font_size=8.8,
    )
    add_callout(
        document,
        "Decizie importantă",
        "Inteligența artificială rămâne o sursă neîncrezătoare. Frontiera de încredere este codul care validează și persistă rezultatul.",
        fill=CLAY_PALE,
        accent=CLAY,
    )
    # Flux continuu în capitolul Inginerie.

    # Pagina 12: punctare și greșeli.
    add_page_title(
        document,
        kicker="03 / Inginerie",
        title="Punctare explicabilă și recapitulare adaptivă",
        lead="Obiectivul nu este doar un scor, ci o urmă auditabilă care arată de ce a fost acceptat fiecare răspuns.",
        accent=BLUE,
    )
    add_picture(
        document,
        assets["scoring"],
        width=6.15,
        alt_text="Fluxul de punctare deterministă, verificare a variantelor și evaluare pe rubrică",
        before=1,
        after=0,
    )
    add_caption(document, "Figura 12. AI intervine doar unde judecata lingvistică adaugă valoare; itemii obiectivi rămân deterministici.")
    add_data_table(
        document,
        ["Tip", "Mecanism", "Dovadă salvată"],
        [
            ("Item obiectiv", "Potrivire exactă după cheia stabilă a itemului", "corect / greșit per item"),
            ("Răspuns deschis scurt", "AI verifică numai variantele plauzibile respinse exact", "override acceptat explicit"),
            ("Scriere", "Evaluator separat, patru criterii Cambridge și output structurat", "benzi, citate, priorități"),
            ("Vorbire", "Transcriere, semnale audio și rubrică specifică", "feedback și încercarea originală"),
        ],
        [1900, 4450, 3538],
        font_size=8.6,
    )
    add_heading(document, "De la greșeală la următoarea sarcină", level=2)
    add_body(
        document,
        "Istoricul păstrează răspunsul inițial, ultimul răspuns, soluția, numărul de ratări și momentul rezolvării. Aceleași chei, precum q1 sau gap3, circulă prin randare, punctare și Mistake Hub, astfel încât elevul poate relua exact itemul sau primi practică similară.",
        after=3,
    )
    add_callout(
        document,
        "Separare intenționată",
        "Scrierea nu trece prin trimiterea generică: are acțiune, rubrică, feedback și pagină de rezultat proprii.",
        fill=BLUE_PALE,
        accent=BLUE,
    )
    # Flux continuu în capitolul Inginerie.

    # Pagina 13: voce și Learn.
    add_page_title(
        document,
        kicker="03 / Inginerie",
        title="Voce, ascultare și conținut lingvistic",
        lead="Audio-ul este tratat ca un flux rezilient: identitate versionată, cache reutilizabil, blocuri independente și degradare vizibilă.",
        accent=MOSS_DARK,
    )
    add_picture(
        document,
        assets["speech"],
        width=5.75,
        alt_text="Fluxurile de sinteză vocală, stocare, înregistrare și transcriere",
        before=1,
        after=0,
    )
    add_caption(document, "Figura 13. TTS generează audio pentru ascultare; STT primește înregistrarea nativă WebM sau M4A pentru vorbire.")
    add_data_table(
        document,
        ["Mecanism", "De ce există"],
        [
            ("Profil vocal", "Leagă limba, tipul de conținut, vocea, viteza și regulile de pronunție."),
            ("Hash versionat", "Împiedică un model sau o voce nouă să reutilizeze accidental audio vechi."),
            ("Primul bloc separat", "Redarea poate începe fără să aștepte sinteza întregului exercițiu."),
            ("Fallback vizibil", "Dacă audio eșuează, transcriptul rămâne disponibil și utilizatorul poate reîncerca."),
            ("Learn pe nivel", "Articolele A1-C2 au lungime, dificultate, cache și validare sincronizate."),
        ],
        [2200, 7688],
        font_size=8.7,
    )
    add_callout(
        document,
        "Ajutor contextual instant",
        "Glosarele articolului sunt pregătite în randarea de server; explicația gramaticală mai scumpă este cerută doar când utilizatorul o deschide.",
        fill=MOSS_PALE,
        accent=MOSS_DARK,
    )
    # Flux continuu în capitolul Inginerie.

    # Pagina 14: date și securitate.
    add_page_title(
        document,
        kicker="03 / Inginerie",
        title="Model de date, proprietate și securitate",
        lead="Datele private sunt ancorate în identitatea autentificată; conținutul reutilizabil are o identitate separată, bazată pe conținut.",
        accent=RED,
    )
    add_picture(
        document,
        assets["data"],
        width=5.65,
        alt_text="Modelul de date centrat pe utilizator și cache-urile comune adresate după conținut",
        before=1,
        after=0,
    )
    add_caption(document, "Figura 14. Profilul, istoricul, studiul și clasa sunt izolate per utilizator; cache-urile comune nu conțin rânduri private.")
    add_data_table(
        document,
        ["Control", "Implementare"],
        [
            ("Autentificare", "Supabase Auth emite identitatea verificată; acțiunile o reconfirmă pe server."),
            ("RLS", "Row Level Security: politici Postgres decid ce rânduri poate citi sau modifica utilizatorul."),
            ("Validare", "Zod respinge payload-uri deformate înainte de operații sau persistare."),
            ("Secrete", "Cheile OpenRouter, service-role și semnare rămân exclusiv pe server."),
            ("Evoluție", f"{MIGRATION_COUNT} de migrări SQL secvențiale fac schimbările bazei verificabile și repetabile."),
        ],
        [1900, 7988],
        font_size=8.7,
    )
    add_callout(
        document,
        "Apărare în profunzime",
        "Browserul, serverul și baza verifică identitatea la niveluri diferite. O eroare de interfață nu trebuie să devină automat o scurgere de date.",
        fill=CLAY_PALE,
        accent=RED,
    )
    # Flux continuu din Inginerie în Dovezi pentru a umple pagina.

    # Pagina 15: calitate.
    add_page_title(
        document,
        kicker="04 / Dovezi",
        title="Calitate, accesibilitate și verificare",
        lead="O funcție este considerată terminată numai după compilare, teste relevante, preview publicat și verificare în browser.",
        accent=CLAY,
    )
    add_metric_strip(
        document,
        [
            (str(TEST_FILE_COUNT), "fișiere de test", BLUE),
            ("Vitest", "suită regulată", MOSS),
            ("TypeScript", "poartă de compilare", CLAY),
            ("Vercel", "poartă de preview", MOSS_DARK),
        ],
    )
    add_picture(
        document,
        assets["verification"],
        width=6.20,
        alt_text="Lanțul final de verificare: build, teste, preview și browser",
        before=0,
        after=0,
    )
    add_caption(document, "Figura 15. Fiecare schimbare trece printr-un lanț scurt, repetabil și verificabil.")
    add_data_table(
        document,
        ["Domeniu", "Ce se verifică"],
        [
            ("Teste de domeniu", "Punctare, greșeli, plasare, SRS, articole, profiluri vocale și cache-uri."),
            ("Contracte", "Forma cererilor OpenRouter, chei audio, localizare și invariantele exercițiilor."),
            ("Static", "TypeScript, build de producție, fonturi, paritate i18n și verificări de conținut."),
            ("Interfață", "Desktop și mobil, loading, empty, completed, overflow și erori de consolă."),
            ("Accesibilitate", "Tastatură, focus vizibil, contrast, ținte tactile de 44 px și reduced motion."),
            ("AI live", "Sampling-ul real este opt-in, ca testele normale să fie deterministe și să nu consume credite."),
        ],
        [2000, 7888],
        font_size=8.5,
    )
    add_heading(document, "Performanță și localizare", level=2)
    add_data_table(
        document,
        ["Control", "Regulă"],
        [
            ("Cache", "Identitatea include modelul, limba, nivelul și orice profil care schimbă rezultatul."),
            ("Concurență", "Lucrările AI sunt limitate și deduplicate înainte să suprasolicite serverul."),
            ("Interfață", "Cataloage pentru engleză, română, spaniolă și franceză, cu verificare de paritate."),
            ("Conținut", "Limba studiată este independentă de limba interfeței și se păstrează în profil."),
        ],
        [2100, 7788],
        font_size=8.3,
    )
    add_callout(
        document,
        "Limită declarată",
        "Playwright acoperă pagina publică în Chromium, Firefox și WebKit mobil, inclusiv WCAG AA, tastatură, ținte tactile, zoom, overflow, CSP și erori runtime. Fluxurile autentificate complete și monitorizarea de producție trebuie extinse înainte de scară mare.",
        fill=CLAY_PALE,
        accent=CLAY,
    )
    # Flux continuu în capitolul Dovezi.

    # Pagina 16: operațiuni, confidențialitate și riscuri.
    add_page_title(
        document,
        kicker="04 / Dovezi",
        title="Lansare, confidențialitate și registru de risc",
        lead="Proiectul separă pregătirea pentru concurs de maturitatea necesară unei lansări publice cu minori și date importante.",
        accent=RED,
    )
    add_heading(document, "Flux de lansare", level=2)
    add_data_table(
        document,
        ["Etapă", "Regulă"],
        [
            ("1. Local", "Build sau verificare TypeScript înainte de a consuma minute cloud."),
            ("2. Git", "Commit doar pe ramura de lucru codex/*, niciodată direct în producție."),
            ("3. Preview", "Vercel construiește o versiune izolată; se așteaptă starea READY."),
            ("4. Browser", "Contul demo verifică starea schimbată pe desktop și mobil."),
        ],
        [1650, 8238],
        font_size=8.7,
    )
    add_heading(document, "Controale de date implementate", level=2)
    add_bullets(
        document,
        [
            "Export JSON pentru profil și datele de învățare.",
            "Ștergerea contului și ștergere în cascadă a rândurilor deținute.",
            "Delogarea tuturor dispozitivelor și editarea preferințelor vizibile.",
        ],
        num_id=bullet_num_id,
        size=9.1,
        after=2.1,
    )
    add_data_table(
        document,
        ["Categorie", "Exemple", "Păstrare curentă"],
        [
            ("Profil", "Limbă, examen, nivel și preferințe", "Până la ștergerea contului"),
            ("Învățare", "Răspunsuri, punctaje, feedback și greșeli", "Până la ștergerea contului"),
            ("Voce", "Înregistrări private pentru evaluare", "Acces numai pentru proprietar"),
        ],
        [1800, 4900, 3188],
        font_size=8.1,
    )
    add_data_table(
        document,
        ["Risc", "Impact", "Măsura următoare"],
        [
            ("Politică pentru minori nefinalizată", "Ridicat", "Revizuire juridică și flux explicit de vârstă/consimțământ"),
            ("Recuperare limitată pe planul actual", "Ridicat", "Point-in-time recovery înainte de utilizare importantă"),
            ("Dependență de provideri AI și voce", "Mediu", "Cache, pool, fallback, timeouts și monitorizare"),
            ("Fișiere vocale fără curățare fizică automată", "Mediu", "Job programat pentru obiectele orfane"),
        ],
        [3150, 1200, 5538],
        font_size=8.2,
    )
    add_callout(
        document,
        "Răspuns pentru juriu",
        "Punctul forte nu este afirmația că sistemul nu poate eșua. Este faptul că știm unde poate eșua, limităm impactul și documentăm următoarea îmbunătățire responsabilă.",
        fill=BLUE_PALE,
        accent=BLUE,
    )
    add_heading(document, "Maturitate declarată", level=2)
    add_metric_strip(
        document,
        [
            ("JURIU", "demonstrabil", MOSS),
            ("DATE", "izolate", BLUE),
            ("LANSARE", "preview", CLAY),
            ("PUBLIC", "condiționat", RED),
        ],
    )
    add_data_table(
        document,
        ["Zonă", "Stare pentru juriu", "Înainte de lansarea publică"],
        [
            ("Produs educațional", "Fluxul principal poate fi demonstrat integral.", "Pilot cu elevi și analiză de rezultate."),
            ("Securitate", "Autentificare, RLS și validare la granițe.", "Audit extern și testare sistematică a abuzului."),
            ("Operațiuni", "Build repetabil și preview izolat pe ramură.", "Alerte, recuperare la un moment în timp și runbook."),
            ("Confidențialitate", "Export și ștergere controlată de utilizator.", "Revizuire juridică pentru minori și retenție formală."),
        ],
        [1850, 3900, 4138],
        font_size=7.8,
    )
    finish_page(document)

    # Pagina 17: trasabilitate, roadmap și răspunsuri.
    add_page_title(
        document,
        kicker="04 / Dovezi",
        title="Hartă de dovezi și răspunsuri pentru juriu",
        lead="Afirmațiile importante sunt legate de fișiere verificabile, iar limitele rămân vizibile.",
        accent=BLUE,
    )
    add_data_table(
        document,
        ["Afirmație", "Dovadă principală", "Ce demonstrează"],
        [
            ("Examene", "src/lib/exercises/types.ts; src/lib/exams/registry.ts", "26 coduri, 48 probe, scale și limbi"),
            ("Generare", "src/actions/practice.ts; src/lib/gemini/*; generate.ts", "Prompt, OpenRouter, normalizare și validare"),
            ("Punctare", "validators.ts; aiCheck.ts; aiWritingFeedback.ts", "Scor exact, variante și rubrici"),
            ("Greșeli", "mistakeLog.ts; itemDetails.ts", "Chei stabile, istoric și retry"),
            ("Voce", "src/lib/speech/*; src/lib/listening/*", "Profiluri, fallback și identitate de cache"),
            ("Securitate", "supabase/migrations/*; src/lib/supabase/*", "Tabele, constrângeri și politici RLS"),
            ("Calitate", "vitest.config.ts; playwright.config.ts; tests/e2e/*", "Teste de domeniu, WCAG și trei motoare de browser"),
        ],
        [1500, 4700, 3688],
        font_size=7.7,
    )
    add_heading(document, "Întrebări probabile", level=2)
    qa_rows = [
        (
            "De ce AI dacă punctarea trebuie să fie sigură?",
            "AI produce varietate și judecă limbaj deschis. Itemii obiectivi rămân deterministici, iar orice structură generată trece prin validare.",
        ),
        (
            "Cum este izolată informația elevilor?",
            "Identitatea este verificată în browser și server, iar limita finală este RLS în Postgres pentru fiecare interogare protejată.",
        ),
        (
            "Ce se întâmplă când un provider eșuează?",
            "Cache-urile, retry-ul limitat, timeouts, fallback-urile și stările degradate vizibile păstrează produsul utilizabil.",
        ),
        (
            "Ce nu este încă terminat?",
            "Revizuirea juridică pentru minori, recuperarea mai puternică, curățarea Storage și regresia completă a fluxurilor autentificate.",
        ),
    ]
    add_data_table(
        document,
        ["Întrebare", "Răspuns scurt"],
        qa_rows,
        [3500, 6388],
        font_size=8.2,
    )
    add_callout(
        document,
        "Transparență pentru jurizare",
        "Dovezile descriu implementarea verificabilă din repository. Nu atribuim proiectului capabilități oferite implicit de framework-uri și nu prezentăm drept studiu de utilizatori un test tehnic automat.",
        fill=BLUE_PALE,
        accent=BLUE,
    )
    finish_page(document)

    # Pagina 18: aliniere explicită la baremul oficial.
    add_page_title(
        document,
        kicker="05 / Barem oficial",
        title="Acoperirea criteriilor InfoEducație - 100 de puncte",
        lead="Fiecare capitol are implementare și dovadă repetabilă; punctajul final aparține exclusiv juriului.",
        accent=MOSS,
    )
    add_metric_strip(
        document,
        [
            ("25", "inginerie", MOSS),
            ("20", "funcționalități", CLAY),
            ("20", "UX + design", BLUE),
            ("15", "originalitate", MOSS_DARK),
        ],
    )
    add_metric_strip(
        document,
        [
            ("10", "securitate", RED),
            ("10", "prezentare", CLAY),
            ("100", "total", MOSS),
            ("6", "capitole", BLUE),
        ],
    )
    add_data_table(
        document,
        ["Capitol", "Dovadă verificabilă"],
        [
            (
                "I. Inginerie web și programare - 25",
                f"Arhitectură modulară, algoritmi de punctare/adaptare, {MIGRATION_COUNT} migrări, Git, CI, {TEST_FILE_COUNT} fișiere de test și Playwright în 3 motoare.",
            ),
            (
                "II. Funcționalități și utilitate - 20",
                "26 coduri de examen, 48 probe, Learn, clase, simulări, feedback, PWA, cache și mod offline controlat.",
            ),
            (
                "III. Interacțiune + design - 20",
                "Interfață proprie, responsive, 4 limbi UI, zoom permis, skip link, tastatură, touch 44 px, reduced motion și audit WCAG AA.",
            ),
            (
                "IV. Originalitate - 15",
                "Motor hibrid determinist + AI, greșeala transformată în următoarea acțiune, graf lingvistic și aceeași dovadă reutilizată în Learn, examene și clase.",
            ),
            (
                "V. Securitate - 10",
                f"RLS pe {PUBLIC_TABLE_COUNT} tabele, Zod la granițe, cote fail-closed, CSP/HSTS, roluri explicite, politici multi-tenant și teste de postură.",
            ),
            (
                "VII. Prezentare - 10",
                "Specificație tehnică, capturi reale, hartă de dovezi, cont demo, cazuri de utilizare și limite declarate fără afirmații fabricate.",
            ),
        ],
        [3200, 6688],
        font_size=7.45,
    )
    add_heading(document, "Contribuție proprie versus tehnologii externe", level=2, compact=True)
    add_data_table(
        document,
        ["Categorie", "Delimitare"],
        [
            (
                "Concepție și cod propriu",
                "Modelarea probelor, schemele și migrările, algoritmii de punctare/adaptare, designul UI, fluxurile elev-profesor, integrarea providerilor, testele și documentația.",
            ),
            (
                "Tehnologii externe",
                "Next.js, React, Tailwind, Supabase, OpenRouter, Azure și Vercel furnizează runtime, infrastructură sau modele; funcțiile lor implicite nu sunt revendicate drept contribuție proprie.",
            ),
            (
                "Controlul rezultatului",
                "Conținutul AI nu intră direct în produs: codul propriu normalizează, validează, punctează, limitează, memorează și degradează controlat fiecare flux.",
            ),
        ],
        [2600, 7288],
        font_size=7.6,
    )
    add_callout(
        document,
        "Ținta 100/100",
        "Repository-ul și dosarul acoperă toate criteriile tehnice observabile. Un pilot real cu elevi, evaluarea demonstrației și aprecierea originalității sunt dovezi umane; nu pot fi înlocuite onest printr-un test automat.",
        fill=MOSS_PALE,
        accent=MOSS,
    )
    finish_page(document)

    # Pagina 19: copertă finală.
    back_section = document.add_section(WD_SECTION.NEW_PAGE)
    configure_section(back_section, cover=True)
    back_section.header.is_linked_to_previous = False
    back_section.footer.is_linked_to_previous = False
    clear_story(back_section.header)
    clear_story(back_section.footer)
    add_picture(
        document,
        assets["back_cover"],
        width=7.75,
        alt_text="Coperta finală cu datele aplicației Nexas Work și codul QR verificat",
        before=0,
        after=0,
    )

    settings = document.settings._element
    do_not_compress = settings.find(qn("w:doNotAutoCompressPictures"))
    if do_not_compress is None:
        do_not_compress = OxmlElement("w:doNotAutoCompressPictures")
        settings.append(do_not_compress)
    do_not_compress.set(qn("w:val"), "true")

    OUTPUT_DOCX.parent.mkdir(parents=True, exist_ok=True)
    document.save(OUTPUT_DOCX)
    return OUTPUT_DOCX


def main() -> None:
    assets = prepare_assets()
    output = build_compact_romanian_document(assets)
    print(output)


if __name__ == "__main__":
    main()
