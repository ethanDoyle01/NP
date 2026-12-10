// Load AOI
var aoi = ee.FeatureCollection('projects/artful-line-516402-i2/assets/NP_AOI');

// Set date range
var startDate = '2025-01-01';
var endDate = '2025-12-31';

// Get year from start date
var year = startDate.slice(0, 4);

// Set cloud filtering parameters
var clearThreshold = 0.60;
var minClearPercentage = 95;

// Load Cloud Score+
var csPlus = ee.ImageCollection('GOOGLE/CLOUD_SCORE_PLUS/V1/S2_HARMONIZED');

// Load Sentinel-2 imagery
var s2Col = ee.ImageCollection('COPERNICUS/S2_HARMONIZED')
  .filterBounds(aoi)
  .filterDate(startDate, endDate)
  .linkCollection(csPlus, ['cs_cdf']);

print('Total Sentinel-2 images:', s2Col.size());

// Calculate clear pixel percentage within AOI
var s2Col = s2Col.map(function(image) {

  var clear = image.select('cs_cdf')
    .gte(clearThreshold)
    .unmask(0)
    .multiply(100);

  var region = aoi.geometry()
    .intersection(image.geometry(), ee.ErrorMargin(1));

  var clearPercentage = clear.reduceRegion({
    reducer: ee.Reducer.mean(),
    geometry: region,
    scale: 60,
    maxPixels: 1e10,
    tileScale: 4
  }).get('cs_cdf');

  return image.set(
    'AOI_CLEAR_PERCENTAGE', clearPercentage
  );
});

// Filter images based on clear pixel percentage
var s2Col = s2Col
  .filter(ee.Filter.gte(
    'AOI_CLEAR_PERCENTAGE', minClearPercentage
  ))
  .sort('system:time_start');

print('Matching Sentinel-2 images:', s2Col.size());

// Calculate NDVI and mask remaining clouds
var ndviCol = s2Col.map(function(image) {

  var clearMask = image.select('cs_cdf')
    .gte(clearThreshold);

  var ndvi = image.normalizedDifference(['B8', 'B4'])
    .rename('NDVI')
    .updateMask(clearMask);

  return image.addBands(ndvi);
});

// Create annual median NDVI composite
var medianNDVI = ndviCol.select('NDVI')
  .median()
  .clipToCollection(aoi)
  .toFloat();

// Display annual NDVI composite
Map.centerObject(aoi, 9);

Map.addLayer(medianNDVI, {
  min: -0.2,
  max: 0.9,
  palette: [
    'blue',
    'white',
    'yellow',
    'green',
    'darkgreen'
  ]
}, 'Median NDVI ' + year);

// Assign NoData value to missing pixels
var exportNDVI = medianNDVI.unmask(-9999, false);

// Export annual NDVI composite as GeoTIFF
Export.image.toDrive({
  image: exportNDVI,
  description: 'NovoProgresso_NDVI_' + year,
  folder: 'NDVI',
  fileNamePrefix: 'NovoProgresso_NDVI_' + year,
  region: aoi.geometry(),
  scale: 10,
  crs: 'EPSG:32721',
  maxPixels: 1e13,
  fileFormat: 'GeoTIFF',
  formatOptions: {
    noData: -9999
  }
});