from pathlib import Path

from PIL import Image, ImageDraw

root = Path(__file__).resolve().parents[2]
out = root / 'output/robot-acting'
bank = Image.open(out / 'bank.png').convert('RGBA')
assert bank.size == (2400, 2040)
frames = [bank.crop((i % 10 * 240, i // 10 * 255, i % 10 * 240 + 240, i // 10 * 255 + 255)) for i in range(80)]
ids = [0, 2, 3, 7, 12, 17, 22, 27, 35, 39, 43, 47, 51, 55, 59, 60, 64, 65, 72, 74]
sheet = Image.new('RGB', (1200, 1104), '#fff3de')
labels = ImageDraw.Draw(sheet)
for j, i in enumerate(ids):
    x, y = j % 5 * 240, j // 5 * 276
    sheet.paste(frames[i], (x, y), frames[i])
    labels.text((x + 8, y + 250), str(i), fill='#402617')
sheet.save(out / 'contact.jpg', quality=93)
for i, frame in enumerate(frames):
    left, top, right, bottom = frame.getbbox()
    assert 0 < left < right < 240 and 0 < top < bottom < 255, i
    assert frame.crop((69, 234, 172, 238)).tobytes() == frames[0].crop((69, 234, 172, 238)).tobytes(), i

dest = root / 'anim/mode-mascots/quick-robot-acting.webp'
bank = bank.resize((1600, 1360), Image.Resampling.LANCZOS)
bank.save(dest, quality=86, alpha_quality=100, method=6)
print(f'{dest.name} {dest.stat().st_size:,} bytes, {len(frames)} registered poses')
