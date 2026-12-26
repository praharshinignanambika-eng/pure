import type { Product, ProductCategory } from './types';

const categoryNames: ProductCategory[] = [
  'Water Purifiers', 'RO Systems', 'UV Purifiers', 'Water Dispensers', 'Water Pumps',
  'RO Membranes', 'Sediment Filters', 'Carbon Filters', 'Accessories', 'Spare Parts',
  'UF Purifiers', 'Commercial Purifiers',
];

const ranges: Record<ProductCategory, string[]> = {
  'Water Purifiers': ['AquaOne Smart RO', 'PureSense 7-Stage', 'ClearFlow Elite', 'FreshSpring Compact', 'AquaGuard Pro'],
  'RO Systems': ['RO Max 8L System', 'HydroPure Advanced', 'Reverse Osmosis Plus', 'RO Shield 6-Stage', 'Crystal RO Prime'],
  'UV Purifiers': ['UV Shield 4L', 'SterileFlow UV+', 'PureRay Compact UV', 'UV Guard 9W', 'ClearLight Smart UV'],
  'Water Dispensers': ['Chill & Pure Dispenser', 'AquaServe Hot/Cold', 'Tabletop PurePoint', 'Floorstand HydroHub', 'CoolSpring Dispenser'],
  'Water Pumps': ['QuietBoost 100 GPD', 'FlowDrive 75 Pump', 'AquaLift Booster', 'RO Pressure Pump', 'SilentFlow 150'],
  'RO Membranes': ['ThinFilm 75 GPD Membrane', 'AquaCore 100 GPD', 'PureLayer 80 GPD', 'RO Membrane 50 GPD', 'HighFlow 150 GPD'],
  'Sediment Filters': ['PP Sediment 5 Micron', 'DepthGuard 10 Inch', 'Sediment Plus 1 Micron', 'PureMesh Spun Filter', 'ClearCore Sediment'],
  'Carbon Filters': ['Coconut Carbon Block', 'Granular Carbon 10 Inch', 'TastePure Carbon+', 'Activated Carbon CTO', 'CarbonGuard Plus'],
  Accessories: ['Smart TDS Meter', 'Universal Faucet Kit', 'LeakStop Sensor', 'Food-Grade Tube Set', 'Wall Mount Bracket'],
  'Spare Parts': ['Auto Shut-Off Valve', 'Flow Restrictor 450', 'Quick-Connect Elbow Set', 'Filter Housing 10 Inch', 'Inline Check Valve'],
  'UF Purifiers': ['PureMesh UF 6L', 'ClearSpring UF Compact', 'AquaGuard UF Duo', 'HomeFlow UF Classic', 'FiberShield UF Plus'],
  'Commercial Purifiers': ['PureFlow Pro 250 LPH', 'AquaServe 500 LPH Commercial', 'OfficePure 150 LPH', 'CanteenFlow 300 LPH', 'IndustrialGuard 750 LPH'],
};

const description: Record<ProductCategory, string> = {
  'Water Purifiers': 'A thoughtfully engineered purifier designed for dependable everyday water quality.',
  'RO Systems': 'A multi-stage reverse osmosis system for consistent, great-tasting water at home.',
  'UV Purifiers': 'UV purification technology in a compact, easy-to-maintain format.',
  'Water Dispensers': 'Convenient filtered water dispensing for modern homes and workspaces.',
  'Water Pumps': 'A reliable pressure pump engineered for smooth, quiet purifier performance.',
  'RO Membranes': 'Precision RO membrane for effective dissolved-solids reduction and steady flow.',
  'Sediment Filters': 'A dependable pre-filter that helps capture suspended particles and protect your system.',
  'Carbon Filters': 'Activated carbon filtration to improve water taste and reduce unwanted odours.',
  Accessories: 'A durable, compatible accessory for a cleaner and more convenient installation.',
  'Spare Parts': 'A quality replacement component designed for dependable purifier maintenance.',
  'UF Purifiers': 'A compact ultrafiltration purifier for particle reduction and dependable point-of-use water treatment.',
  'Commercial Purifiers': 'A higher-capacity water purification system for offices, cafes, and shared-use spaces.',
};

const categoryPrice: Record<ProductCategory, number> = {
  'Water Purifiers': 12990, 'RO Systems': 10990, 'UV Purifiers': 7990, 'Water Dispensers': 8990,
  'Water Pumps': 1690, 'RO Membranes': 1490, 'Sediment Filters': 349, 'Carbon Filters': 549,
  Accessories: 299, 'Spare Parts': 249,
  'UF Purifiers': 9990, 'Commercial Purifiers': 38900,
};

export const products: Product[] = categoryNames.flatMap((category, categoryIndex) =>
  ranges[category].map((name, itemIndex) => {
    const price = categoryPrice[category] + itemIndex * (categoryIndex < 4 ? 1200 : 140);
    return {
      id: `pf-${String(categoryIndex + 1).padStart(2, '0')}-${String(itemIndex + 1).padStart(2, '0')}`,
      sku: `PURE-${String(categoryIndex + 1).padStart(2, '0')}${String(itemIndex + 1).padStart(2, '0')}`,
      name,
      category,
      description: description[category],
      price,
      minimumOrderQuantity: categoryIndex >= 5 ? 5 : 2,
      stock: 8 + ((categoryIndex * 13 + itemIndex * 7) % 42),
      warranty: categoryIndex < 4 ? '1 year comprehensive' : '6 months manufacturer warranty',
      specifications: { 'Model range': category, 'Support': 'PUREFLOW care network' },
      rating: Number((4.5 + ((categoryIndex + itemIndex) % 5) / 10).toFixed(1)),
      badge: categoryIndex < 4 && itemIndex === 0 ? 'Bestseller' : undefined,
      status: 'active',
    } satisfies Product;
  }),
);

export const featuredProducts = products.filter((product) => product.badge);
export const categories = categoryNames;
