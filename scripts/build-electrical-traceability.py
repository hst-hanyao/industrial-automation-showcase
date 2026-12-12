"""Build the public case and gallery from the local, desensitized drawing PDF.

Run with Python, Pillow, pypdf, pypdfium2 and reportlab installed:
    python scripts/build-electrical-traceability.py <local-desensitized.pdf>
On systems without Microsoft YaHei, pass --font with a Chinese TrueType font.
The original PDF and the intermediate graphics-only PDF stay outside the site.
"""

import argparse
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFont
from pypdf import PdfReader, PdfWriter
import pypdfium2
from reportlab.pdfgen import canvas
from reportlab.lib.utils import ImageReader


WIDTH, HEIGHT = 1080, 580
GALLERY_SIZE = (1440, 900)
INK = '#173240'
MUTED = '#4A6471'
ACCENT = '#006E75'
BORDER = '#C9DBDF'
FAINT = '#EFF6F7'
PAPER = '#FFFFFF'
TRACE_PAGES = (19, 32, 15)
GALLERY_PAGES = (
    (1, 'cabinet-layout', '电气柜布置'),
    (2, 'main-power', '主回路与分支'),
    (3, 'control-power', '控制电源分配'),
    (5, 'drive-circuit', '驱动器与电机接线'),
    (9, 'plc-overview', 'PLC 接线总览'),
    (14, 'serial-bus', 'RS-485 接线'),
    (17, 'remote-io', '现场 I/O 接线'),
    (20, 'field-connectors', '现场连接器'),
    (31, 'terminal-strip', '端子排分组'),
)


def graphics_only(source, page_numbers):
    reader = PdfReader(source)
    if len(reader.pages) != 38:
        raise ValueError('Expected the 38-page drawing set used to locate the excerpts.')

    writer = PdfWriter()
    for page_number in page_numbers:
        page = writer.add_page(reader.pages[page_number - 1], excluded_keys=(
            '/Annots', '/AA', '/Metadata', '/PieceInfo',
        ))
        if page.rotation:
            raise ValueError(f'Page {page_number} has a changed orientation.')
        resources = page['/Resources']
        if '/XObject' in resources:
            if any(obj.get_object().get('/Subtype') != '/Image' for obj in resources['/XObject'].values()):
                raise ValueError(f'Unexpected embedded object on source page {page_number}.')
            del resources['/XObject']

        stream = page.get_contents()
        kept = []
        in_text = False
        for operands, operator in stream.operations:
            if operator == b'BT':
                in_text = True
            elif operator == b'ET':
                in_text = False
            elif in_text:
                if operator not in (b'Tf', b'Td', b'Tj', b'Tz'):
                    raise ValueError(f'Unexpected text operation on source page {page_number}.')
            elif operator == b'Do':
                # Equipment illustrations may contain labels or logos baked into bitmaps.
                continue
            else:
                if operator in (b'Tj', b'TJ', b"'", b'"', b'INLINE IMAGE'):
                    raise ValueError(f'Unexpected text or image on source page {page_number}.')
                kept.append((operands, operator))
        if in_text:
            raise ValueError(f'Unclosed text block on source page {page_number}.')
        stream.operations = kept
        page.replace_contents(stream)

    buffer = BytesIO()
    writer.write(buffer)
    if any(page.extract_text().strip() for page in PdfReader(buffer).pages):
        raise ValueError('Text remains in the intermediate drawing.')
    return pypdfium2.PdfDocument(buffer.getvalue())


def make_sheet(title, footer, font_path):
    sheet = Image.new('RGB', (WIDTH, HEIGHT), PAPER)
    draw = ImageDraw.Draw(sheet)
    header = ImageFont.truetype(font_path, 42)
    body = ImageFont.truetype(font_path, 34)
    draw.rectangle((0, 0, WIDTH, 94), fill=FAINT)
    draw.text((36, 47), title, fill=INK, font=header, anchor='lm')
    draw.line((36, 502, WIDTH - 36, 502), fill=BORDER, width=2)
    draw.text((36, 541), footer, fill=MUTED, font=body, anchor='lm')
    return sheet, draw, body


def paste_excerpt(sheet, page, crop, origin, scale):
    x0, y0, x1, y1 = crop
    width, height = page.get_size()
    bitmap = page.render(scale=scale, crop=(x0, height - y1, width - x1, y0))
    try:
        sheet.paste(bitmap.to_pil(), origin)
    finally:
        bitmap.close()
    return lambda x, y: (round(origin[0] + (x - x0) * scale), round(origin[1] + (y - y0) * scale))


def mark(draw, xy, radius=13):
    x, y = xy
    draw.ellipse((x - radius, y - radius, x + radius, y + radius), outline=ACCENT, width=4)


