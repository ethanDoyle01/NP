import pandas as pd
import matplotlib.pyplot as plt

# Read CSV
df = pd.read_csv("PixelCounts/DynamicWorld_Pixel_Counts_2025.csv")

# Calculate area in square kilometers
df["area_km2"] = df["pixel_count"] * 0.0001

# Format class names
df["class_name"] = df["class_name"].str.replace("_", " ").str.title()

# Dynamic World colors
colors = [
    "#419BDF",  # Water
    "#397D49",  # Trees
    "#88B053",  # Grass
    "#7A87C6",  # Flooded vegetation
    "#E49635",  # Crops
    "#DFC35A",  # Shrub and scrub
    "#C4281B",  # Built
    "#A59B8F",  # Bare
    "#B39FE1"   # Snow and ice
]

# Create pie chart
plt.figure(figsize=(12, 8))

plt.pie(
    df["area_km2"],
    colors=df["class_id"].map(dict(enumerate(colors))),
    autopct=lambda p: f"{p:.1f}%" if p >= 10 else "",
    startangle=90,
    wedgeprops={"edgecolor": "black"}
)

# Create legend with area for each class
labels = [
    f"{name}: {area:,.2f} km²"
    for name, area in zip(df["class_name"], df["area_km2"])
]

plt.legend(labels, loc="center left", bbox_to_anchor=(1, 0.5))
plt.title("Dynamic World Land Cover Distribution - 2025")
plt.tight_layout()
plt.savefig("DynamicWorld_Pie_2025.png", dpi=300, bbox_inches="tight")
# plt.show()