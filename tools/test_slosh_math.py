import math

# Let's verify the jar inner bounds
# Width 64, Height 100
# Center x = 32
# Left peak x = 21, Right peak x = 43
# Let's print out slosh height across frames

for f in range(6):
    phase = 2.0 * math.pi * f / 6.0
    tilt = math.sin(phase) # -1 (left surge) to +1 (right surge)
    print(f"Frame {f}: tilt={tilt:+.2f}")
    for x in [16, 21, 32, 43, 48]:
        # Slosh surface formula
        # x_rel from -1 (left) to +1 (right)
        x_rel = (x - 32.0) / 16.0
        # When tilt > 0, right is higher (smaller y), left is lower (larger y)
        # Base y = 56
        y_surf = 56.0 - (tilt * x_rel * 12.0)
        print(f"  x={x:2d}: y={y_surf:.1f}", end="")
    print()
