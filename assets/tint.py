from PIL import Image

# Load the base image
img = Image.open('coin_base.png').convert('RGBA')

# Create a new image for the tinted version
tinted = Image.new('RGBA', img.size)

target_color = (0, 179, 76) # #00B34C

# Process pixels
for y in range(img.height):
    for x in range(img.width):
        r, g, b, a = img.getpixel((x, y))
        if a > 0:
            # We map the grayscale value to the target color. 
            # Grayscale is basically the brightness. We can just multiply.
            # Assuming the image is mostly light/dark gray:
            gray = (r + g + b) / 3.0 / 255.0
            
            # Simple tinting: blend the target color based on gray value
            # Let's just multiply the gray value with the target color
            new_r = int(target_color[0] * gray)
            new_g = int(target_color[1] * gray)
            new_b = int(target_color[2] * gray)
            
            # Or even better: use the target color as base, but preserve brightness
            # For a punchy green, let's mix the target color with the pixel
            # If the pixel is very dark, keep it dark. If very light, keep it light.
            new_r = int(r * (target_color[0] / 255.0))
            new_g = int(g * (target_color[1] / 255.0))
            new_b = int(b * (target_color[2] / 255.0))
            
            # Actually, to make it pop, let's use screen/multiply logic or just colorize
            # Since target color is #00B34C, let's do a strong colorize.
            new_r = int(r * 0.2 + target_color[0] * 0.8 * (r/255.0))
            new_g = int(g * 0.2 + target_color[1] * 0.8 * (g/255.0))
            new_b = int(b * 0.2 + target_color[2] * 0.8 * (b/255.0))
            
            tinted.putpixel((x, y), (new_r, new_g, new_b, a))
        else:
            tinted.putpixel((x, y), (0, 0, 0, 0))

tinted.save('Group_153.png')
print("Tinted image saved as Group_153.png")
