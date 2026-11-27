import base64
import json
from pathlib import Path

root = Path(__file__).resolve().parent
names = (
    'cover', 'sheet', 'send_zoom', 'missing', 'missing_focus',
    'success', 'colors', 'search', 'overview', 'route', 'open_card',
    'risk', 'refresh', 'remesa', 'cancel', 'brand', 'form_title', 'form_contact',
)
images = {
    name: 'data:image/jpeg;base64,' + base64.b64encode(
        (root / 'assets' / (name + '.jpg')).read_bytes()
    ).decode('ascii')
    for name in names
}
template = (root / 'cross-web.html').read_text(encoding='utf-8')
for token, source in {
    '__EMBEDDED_IMAGES__': json.dumps(images, separators=(',', ':')),
    '__BOOK_CSS__': (root / 'cross-simulator.css').read_text(encoding='utf-8'),
    '__BOOK_SCRIPT__': (root / 'cross-simulator.js').read_text(encoding='utf-8'),
}.items():
    assert template.count(token) == 1
    template = template.replace(token, source)
template = template.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<meta name="robots" content="noindex, nofollow">', 1)
output = root.parent / 'dist' / 'index.html'
output.parent.mkdir(exist_ok=True)
output.write_text(template, encoding='utf-8')
print(f'{output.name}: {output.stat().st_size:,} bytes, {len(images)} embedded images.')