def connector_sheet(page, font_path):
    sheet, draw, font = make_sheet('连接器公母头与针脚', '配对的公头、母头分别标注针脚和接线。', font_path)
    paste_excerpt(sheet, page, (246, 177, 431, 374), (36, 157), 1.55)
    draw.line((344, 126, 344, 464), fill=BORDER, width=2)
    draw.text((36, 450), '原图局部', fill=MUTED, font=font, anchor='lm')
    draw.text((382, 149), 'X2 配对示意', fill=INK, font=font, anchor='lm')

    # The socket is open toward the male pin. The dotted gap denotes mating.
    draw.rounded_rectangle((542, 227, 657, 337), 12, fill=FAINT, outline=ACCENT, width=3)
    draw.rounded_rectangle((751, 227, 862, 337), 12, fill=FAINT, outline=ACCENT, width=3)
    draw.line((384, 282, 574, 282), fill=ACCENT, width=5)
    draw.line((574, 266, 645, 266), fill=INK, width=5)
    draw.line((574, 298, 645, 298), fill=INK, width=5)
    draw.line((574, 266, 574, 298), fill=INK, width=5)
    for x in range(666, 731, 16):
        draw.line((x, 282, x + 7, 282), fill=MUTED, width=3)
    draw.line((731, 282, 821, 282), fill=INK, width=7)
    draw.line((821, 282, 1042, 282), fill=ACCENT, width=5)
    draw.text((472, 226), 'W-001', fill=ACCENT, font=font, anchor='mm')
    draw.text((957, 226), 'W-002', fill=ACCENT, font=font, anchor='mm')
    draw.text((600, 392), '母头 1 号位', fill=INK, font=font, anchor='mm')
    draw.text((807, 392), '公头 1 针', fill=INK, font=font, anchor='mm')
    return sheet


def terminal_sheet(page, font_path):
    sheet, draw, font = make_sheet('端子排 X1:03', '同一个端子点位可反查现场侧和柜内侧的导线。', font_path)
    position = paste_excerpt(sheet, page, (286, 302, 416, 447), (381, 118), 2.45)
    x, y = position(351.5, 375)
    mark(draw, (x, y))
    draw.line(((295, 189), (x - 27, 189), (x - 3, 207)), fill=ACCENT, width=3)
    draw.line(((x + 3, 388), (x + 28, 411), (749, 411)), fill=ACCENT, width=3)
    draw.text((36, 173), 'W-002', fill=ACCENT, font=font, anchor='lm')
    draw.text((36, 225), '现场侧', fill=INK, font=font, anchor='lm')
    draw.text((1044, 396), 'W-003', fill=ACCENT, font=font, anchor='rm')
    draw.text((1044, 448), '柜内侧', fill=INK, font=font, anchor='rm')
    draw.line((x + 14, y, 745, y), fill=ACCENT, width=3)
    draw.text((773, y), 'X1:03', fill=INK, font=font, anchor='lm')
    return sheet


def plc_sheet(page, font_path):
    sheet, draw, font = make_sheet('PLC 输入通道', '从通道号反查线号，再追到图纸另一端。', font_path)
    position = paste_excerpt(sheet, page, (315, 461, 500, 584), (405, 167), 2.45)
    x, y = position(408, 490)
    mark(draw, (x, y))
    draw.line(((x, y - 14), (x, 142), (764, 142)), fill=ACCENT, width=3)
    draw.text((797, 142), 'DI-01', fill=INK, font=font, anchor='lm')
    draw.line(((x - 4, 397), (x - 37, 434), (374, 434)), fill=ACCENT, width=3)
    draw.text((344, 434), 'W-003', fill=ACCENT, font=font, anchor='rm')
    draw.text((36, 215), '示例信号', fill=MUTED, font=font, anchor='lm')
    draw.text((36, 267), '传感器 A 到位', fill=INK, font=font, anchor='lm')
    return sheet


def gallery_sheet(page, title, font_path):
    # Clip the title block and outer frame before finding the drawing bounds.
    bitmap = page.render(scale=2, crop=(24, 57, 24, 23))
    try:
        drawing = bitmap.to_pil().convert('RGB')
    finally:
        bitmap.close()
    bounds = ImageChops.invert(drawing).getbbox()
    if bounds is None:
        raise ValueError(f'Empty drawing for {title}.')

    figure = drawing.crop(bounds)
    width, height = GALLERY_SIZE
    figure.thumbnail((width - 88, height - 150), Image.Resampling.LANCZOS)
    sheet = Image.new('RGB', GALLERY_SIZE, PAPER)
    sheet.paste(figure, ((width - figure.width) // 2, 104 + (height - 134 - figure.height) // 2))
    draw = ImageDraw.Draw(sheet)
    draw.rectangle((0, 0, width, 94), fill=FAINT)
    draw.text((42, 47), title, fill=INK, font=ImageFont.truetype(font_path, 46), anchor='lm')
    return sheet


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('--font', type=Path, default=Path('C:/Windows/Fonts/msyh.ttc'))
    args = parser.parse_args()
    if not args.font.is_file():
        parser.error('Supply a Chinese TrueType font with --font.')

    page_numbers = TRACE_PAGES + tuple(number for number, _, _ in GALLERY_PAGES)
    with graphics_only(args.source, page_numbers) as sanitized:
        figures = (
            ('connector', connector_sheet(sanitized[0], args.font)),
            ('terminal', terminal_sheet(sanitized[1], args.font)),
            ('plc-input', plc_sheet(sanitized[2], args.font)),
        )
        gallery = tuple(
            (name, gallery_sheet(sanitized[index], title, args.font))
            for index, (_, name, title) in enumerate(GALLERY_PAGES, start=len(TRACE_PAGES))
        )

    output = Path(__file__).resolve().parents[1] / 'public' / 'electrical' / 'traceability'
    output.mkdir(parents=True, exist_ok=True)
    pdf = canvas.Canvas(str(output / 'wiring-traceability.pdf'), pagesize=(WIDTH, HEIGHT), invariant=True)
    pdf.setTitle('Wiring traceability - drawing excerpts')
    for filename, figure in (*figures, *gallery):
        figure.save(output / f'{filename}.png', optimize=True)
        pdf.setPageSize(figure.size)
        pdf.drawImage(ImageReader(figure), 0, 0, *figure.size)
        pdf.showPage()
    pdf.save()


if __name__ == '__main__':
    main()
