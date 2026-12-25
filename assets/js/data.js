/* CADalogue site data.
 *
 * SOURCES: real libraries. live = results shown on CADalogue through /api; the others open their own search.
 * CATEGORIES: q is what we search the live libraries for.
 * MODELS: DEMO SHAPES drawn by shapes.js for the 3D viewer. They are not downloadable models, so they
 *   carry no creator, stats, licence or price. Never add invented ones. find = search for real ones.
 * TOPICS: generated from worker/topics.js by tools/sync_topics.mjs.
 */
(function () {
  'use strict';

  const SOURCES = [
    { id: 'printables', name: 'Printables', mono: 'Pr', hue: 18,
      url: 'https://www.printables.com',
      search: 'https://www.printables.com/search/models?q={q}',
      blurb: 'Big, active community with contests, remix trees and generous free files.',
      strengths: ['Free files', 'Remix trees', 'Print profiles'], formats: ['STL', '3MF', 'STEP'] },
    { id: 'makerworld', name: 'MakerWorld', mono: 'Mw', hue: 145,
      url: 'https://makerworld.com',
      search: 'https://makerworld.com/en/search/models?keyword={q}',
      blurb: 'Print-ready 3MF projects with plate setups, plus parametric "Make my own" models.',
      strengths: ['Print-ready 3MF', 'Parametric models', 'Multi-colour'], formats: ['3MF', 'STL', 'STEP'] },
    { id: 'thingiverse', live: true, name: 'Thingiverse', mono: 'Tv', hue: 205,
      url: 'https://www.thingiverse.com',
      search: 'https://www.thingiverse.com/search?q={q}&type=things',
      blurb: 'The original library: huge back catalogue of classics and customizer designs.',
      strengths: ['Huge archive', 'Customizer', 'Classics'], formats: ['STL', 'SCAD'] },
    { id: 'grabcad', name: 'GrabCAD', mono: 'Gc', hue: 220,
      url: 'https://grabcad.com/library',
      search: 'https://grabcad.com/library?query={q}',
      blurb: 'Engineering CAD: STEP, SolidWorks and Fusion files of real parts and assemblies.',
      strengths: ['Engineering parts', 'Native CAD', 'Assemblies'], formats: ['STEP', 'SLDPRT', 'F3D', 'IGES'] },
    { id: 'thangs', name: 'Thangs', mono: 'Th', hue: 265,
      url: 'https://thangs.com',
      search: 'https://thangs.com/search/{q}?scope=all',
      blurb: 'Geometric search: find models that look like the one you have.',
      strengths: ['Shape search', 'Memberships', 'Collections'], formats: ['STL', '3MF', 'STEP'] },
    { id: 'cults', name: 'Cults3D', mono: 'Cu', hue: 330,
      url: 'https://cults3d.com',
      search: 'https://cults3d.com/en/search?q={q}',
      blurb: 'Designer marketplace: lots of premium art, cosplay and tabletop files.',
      strengths: ['Premium designers', 'Cosplay', 'Art'], formats: ['STL', 'OBJ'] },
    { id: 'myminifactory', live: true, name: 'MyMiniFactory', mono: 'Mm', hue: 45,
      url: 'https://www.myminifactory.com',
      search: 'https://www.myminifactory.com/search/?query={q}',
      blurb: 'Curated, test-printed files, and the home of many tabletop miniature studios.',
      strengths: ['Test-printed', 'Miniatures', 'Tribes'], formats: ['STL', 'OBJ'] },
    { id: 'sketchfab', live: true, name: 'Sketchfab', mono: 'Sf', hue: 190,
      url: 'https://sketchfab.com',
      search: 'https://sketchfab.com/search?q={q}&type=models',
      blurb: 'Huge 3D library, including museum scans; check each model is printable.',
      strengths: ['3D scans', 'Museums', 'Viewer'], formats: ['GLB', 'OBJ', 'STL'] }
  ];

  const CATEGORIES = [
    { id: 'household', q: 'kitchen organizer', name: 'Household', icon: 'home', hue: 28 },
    { id: 'workshop', q: 'tool holder', name: 'Workshop & Tools', icon: 'wrench', hue: 200 },
    { id: 'desk', q: 'desk organizer', name: 'Desk & Office', icon: 'desk', hue: 250 },
    { id: 'engineering', q: 'gears', name: 'Mechanical', icon: 'gear', hue: 170 },
    { id: 'upgrades', q: 'ender 3 upgrade', name: 'Printer Upgrades', icon: 'printer', hue: 12 },
    { id: 'tabletop', q: 'miniature', name: 'Tabletop & Minis', icon: 'dice', hue: 290 },
    { id: 'toys', q: 'articulated', name: 'Toys & Games', icon: 'rocket', hue: 340 },
    { id: 'decor', q: 'vase', name: 'Art & Decor', icon: 'sparkle', hue: 310 },
    { id: 'garden', q: 'planter', name: 'Garden & Outdoor', icon: 'leaf', hue: 120 },
    { id: 'gadgets', q: 'raspberry pi case', name: 'Gadgets & Tech', icon: 'chip', hue: 220 }
  ];

  // demo shapes: [id, title, category, shape, search for real ones, shape options]
  const RAW = [
    ['herringbone-gear-set', 'Parametric Herringbone Gear Set', 'engineering', 'gear', 'gears', { set: 3 }],
    ['planetary-gearbox', 'Planetary Gearbox 5:1', 'engineering', 'planetary', 'planetary gearbox', {}],
    ['twisted-spiral-vase', 'Twisted Spiral Vase', 'decor', 'vase', 'spiral vase', { lobes: 6, twist: 2.4 }],
    ['lowpoly-succulent-planter', 'Low-Poly Succulent Planter', 'garden', 'planter', 'low poly planter', { facets: 9 }],
    ['self-watering-planter', 'Self-Watering Planter', 'garden', 'planter', 'self watering planter', { facets: 40, tray: true }],
    ['modular-grid-bins', 'Modular Grid Storage Bins', 'workshop', 'organizer', 'storage bins', { cols: 3, rows: 2 }],
    ['honeycomb-wall-storage', 'Honeycomb Wall Storage', 'household', 'honeycomb', 'honeycomb wall', { rings: 2 }],
    ['universal-phone-stand', 'Universal Phone Stand', 'desk', 'stand', 'phone stand', { angle: 0.32 }],
    ['headphone-desk-hook', 'Under-Desk Headphone Hook', 'desk', 'hook', 'headphone hook', {}],
    ['cable-clips', 'Cable Management Clips', 'desk', 'clip', 'cable clip', { count: 4 }],
    ['bolt-nut-test', 'M3–M8 Bolt & Nut Test Set', 'workshop', 'bolt', 'thread test bolt', {}],
    ['print-in-place-spring', 'Print-in-Place Spring', 'engineering', 'spring', 'print in place spring', { coils: 6 }],
    ['articulated-dragon', 'Articulated Crystal Dragon', 'toys', 'dragon', 'articulated dragon', { segments: 18, spikes: true }],
    ['articulated-snake', 'Flexi Snake', 'toys', 'dragon', 'articulated snake', { segments: 22, spikes: false }],
    ['polyhedral-dice', 'Polyhedral Dice Set', 'tabletop', 'dice', 'dice', {}],
    ['dungeon-tiles', 'Dungeon Tile Starter Pack', 'tabletop', 'tiles', 'dungeon tiles', {}],
    ['voronoi-lamp', 'Voronoi Lamp Shade', 'decor', 'lamp', 'voronoi lamp', { lobes: 14 }],
    ['keycap-set', 'Sculpted Keycap Set', 'gadgets', 'keycap', 'keycap', {}],
    ['fpv-drone-frame', '5-inch FPV Drone Frame', 'gadgets', 'drone', 'fpv drone frame', {}],
    ['gt2-pulley', 'GT2 Pulley 20T / 5 mm Bore', 'upgrades', 'pulley', 'gt2 pulley', { teeth: 20 }],
    ['spool-holder', 'Bearing Spool Holder', 'upgrades', 'spool', 'spool holder', {}],
    ['hotend-fan-duct', 'Dual-Outlet Part Cooling Duct', 'upgrades', 'duct', 'fan duct', {}],
    ['cable-chain', 'Snap-Together Cable Chain', 'upgrades', 'chain', 'cable chain', {}],
    ['pi5-case', 'Raspberry Pi 5 Vented Case', 'gadgets', 'case', 'raspberry pi 5 case', {}],
    ['pegboard-hooks', 'Pegboard Hook Collection', 'workshop', 'hook', 'pegboard hook', { doubled: true }],
    ['corner-shelf-bracket', 'Industrial Shelf Bracket', 'household', 'bracket', 'shelf bracket', {}],
    ['trefoil-sculpture', 'Trefoil Knot Sculpture', 'decor', 'knot', 'trefoil knot', { p: 2, q: 3 }],
    ['infinity-knot', 'Infinity Knot Bookend', 'decor', 'knot', 'knot sculpture', { p: 3, q: 5 }],
    ['model-rocket', 'Model Rocket Kit (BT-50)', 'toys', 'rocket', 'model rocket', { fins: 4 }],
    ['calibration-cube', 'XYZ Calibration Cube 20 mm', 'upgrades', 'cube', 'calibration cube', {}],
    ['torture-test', 'All-in-One Torture Test', 'upgrades', 'torture', 'printer torture test', {}],
    ['printer-tool-caddy', 'Printer Tool Caddy', 'upgrades', 'organizer', 'printer tool holder', { cols: 4, rows: 1 }],
    ['desk-pen-organiser', 'Desk Pen Organiser', 'desk', 'organizer', 'pen holder', { cols: 2, rows: 2 }],
    ['geometric-wall-planter', 'Geometric Wall Planter', 'garden', 'planter', 'wall planter', { facets: 6 }],
    ['hose-guide', 'Garden Hose Guide Roller', 'garden', 'pulley', 'hose guide', { teeth: 0 }],
    ['drawer-handle', 'Ergonomic Drawer Handle', 'household', 'hook', 'drawer handle', { handle: true }],
    ['toothbrush-holder', 'Ribbed Toothbrush Holder', 'household', 'vase', 'toothbrush holder', { lobes: 18, twist: 0 }],
    ['hex-coasters', 'Hex Coaster Set', 'household', 'honeycomb', 'hexagon coaster', { rings: 1, flat: true }],
    ['bearing-puller', 'Bearing Puller Tool', 'workshop', 'bracket', 'bearing puller', { jaw: true }],
    ['hex-bit-organiser', 'Hex Bit Organiser', 'workshop', 'honeycomb', 'hex bit holder', { rings: 2, short: true }],
    ['quick-release-clamp', 'Quick-Release Bench Clamp', 'workshop', 'bracket', 'clamp', { jaw: true }],
    ['compliant-gripper', 'Compliant Gripper', 'engineering', 'spring', 'compliant gripper', { coils: 3, flat: true }],
    ['worm-drive', 'Worm Drive Assembly', 'engineering', 'gear', 'worm gear', { set: 2 }],
    ['fidget-gear', 'Fidget Gear Spinner', 'toys', 'gear', 'fidget gear', { set: 4 }],
    ['marble-run', 'Helix Marble Run', 'toys', 'spring', 'marble run', { coils: 3, track: true }],
    ['ruined-tower', 'Ruined Watchtower Terrain', 'tabletop', 'tower', 'ruined tower', {}],
    ['card-deck-box', 'Magnetic Card Deck Box', 'tabletop', 'case', 'deck box', { tall: true }],
    ['lowpoly-fox', 'Low-Poly Fox', 'decor', 'creature', 'low poly fox', { ears: true }],
    ['lowpoly-bear', 'Low-Poly Bear', 'decor', 'creature', 'low poly bear', { ears: false }],
    ['spiral-ornament', 'Spiral Ornament', 'decor', 'spring', 'spiral ornament', { coils: 5, cone: true }],
    ['laptop-riser', 'Folding Laptop Riser', 'desk', 'stand', 'laptop stand', { angle: 0.18, wide: true }],
    ['light-bar-mount', 'Monitor Light Bar Mount', 'desk', 'bracket', 'monitor light bar', {}],
    ['controller-stand', 'Game Controller Stand', 'gadgets', 'stand', 'controller stand', { angle: 0.5 }],
    ['usb-cable-organiser', 'USB Cable Organiser', 'gadgets', 'clip', 'usb cable organizer', { count: 6 }],
    ['heavy-wall-hook', 'Heavy-Duty Wall Hook', 'household', 'hook', 'wall hook', {}],
    ['desk-fan-shroud', 'Mini Desk Fan', 'gadgets', 'fan', 'desk fan', { blades: 7, ring: true }],
    ['propeller', 'Low-Noise Propeller', 'engineering', 'fan', 'propeller', { blades: 3, ring: false }],
    ['lattice-sphere', 'Geodesic Lattice Sphere', 'decor', 'lattice', 'geodesic sphere', { detail: 1 }],
    ['lattice-pendant', 'Geodesic Pendant', 'decor', 'lattice', 'geometric pendant', { detail: 0 }]
  ];

  const COLORS = ['#ff6b35', '#ffb703', '#2ec4b6', '#4cc9f0', '#7b61ff', '#f72585', '#80ed99', '#e9ecef', '#ff8fab', '#90e0ef', '#c77dff', '#fb8500'];

  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(seed) {
    let s = seed >>> 0 || 1;
    return function () { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  }
  const LARGE = { 'voronoi-lamp': 200, 'model-rocket': 240 }; // too big for small printers, to show the check working
  const MODELS = RAW.map(function (row) {
    const [id, title, cat, shape, find, opts] = row;
    const seed = hash(id), r = rng(seed);
    const longest = LARGE[id] || Math.round(60 + r() * 110);
    return { id, title, cat, shape, opts: opts || {}, seed, find, color: COLORS[(seed >>> 3) % COLORS.length], layer: '0.20', size: [longest, longest, longest] };
  });

  // topics = pages in worker/topics.js; art = demo shapes used as decoration on the card
  const COLLECTIONS = [
    { id: 'first-week', title: 'Your first week with a printer', blurb: 'Calibrate, test, then print something useful, in this order.', hues: [18, 45],
      topics: ['calibration-cube', 'temperature-tower', 'tolerance-test', 'benchy', 'cable-clip', 'bag-clip'], art: ['calibration-cube', 'torture-test', 'bolt-nut-test'] },
    { id: 'desk-glow-up', title: 'Desk glow-up', blurb: 'Clear the clutter: stands, hooks and cable control.', hues: [250, 200],
      topics: ['desk-organiser', 'headphone-stand', 'phone-stand', 'laptop-stand', 'cable-clip', 'monitor-stand'], art: ['universal-phone-stand', 'headphone-desk-hook', 'cable-clips'] },
    { id: 'workshop-wall', title: 'The workshop wall', blurb: 'Pegboard, holders and drawers for a tidy bench.', hues: [200, 170],
      topics: ['tool-holder', 'pegboard-hooks', 'drawer-organiser', 'drill-bit-holder', 'screw-organiser', 'clamp'], art: ['modular-grid-bins', 'pegboard-hooks', 'hex-bit-organiser'] },
    { id: 'moving-parts', title: 'Things that move', blurb: 'Gears, fidgets and print-in-place animals.', hues: [170, 265],
      topics: ['gears', 'articulated-animals', 'fidget-toy', 'puzzle'], art: ['herringbone-gear-set', 'planetary-gearbox', 'worm-drive'] },
    { id: 'gift-season', title: 'Gifts to print', blurb: 'Small, giftable prints and boxes to put them in.', hues: [330, 18],
      topics: ['christmas-ornament', 'gift-box', 'keychain', 'vase', 'planter', 'lampshade'], art: ['spiral-ornament', 'lowpoly-fox', 'trefoil-sculpture'] },
    { id: 'game-night', title: 'Game night', blurb: 'Dice towers, terrain and card holders for the table.', hues: [290, 340],
      topics: ['dice-tower', 'card-holder', 'tabletop-terrain', 'miniatures', 'chess-set'], art: ['polyhedral-dice', 'dungeon-tiles', 'ruined-tower'] }
  ];

  /* TOPICS:START */
  const TOPICS = [
    { slug: "desk-organiser", name: "Desk organiser", q: "desk organizer" },
    { slug: "headphone-stand", name: "Headphone stand", q: "headphone stand" },
    { slug: "phone-stand", name: "Phone stand", q: "phone stand" },
    { slug: "laptop-stand", name: "Laptop stand", q: "laptop stand" },
    { slug: "cable-clip", name: "Cable clip", q: "cable clip" },
    { slug: "raspberry-pi-case", name: "Raspberry Pi case", q: "raspberry pi case" },
    { slug: "controller-stand", name: "Controller stand", q: "controller stand" },
    { slug: "monitor-stand", name: "Monitor stand", q: "monitor stand riser" },
    { slug: "keycaps", name: "Keycaps", q: "keycap" },
    { slug: "planter", name: "Planter", q: "planter" },
    { slug: "vase", name: "Vase", q: "vase" },
    { slug: "wall-hook", name: "Wall hook", q: "wall hook" },
    { slug: "key-holder", name: "Key holder", q: "key holder wall" },
    { slug: "soap-dish", name: "Soap dish", q: "soap dish" },
    { slug: "toothbrush-holder", name: "Toothbrush holder", q: "toothbrush holder" },
    { slug: "lampshade", name: "Lampshade", q: "lampshade" },
    { slug: "picture-frame", name: "Picture frame", q: "picture frame" },
    { slug: "coasters", name: "Coasters", q: "coaster" },
    { slug: "door-stop", name: "Door stop", q: "door stop" },
    { slug: "spice-rack", name: "Spice rack", q: "spice rack" },
    { slug: "bag-clip", name: "Bag clip", q: "bag clip" },
    { slug: "tool-holder", name: "Tool holder", q: "tool holder" },
    { slug: "pegboard-hooks", name: "Pegboard hooks", q: "pegboard hook" },
    { slug: "drawer-organiser", name: "Drawer organiser", q: "drawer organizer" },
    { slug: "battery-holder", name: "Battery holder", q: "battery holder storage" },
    { slug: "drill-bit-holder", name: "Drill bit holder", q: "drill bit holder" },
    { slug: "clamp", name: "Clamp", q: "clamp" },
    { slug: "screw-organiser", name: "Screw organiser", q: "screw organizer box" },
    { slug: "gears", name: "Gears", q: "gear" },
    { slug: "wall-bracket", name: "Wall bracket", q: "shelf bracket" },
    { slug: "calibration-cube", name: "Calibration cube", q: "calibration cube" },
    { slug: "tolerance-test", name: "Tolerance test", q: "tolerance test" },
    { slug: "spool-holder", name: "Spool holder", q: "spool holder" },
    { slug: "filament-clip", name: "Filament clip", q: "filament clip" },
    { slug: "temperature-tower", name: "Temperature tower", q: "temperature tower" },
    { slug: "benchy", name: "Boat benchmark", q: "benchy" },
    { slug: "dice-tower", name: "Dice tower", q: "dice tower" },
    { slug: "card-holder", name: "Card holder", q: "playing card holder" },
    { slug: "chess-set", name: "Chess set", q: "chess set" },
    { slug: "tabletop-terrain", name: "Tabletop terrain", q: "tabletop terrain" },
    { slug: "miniatures", name: "Miniatures", q: "miniature figure" },
    { slug: "puzzle", name: "Puzzle", q: "puzzle" },
    { slug: "bike-mount", name: "Bike mount", q: "bike mount" },
    { slug: "camera-mount", name: "Camera mount", q: "camera mount" },
    { slug: "cosplay-helmet", name: "Cosplay helmet", q: "cosplay helmet" },
    { slug: "articulated-animals", name: "Articulated animals", q: "articulated animal" },
    { slug: "fidget-toy", name: "Fidget toy", q: "fidget toy" },
    { slug: "keychain", name: "Keychain", q: "keychain" },
    { slug: "christmas-ornament", name: "Christmas ornament", q: "christmas ornament" },
    { slug: "gift-box", name: "Gift box", q: "gift box" }
  ];
  /* TOPICS:END */

  /* Printers: build volume in mm (width x depth x height, manufacturer specs) and frame style
     for the viewer ('box' = enclosed/CoreXY, 'slinger' = moving-bed with an upright gantry). */
  const PRINTERS = [
    { id: 'bambu-a1-mini', brand: 'Bambu Lab', name: 'A1 mini', w: 180, d: 180, h: 180, kind: 'slinger' },
    { id: 'bambu-a1', brand: 'Bambu Lab', name: 'A1', w: 256, d: 256, h: 256, kind: 'slinger' },
    { id: 'bambu-p1s', brand: 'Bambu Lab', name: 'P1S / P1P', w: 256, d: 256, h: 256, kind: 'box' },
    { id: 'bambu-x1c', brand: 'Bambu Lab', name: 'X1 Carbon', w: 256, d: 256, h: 256, kind: 'box' },
    { id: 'bambu-h2d', brand: 'Bambu Lab', name: 'H2D', w: 350, d: 320, h: 325, kind: 'box' },
    { id: 'prusa-mini', brand: 'Prusa', name: 'MINI+', w: 180, d: 180, h: 180, kind: 'slinger' },
    { id: 'prusa-mk4s', brand: 'Prusa', name: 'MK4S', w: 250, d: 210, h: 220, kind: 'slinger' },
    { id: 'prusa-core-one', brand: 'Prusa', name: 'CORE One', w: 250, d: 220, h: 270, kind: 'box' },
    { id: 'prusa-xl', brand: 'Prusa', name: 'XL', w: 360, d: 360, h: 360, kind: 'box' },
    { id: 'creality-ender3-v3-se', brand: 'Creality', name: 'Ender-3 V3 SE', w: 220, d: 220, h: 250, kind: 'slinger' },
    { id: 'creality-k1c', brand: 'Creality', name: 'K1 / K1C', w: 220, d: 220, h: 250, kind: 'box' },
    { id: 'creality-k1-max', brand: 'Creality', name: 'K1 Max', w: 300, d: 300, h: 300, kind: 'box' },
    { id: 'creality-k2-plus', brand: 'Creality', name: 'K2 Plus', w: 350, d: 350, h: 350, kind: 'box' },
    { id: 'elegoo-centauri-carbon', brand: 'Elegoo', name: 'Centauri Carbon', w: 256, d: 256, h: 256, kind: 'box' },
    { id: 'elegoo-neptune4-pro', brand: 'Elegoo', name: 'Neptune 4 Pro', w: 225, d: 225, h: 265, kind: 'slinger' },
    { id: 'anycubic-kobra3', brand: 'Anycubic', name: 'Kobra 3', w: 250, d: 250, h: 260, kind: 'slinger' },
    { id: 'anycubic-kobra-s1', brand: 'Anycubic', name: 'Kobra S1', w: 250, d: 250, h: 250, kind: 'box' },
    { id: 'qidi-q1-pro', brand: 'QIDI', name: 'Q1 Pro', w: 245, d: 245, h: 240, kind: 'box' },
    { id: 'voron-24-350', brand: 'Voron', name: '2.4 (350)', w: 350, d: 350, h: 340, kind: 'box' }
  ];

  const byId = {};
  MODELS.forEach(m => { byId[m.id] = m; });

  function searchUrl(source, q) {
    const s = typeof source === 'string' ? SOURCES.find(x => x.id === source) : source;
    return s.search.replace('{q}', encodeURIComponent(q || ''));
  }

  window.CATALOG = {
    SOURCES, CATEGORIES, MODELS, COLLECTIONS, TOPICS, PRINTERS,
    topic: slug => TOPICS.find(t => t.slug === slug),
    printer: id => PRINTERS.find(p => p.id === id),
    model: id => byId[id],
    source: id => SOURCES.find(s => s.id === id),
    category: id => CATEGORIES.find(c => c.id === id),
    collection: id => COLLECTIONS.find(c => c.id === id),
    searchUrl, hash, rng
  };
})();
