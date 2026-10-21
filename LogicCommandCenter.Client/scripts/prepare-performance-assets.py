"""Regenerate the portrait sizes and self-hosted Inter subsets (Pillow required)."""
from pathlib import Path
import re
import urllib.request
from PIL import Image, ImageOps

client = Path(__file__).resolve().parents[1]
assets = client / 'src/assets'
portrait = ImageOps.exif_transpose(Image.open(client / 'public/oleksandr-vinichenko-portrait.jpg'))
for size in (144, 288, 432):
    ImageOps.fit(portrait, (size, size), method=Image.Resampling.LANCZOS).save(
        assets / f'profile-{size}.webp', quality=84, method=6)

fonts = assets / 'fonts'
fonts.mkdir(exist_ok=True)
request = urllib.request.Request(
    'https://fonts.googleapis.com/css2?family=Inter:wght@300..700&display=optional',
    headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'})
css = urllib.request.urlopen(request, timeout=30).read().decode()
rules = []
for subset, rule in re.findall(r'/\* ([\w-]+) \*/\s*(@font-face\s*\{[^}]+\})', css):
    if subset not in ('latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'):
        continue
    url = re.search(r'url\(([^)]+)\)', rule)[1]
    name = f'inter-{subset}.woff2'
    (fonts / name).write_bytes(urllib.request.urlopen(url, timeout=30).read())
    rules.append(rule.replace(url, f'../assets/fonts/{name}'))
assert len(rules) == 4, 'Missing font subset; leave existing CSS untouched.'
(client / 'src/styles/fonts.css').write_text('\n\n'.join(rules) + '\n', encoding='utf-8')
(fonts / 'OFL.txt').write_bytes(urllib.request.urlopen(
    'https://raw.githubusercontent.com/rsms/inter/master/LICENSE.txt', timeout=30).read())
print('Generated responsive portraits and four Inter variable WOFF2 subsets.')
