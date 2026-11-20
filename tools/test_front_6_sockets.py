from PIL import Image

front = Image.open("/Users/mathewbudnik/daily-lab/assets/dose/front.png")
# Socket template: crop socket 1 at (99-14, 222-14, 99+14, 222+14) = (85, 208, 113, 236)
sock_bezel = front.crop((85, 208, 113, 236))

# Let's paste socket 4 at center (174, 222) -> top-left (160, 208)
# and socket 5 at center (198, 222) -> top-left (184, 208)
front_6 = front.copy()
front_6.paste(sock_bezel, (160, 208))
front_6.paste(sock_bezel, (184, 208))

# Crop the full row of 6 sockets: x=55..215, y=200..245
row_6 = front_6.crop((55, 200, 215, 245))
row_6.save("/tmp/front_6_sockets_preview.png")
print("Saved /tmp/front_6_sockets_preview.png, size =", row_6.size)
