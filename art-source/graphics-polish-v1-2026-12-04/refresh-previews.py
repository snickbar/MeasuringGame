from pathlib import Path
from PIL import Image
root=Path(__file__).resolve().parents[2]
# Run scripts/build-home-previews-browser.cjs for these scenes first.
for scene in ['penguin','lighthouse','cactus']:
    source=root/'output/home-preview-captures'/(scene+'.png')
    target=root/'anim/home-art/home-thumbs'/(scene+'.webp')
    Image.open(source).resize((600,1296),Image.Resampling.LANCZOS).save(target,quality=95,method=6)
