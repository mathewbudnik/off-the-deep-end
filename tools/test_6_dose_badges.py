import math
from PIL import Image, ImageDraw

W, H = 26, 26
CX, CY = 12.5, 12.5
RADIUS = 11.2 # Full circular disc filling socket

def make_badge(bg_center, bg_edge):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    px = im.load()
    for y in range(H):
        for x in range(W):
            d = math.hypot(x - CX, y - CY)
            if d <= RADIUS:
                t = d / RADIUS
                if d >= RADIUS - 1.0:
                    # Dark bezel rim to seat into socket
                    px[x, y] = (16, 20, 26, 255)
                else:
                    # Rich radial field
                    r = int(bg_center[0] * (1 - t*0.4) + bg_edge[0] * (t*0.4))
                    g = int(bg_center[1] * (1 - t*0.4) + bg_edge[1] * (t*0.4))
                    b = int(bg_center[2] * (1 - t*0.4) + bg_edge[2] * (t*0.4))
                    px[x, y] = (r, g, b, 255)
    return im

print("Badge helper defined.")
