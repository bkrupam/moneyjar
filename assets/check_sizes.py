from PIL import Image

for i in range(5):
    img = Image.open(f"extracted_{i}.png")
    print(f"extracted_{i}.png: {img.size}, mode: {img.mode}")
