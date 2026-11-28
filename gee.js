// Load AOI
var aoi = ee.FeatureCollection('projects/novoprogresso-515918/assets/NP_AOI');

// Set date range to load images
// A range is used to ensure there are no gaps, due to frequent cloud cover in Brazil
var startDate = '2016-01-01';
var endDate = '2016-12-30'; 

var dwCol = ee.ImageCollection('GOOGLE/DYNAMICWORLD/V1')
  .filterBounds(aoi)
  .filterDate(startDate, endDate);

print('Matching Dynamic World images:', dwCol.size());

// Take the most frequent class per pixel (automatically ignores cloud holes)
var dwImage = dwCol
  .select('label')
  .mode()
  .clip(aoi);

var dwVisParams = {
  min: 0,
  max: 8,
  palette: [
    '#419BDF', // 0: water
    '#397D49', // 1: trees
    '#88B053', // 2: grass
    '#7A87C6', // 3: flooded_vegetation
    '#E49635', // 4: crops
    '#DFC35A', // 5: shrub_and_scrub
    '#C4281B', // 6: built
    '#A59B8F', // 7: bare
    '#B39FE1'  // 8: snow_and_ice
  ]
};

Map.centerObject(aoi, 11);
Map.addLayer(dwImage, dwVisParams, 'Dynamic World Mode Composite');
Map.addLayer(aoi, {color: '000000'}, 'AOI Boundary', false);

// Export Section

// Cast to integer so class keys are cleanly formatted as '0'..'8'
var dwInt = dwImage.toInt();

// Count pixels per class inside the AOI
var histogram = dwInt.reduceRegion({
  reducer: ee.Reducer.frequencyHistogram().unweighted(),
  geometry: aoi.geometry(),
  scale: 10,       // Dynamic World native 10m resolution
  maxPixels: 1e13,
  tileScale: 4     
});

var classCounts = ee.Dictionary(histogram.get('label'));

// Map all 9 Dynamic World class IDs to names
var classList = ee.List([
  {id: '0', name: 'water'},
  {id: '1', name: 'trees'},
  {id: '2', name: 'grass'},
  {id: '3', name: 'flooded_vegetation'},
  {id: '4', name: 'crops'},
  {id: '5', name: 'shrub_and_scrub'},
  {id: '6', name: 'built'},
  {id: '7', name: 'bare'},
  {id: '8', name: 'snow_and_ice'}
]);

// Build one table row per class (uses 0 if a class is absent in the AOI)
var exportTable = ee.FeatureCollection(
  classList.map(function(item) {
    item = ee.Dictionary(item);
    var id = item.getString('id');
    return ee.Feature(null, {
      class_id: id,
      class_name: item.getString('name'),
      pixel_count: classCounts.get(id, 0)
    });
  })
);

// Preview the counts in the Console
print('Pixel counts by class:', exportTable);

// CSV Export
Export.table.toDrive({
  collection: exportTable,
  description: 'DynamicWorld_Pixel_Counts_',
  fileFormat: 'CSV',
  selectors: ['class_id', 'class_name', 'pixel_count']
});
