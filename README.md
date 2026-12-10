# NP: Land Cover Change in Novo Progresso, Brazil

This project looks at land cover and vegetation change in an area of interest (AOI) around Novo Progresso, Pará, Brazil, from 2016 to 2025. It has two parts:

1. **Google Earth Engine scripts** (JavaScript) that build yearly composites from satellite imagery and export statistics and rasters to Google Drive.
2. **Python scripts** that turn the exported CSV files into charts.

## Repository structure

```
NP/
├── Google Earth Engine Scripts/
│   ├── Dynamic_World.js
│   ├── Dynamic_World_Tree_Loss.js
│   └── NDVI.js
├── Python Scripts/
│   ├── Dynamic_World_Pie_Chart.py
│   └── Tree_Cover_Graph.py
└── README.md
```

## Data sources

| Dataset | Earth Engine ID | Used for |
|---|---|---|
| Dynamic World V1 | `GOOGLE/DYNAMICWORLD/V1` | 10 m land cover classes |
| Sentinel-2 | `COPERNICUS/S2_HARMONIZED` | Red (B4) and near-infrared (B8) bands for NDVI |
| Cloud Score+ | `GOOGLE/CLOUD_SCORE_PLUS/V1/S2_HARMONIZED` | Cloud masking of Sentinel-2 images |
| NP_AOI | `projects/<your-project>/assets/NP_AOI` | Study area boundary (uploaded asset, NP_AOI shapefile) |

Dynamic World classes used throughout the project:

| ID | Class | Color |
|---|---|---|
| 0 | Water | `#419BDF` |
| 1 | Trees | `#397D49` |
| 2 | Grass | `#88B053` |
| 3 | Flooded vegetation | `#7A87C6` |
| 4 | Crops | `#E49635` |
| 5 | Shrub and scrub | `#DFC35A` |
| 6 | Built | `#C4281B` |
| 7 | Bare | `#A59B8F` |
| 8 | Snow and ice | `#B39FE1` |

---

## Google Earth Engine Scripts

These scripts are run in the [Earth Engine Code Editor](https://code.earthengine.google.com/). Each one loads the `NP_AOI` asset, displays its result on the map, and creates an export task in the **Tasks** tab that must be started by hand.

### `Dynamic_World.js`

Builds a one-year Dynamic World land cover map for the AOI and counts how many pixels fall in each class.

- Loads all Dynamic World images over the AOI for the chosen date range (`startDate` / `endDate`, set to 2016 by default). A full year is used so that frequent cloud cover in the region does not leave gaps.
- Takes the **mode** (most frequent class) of the `label` band at each pixel to make a single composite, clipped to the AOI.
- Displays the composite with the standard Dynamic World palette, plus an optional AOI outline layer.
- Counts pixels per class at 10 m resolution and builds a table with one row for each of the 9 classes (a class absent from the AOI gets a count of 0).
- **Output:** a CSV exported to Google Drive with the columns `class_id`, `class_name`, `pixel_count`.

To produce a time series, change the dates and re-run for each year from 2016 to 2025, naming each export `DynamicWorld_Pixel_Counts_<year>` so the Python scripts can find it.

### `Dynamic_World_Tree_Loss.js`

Follows the same formula as `Dynamic_World.js`, and then answers the question: **What did the land that was forest in 2016 become by 2025?**

- Builds a 2025 Dynamic World mode composite.
- Masks to pixels that were class 1 (Trees) in 2016 and calculates each pixel's area in km².
- Sums that area grouped by the pixel's 2025 class, so the result shows how much 2016 forest is still trees and how much has turned into grass, crops, bare ground and so on.
- **Outputs:**
  - The 2016 pixel-count CSV (same as `Dynamic_World.js`).
  - `2016_to_2025_TreeLoss_Pixels.csv` with the columns `class25` (2025 class ID), `class_name`, and `km2` (area of 2016 forest now in that class).

### `NDVI.js`

Creates a cloud-free annual median NDVI (Normalized Difference Vegetation Index) image for the AOI from Sentinel-2.

- Loads Sentinel-2 Harmonized images for the date range (2025 by default) and links each one to its Cloud Score+ `cs_cdf` band.
- For each image, calculates the percentage of the AOI that is clear (`cs_cdf` ≥ `clearThreshold`, default 0.60) and keeps only images with at least `minClearPercentage` (default 95%) clear coverage.
- Computes NDVI as `(B8 − B4) / (B8 + B4)` and masks any remaining cloudy pixels.
- Takes the per-pixel **median** NDVI across all kept images and clips it to the AOI.
- Displays the result with a blue → white → yellow → green → dark green palette (range −0.2 to 0.9).
- **Output:** a GeoTIFF exported to the `NDVI` folder in Google Drive, named `NovoProgresso_NDVI_<year>`, at 10 m resolution in UTM zone 21S (`EPSG:32721`), with NoData set to `-9999`.

---

## Python Scripts

Both scripts need `pandas` and `matplotlib`: Install them using conda or pip

```bash
pip install pandas matplotlib
```
or
```bash
conda install pandas matplotlib
```

They expect the pixel-count CSVs from the Earth Engine scripts to be downloaded from Google Drive into a `PixelCounts/` folder named `DynamicWorld_Pixel_Counts_2016.csv` … `DynamicWorld_Pixel_Counts_2025.csv`.

### `Dynamic_World_Pie_Chart.py`

Makes a pie chart of land cover in the AOI for a single year (2025 by default).

- Reads `PixelCounts/DynamicWorld_Pixel_Counts_<year>.csv`.
- Converts pixel counts to area: each 10 m × 10 m pixel is 0.0001 km².
- Colors each slice with the Dynamic World palette, shows percentage labels only on slices of 10% or more, and adds a legend listing every class with its area in km².
- **Output:** `DynamicWorld_Pie_<year>.png` (300 dpi).

To chart a different year, change the CSV file name, the title and the output file name.

### `Tree_Cover_Graph.py`

Makes a line graph of tree cover area in the AOI for every year from 2016 to 2025.

- Reads `PixelCounts/DynamicWorld_Pixel_Counts_<year>.csv` for each year from the `PixelCounts/` folder next to the script.
- Takes the pixel count for class 1 (Trees) and converts it to km² (× 0.0001).
- Plots tree cover (km²) against year with the Dynamic World tree color.
- **Output:** `Tree_Cover_2016_2025.png` (300 dpi).

All ten CSV files must be present, or the script must be modified.

---

## Workflow

1. Upload the AOI boundary to Earth Engine as an asset named `NP_AOI`, and update the asset path at the top of each `.js` script to match your project.
2. Run `Dynamic_World.js` once per year (2016–2025), exporting each year's pixel counts.
3. Run `Dynamic_World_Tree_Loss.js` to get the 2016 → 2025 forest conversion table.
4. Run `NDVI.js` for each year you want an NDVI map of.
5. Download the pixel-count CSVs from Google Drive into `Python Scripts/PixelCounts/`.
6. Run `Tree_Cover_Graph.py` and `Dynamic_World_Pie_Chart.py` from the `Python Scripts` folder to make the charts.
