import base64
import re

with open("Group 153.svg", "r") as f:
    content = f.read()

# Find all base64 images
matches = re.findall(r"data:image/png;base64,([^\"']+)", content)
if matches:
    print(f"Found {len(matches)} images")
    for i, match in enumerate(matches):
        with open(f"extracted_{i}.png", "wb") as f_out:
            f_out.write(base64.b64decode(match))
        print(f"Saved extracted_{i}.png")
else:
    print("No images found")
