import pandas as pd
import matplotlib.pyplot as plt
from pathlib import Path

# Directory containing CSV files
base_dir = Path(__file__).resolve().parent
data_dir = base_dir / "PixelCounts"

years = []
tree_areas = []

# Loop through each year
for year in range(2016, 2026):

    file = data_dir / f"DynamicWorld_Pixel_Counts_{year}.csv"

    # Read CSV
    df = pd.read_csv(file)

    # Extract tree pixel count
    tree_pixels = df.loc[df["class_id"] == 1, "pixel_count"].sum()

    # Convert pixels to square kilometers
    tree_area = tree_pixels * 0.0001

    # Store results
    years.append(year)
    tree_areas.append(tree_area)

# Create line graph
plt.figure(figsize=(12, 6))

plt.plot(years, tree_areas, color="#397D49",
         marker="o", linewidth=2)

plt.xlabel("Year")
plt.ylabel("Tree Cover (km²)")
plt.title("Change in Tree Cover (2016–2025)")
plt.xticks(years)
plt.grid(True, alpha=0.3)

plt.tight_layout()
plt.savefig("Tree_Cover_2016_2025.png", dpi=300)
plt.show()