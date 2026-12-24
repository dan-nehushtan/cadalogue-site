/* CADalogue catalogue data.
 *
 * SOURCES are real platforms; their search URLs are live, so "Find on …" and
 * "Search everywhere" open real results today.
 * MODELS are SAMPLE entries for the v0 site: the titles describe common
 * model types, but creators and stats are placeholders until the indexer
 * (see site/README.md) fills this from the platforms' APIs and feeds.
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
    { id: 'thingiverse', name: 'Thingiverse', mono: 'Tv', hue: 205,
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
    { id: 'myminifactory', name: 'MyMiniFactory', mono: 'Mm', hue: 45,
      url: 'https://www.myminifactory.com',
      search: 'https://www.myminifactory.com/search/?query={q}',
      blurb: 'Curated, test-printed files, and the home of many tabletop miniature studios.',
      strengths: ['Test-printed', 'Miniatures', 'Tribes'], formats: ['STL', 'OBJ'] },
    { id: 'sketchfab', name: 'Sketchfab', mono: 'Sf', hue: 190,
      url: 'https://sketchfab.com',
      search: 'https://sketchfab.com/search?q={q}&type=models',
      blurb: 'Huge 3D library, including museum scans; check each model is printable.',
      strengths: ['3D scans', 'Museums', 'Viewer'], formats: ['GLB', 'OBJ', 'STL'] }
  ];

  const CATEGORIES = [
    { id: 'household', name: 'Household', icon: 'home', hue: 28 },
    { id: 'workshop', name: 'Workshop & Tools', icon: 'wrench', hue: 200 },
    { id: 'desk', name: 'Desk & Office', icon: 'desk', hue: 250 },
    { id: 'engineering', name: 'Mechanical', icon: 'gear', hue: 170 },
    { id: 'upgrades', name: 'Printer Upgrades', icon: 'printer', hue: 12 },
    { id: 'tabletop', name: 'Tabletop & Minis', icon: 'dice', hue: 290 },
    { id: 'toys', name: 'Toys & Games', icon: 'rocket', hue: 340 },
    { id: 'decor', name: 'Art & Decor', icon: 'sparkle', hue: 310 },
    { id: 'garden', name: 'Garden & Outdoor', icon: 'leaf', hue: 120 },
    { id: 'gadgets', name: 'Gadgets & Tech', icon: 'chip', hue: 220 }
  ];

  // [id, title, category, shape, primary source, description, tags, shape options]
  const RAW = [
    ['herringbone-gear-set', 'Parametric Herringbone Gear Set', 'engineering', 'gear', 'printables', 'Self-aligning herringbone gears with adjustable tooth count, module and bore. Prints flat without supports.', ['gears', 'parametric', 'mechanism'], { set: 3 }],
    ['planetary-gearbox', 'Planetary Gearbox 5:1', 'engineering', 'planetary', 'grabcad', 'Compact planetary reduction with sun, three planets and ring gear. Takes a NEMA 17 motor on the input side.', ['gearbox', 'nema17', 'robotics'], {}],
    ['twisted-spiral-vase', 'Twisted Spiral Vase', 'decor', 'vase', 'printables', 'Six-lobe twisted vase designed for vase mode. A single wall, so it prints in about two hours.', ['vase mode', 'spiral', 'gift'], { lobes: 6, twist: 2.4 }],
    ['lowpoly-succulent-planter', 'Low-Poly Succulent Planter', 'garden', 'planter', 'makerworld', 'Faceted planter with a drainage hole and a matching drip tray. Good for windowsills.', ['planter', 'low poly', 'succulent'], { facets: 9 }],
    ['self-watering-planter', 'Self-Watering Planter', 'garden', 'planter', 'thingiverse', 'Two-part planter with a wicking reservoir, so herbs stay watered for a week.', ['planter', 'herbs', 'kitchen'], { facets: 40, tray: true }],
    ['modular-grid-bins', 'Modular Grid Storage Bins', 'workshop', 'organizer', 'printables', 'Stackable bins on a 42 mm grid with label slots and optional magnets. Mix sizes to fill any drawer.', ['storage', 'modular', 'drawer'], { cols: 3, rows: 2 }],
    ['honeycomb-wall-storage', 'Honeycomb Wall Storage', 'household', 'honeycomb', 'printables', 'Hexagonal wall grid with snap-in hooks, shelves and pots. Tiles keep expanding across the wall.', ['wall', 'hexagon', 'modular'], { rings: 2 }],
    ['universal-phone-stand', 'Universal Phone Stand', 'desk', 'stand', 'makerworld', 'Weighted angled stand with a charging cable channel. Fits phones in thick cases.', ['phone', 'stand', 'charging'], { angle: 0.32 }],
    ['headphone-desk-hook', 'Under-Desk Headphone Hook', 'desk', 'hook', 'thingiverse', 'Clamp-on hook that keeps headphones off the desk. Fits desks 15 to 40 mm thick.', ['headphones', 'clamp', 'hook'], {}],
    ['cable-clips', 'Cable Management Clips', 'desk', 'clip', 'printables', 'Snap-fit clips for 3 to 8 mm cables, with adhesive or screw mounts. Prints as a batch of twelve.', ['cables', 'snap fit', 'batch'], { count: 4 }],
    ['bolt-nut-test', 'M3–M8 Bolt & Nut Test Set', 'workshop', 'bolt', 'grabcad', 'Printable ISO-thread test set for tuning tolerances before you print threaded parts.', ['threads', 'calibration', 'tolerance'], {}],
    ['print-in-place-spring', 'Print-in-Place Spring', 'engineering', 'spring', 'thangs', 'Working helical spring that prints in one piece, for testing bridging and compliance.', ['spring', 'print in place', 'test'], { coils: 6 }],
    ['articulated-dragon', 'Articulated Crystal Dragon', 'toys', 'dragon', 'cults', 'Print-in-place articulated dragon with 38 hinged segments. It moves straight off the plate.', ['articulated', 'flexi', 'dragon'], { segments: 18, spikes: true }],
    ['articulated-snake', 'Flexi Snake', 'toys', 'dragon', 'makerworld', 'A wiggly print-in-place snake that kids love. Looks great in silk filament.', ['flexi', 'kids', 'print in place'], { segments: 22, spikes: false }],
    ['polyhedral-dice', 'Polyhedral Dice Set', 'tabletop', 'dice', 'myminifactory', 'A full d4 to d20 set with crisp edges and engraved numerals. Tuned for resin and FDM.', ['dice', 'rpg', 'd20'], {}],
    ['dungeon-tiles', 'Dungeon Tile Starter Pack', 'tabletop', 'tiles', 'myminifactory', 'Interlocking 1-inch floor tiles, walls and doors for building tabletop dungeons.', ['terrain', 'dnd', 'modular'], {}],
    ['voronoi-lamp', 'Voronoi Lamp Shade', 'decor', 'lamp', 'cults', 'Organic lamp shade with an E27 fitting, made to glow in translucent PETG.', ['lamp', 'voronoi', 'lighting'], { lobes: 14 }],
    ['keycap-set', 'Sculpted Keycap Set', 'gadgets', 'keycap', 'thangs', 'Cherry-MX-compatible keycaps with a sculpted profile. Print stem-up at 0.12 mm.', ['keyboard', 'keycaps', 'mx'], {}],
    ['fpv-drone-frame', '5-inch FPV Drone Frame', 'gadgets', 'drone', 'grabcad', 'True-X frame designed for nylon carbon fibre, with a 30.5 mm stack and an adjustable camera tilt.', ['drone', 'fpv', 'nylon'], {}],
    ['gt2-pulley', 'GT2 Pulley 20T / 5 mm Bore', 'upgrades', 'pulley', 'thingiverse', 'Parametric GT2 timing pulley with captive-nut set-screw boss.', ['gt2', 'pulley', 'motion'], { teeth: 20 }],
    ['spool-holder', 'Bearing Spool Holder', 'upgrades', 'spool', 'printables', 'Smooth top-mount spool holder that uses two 608 bearings. Fits spools 50 to 80 mm wide.', ['spool', 'bearing', '608'], {}],
    ['hotend-fan-duct', 'Dual-Outlet Part Cooling Duct', 'upgrades', 'duct', 'printables', 'Dual-outlet cooling duct, CFD-tuned for better overhangs. Print in ASA or PETG.', ['cooling', 'duct', 'overhangs'], {}],
    ['cable-chain', 'Snap-Together Cable Chain', 'upgrades', 'chain', 'thingiverse', 'Drag-chain links that snap together, 10×15 mm inside, for tidy printer and CNC wiring.', ['cable chain', 'cnc', 'wiring'], {}],
    ['pi5-case', 'Raspberry Pi 5 Vented Case', 'gadgets', 'case', 'printables', 'Two-part snap case with an active-cooler cutout and room for the GPIO ribbon.', ['raspberry pi', 'case', 'electronics'], {}],
    ['pegboard-hooks', 'Pegboard Hook Collection', 'workshop', 'hook', 'makerworld', '24 hook and holder shapes for standard 1-inch pegboard, all printable without supports.', ['pegboard', 'workshop', 'organisation'], { doubled: true }],
    ['corner-shelf-bracket', 'Industrial Shelf Bracket', 'household', 'bracket', 'grabcad', 'A gusseted L-bracket tested to 15 kg with screws. Hides the fixings behind a press-fit cap.', ['shelf', 'bracket', 'load bearing'], {}],
    ['trefoil-sculpture', 'Trefoil Knot Sculpture', 'decor', 'knot', 'sketchfab', 'Mathematical (2,3) torus-knot sculpture. Stunning in silk dual-colour filament.', ['math', 'sculpture', 'knot'], { p: 2, q: 3 }],
    ['infinity-knot', 'Infinity Knot Bookend', 'decor', 'knot', 'thangs', 'A (3,5) knot on a weighted base that keeps paperbacks upright.', ['bookend', 'math', 'knot'], { p: 3, q: 5 }],
    ['model-rocket', 'Model Rocket Kit (BT-50)', 'toys', 'rocket', 'thingiverse', 'Nose cone, fin can and motor mount for BT-50 tubes. Fins lock in with a twist.', ['rocket', 'stem', 'flying'], { fins: 4 }],
    ['calibration-cube', 'XYZ Calibration Cube 20 mm', 'upgrades', 'cube', 'printables', 'The classic dimensional test. Measure each axis and tune your steps per mm.', ['calibration', 'test', 'xyz'], {}],
    ['torture-test', 'All-in-One Torture Test', 'upgrades', 'torture', 'printables', 'Overhangs, bridges, stringing, tolerances and small features, all on one plate.', ['calibration', 'overhang', 'bridging'], {}],
    ['printer-tool-caddy', 'Printer Tool Caddy', 'upgrades', 'organizer', 'makerworld', 'Holds nozzles, the scraper, hex keys and flush cutters next to your printer.', ['tools', 'organiser', 'printer'], { cols: 4, rows: 1 }],
    ['desk-pen-organiser', 'Desk Pen Organiser', 'desk', 'organizer', 'cults', 'Angled pen pots with a phone slot and a hidden SD-card drawer.', ['desk', 'pens', 'organiser'], { cols: 2, rows: 2 }],
    ['geometric-wall-planter', 'Geometric Wall Planter', 'garden', 'planter', 'cults', 'Flat-backed faceted planter that hangs on a single screw.', ['planter', 'wall', 'geometric'], { facets: 6 }],
    ['hose-guide', 'Garden Hose Guide Roller', 'garden', 'pulley', 'thingiverse', 'A UV-resistant roller that stakes into the lawn and keeps the hose out of the flower beds.', ['garden', 'hose', 'asa'], { teeth: 0 }],
    ['drawer-handle', 'Ergonomic Drawer Handle', 'household', 'hook', 'printables', 'Smooth, comfortable handle with 96 mm and 128 mm hole spacing options.', ['handle', 'furniture', 'kitchen'], { handle: true }],
    ['toothbrush-holder', 'Ribbed Toothbrush Holder', 'household', 'vase', 'makerworld', 'Draining toothbrush cup with a ribbed wall. Print in PETG for humid bathrooms.', ['bathroom', 'petg', 'cup'], { lobes: 18, twist: 0 }],
    ['hex-coasters', 'Hex Coaster Set', 'household', 'honeycomb', 'makerworld', 'Six interlocking hex coasters with a holder. Swap filaments mid-print for a two-tone look.', ['coasters', 'hexagon', 'multi colour'], { rings: 1, flat: true }],
    ['bearing-puller', 'Bearing Puller Tool', 'workshop', 'bracket', 'grabcad', 'Two-jaw puller for 608 and 625 bearings, driven by an M8 bolt.', ['tool', 'bearing', 'repair'], { jaw: true }],
    ['hex-bit-organiser', 'Hex Bit Organiser', 'workshop', 'honeycomb', 'thingiverse', 'Holds 1/4-inch bits in a tight honeycomb, with magnets for steel benches.', ['bits', 'storage', 'magnet'], { rings: 2, short: true }],
    ['quick-release-clamp', 'Quick-Release Bench Clamp', 'workshop', 'bracket', 'thangs', 'Cam-lock clamp for holding work to a bench or rail. Needs no hardware except one pin.', ['clamp', 'cam', 'bench'], { jaw: true }],
    ['compliant-gripper', 'Compliant Gripper', 'engineering', 'spring', 'grabcad', 'Flexure-based gripper, a single-piece compliant mechanism for robot arms.', ['compliant', 'robotics', 'flexure'], { coils: 3, flat: true }],
    ['worm-drive', 'Worm Drive Assembly', 'engineering', 'gear', 'grabcad', 'Self-locking 30:1 worm and wheel for winches, telescopes and slow rotation.', ['worm gear', 'reduction', 'mechanism'], { set: 2 }],
    ['fidget-gear', 'Fidget Gear Spinner', 'toys', 'gear', 'makerworld', 'Interlocking print-in-place gears you can spin endlessly. The classic desk toy.', ['fidget', 'print in place', 'gears'], { set: 4 }],
    ['marble-run', 'Helix Marble Run', 'toys', 'spring', 'printables', 'A stackable spiral track. Add sections and watch the marble go.', ['marble run', 'kids', 'stackable'], { coils: 3, track: true }],
    ['ruined-tower', 'Ruined Watchtower Terrain', 'tabletop', 'tower', 'myminifactory', 'A 28 mm-scale ruined tower with a removable floor so you can place minis inside.', ['terrain', '28mm', 'wargaming'], {}],
    ['card-deck-box', 'Magnetic Card Deck Box', 'tabletop', 'case', 'cults', 'Holds 100 sleeved cards, with a magnetic lid and a dice tray in the top.', ['cards', 'deck box', 'tcg'], { tall: true }],
    ['lowpoly-fox', 'Low-Poly Fox', 'decor', 'creature', 'printables', 'A faceted fox figurine that prints at any scale without supports.', ['low poly', 'fox', 'figurine'], { ears: true }],
    ['lowpoly-bear', 'Low-Poly Bear', 'decor', 'creature', 'sketchfab', 'A chunky faceted bear for shelves and desks.', ['low poly', 'bear', 'figurine'], { ears: false }],
    ['spiral-ornament', 'Spiral Ornament', 'decor', 'spring', 'makerworld', 'A twisting tree ornament that prints in eight minutes. A good test of retraction.', ['ornament', 'christmas', 'quick print'], { coils: 5, cone: true }],
    ['laptop-riser', 'Folding Laptop Riser', 'desk', 'stand', 'thangs', 'Hinged riser that lifts a laptop 12 cm and folds flat into a bag.', ['laptop', 'ergonomics', 'folding'], { angle: 0.18, wide: true }],
    ['light-bar-mount', 'Monitor Light Bar Mount', 'desk', 'bracket', 'printables', 'Clip-on mount for monitors 10 to 30 mm thick. Takes most USB light bars.', ['monitor', 'mount', 'lighting'], {}],
    ['controller-stand', 'Game Controller Stand', 'gadgets', 'stand', 'cults', 'Display stand for console controllers, with a cable pass-through for charging.', ['gaming', 'controller', 'display'], { angle: 0.5 }],
    ['usb-cable-organiser', 'USB Cable Organiser', 'gadgets', 'clip', 'thingiverse', 'Weighted desk block with six cable slots, so chargers never fall behind the desk.', ['usb', 'cables', 'desk'], { count: 6 }],
    ['heavy-wall-hook', 'Heavy-Duty Wall Hook', 'household', 'hook', 'grabcad', 'Ribbed hook tested to hold 8 kg in PETG, with countersunk screw holes.', ['hook', 'wall', 'strong'], {}],
    ['desk-fan-shroud', 'Mini Desk Fan', 'gadgets', 'fan', 'makerworld', 'USB desk fan with a printed impeller and safety shroud, built around a 5 V motor.', ['fan', 'usb', 'summer'], { blades: 7, ring: true }],
    ['propeller', 'Low-Noise Propeller', 'engineering', 'fan', 'grabcad', 'Toroidal-inspired three-blade propeller for small fans and drones.', ['propeller', 'aerodynamics', 'quiet'], { blades: 3, ring: false }],
    ['lattice-sphere', 'Geodesic Lattice Sphere', 'decor', 'lattice', 'sketchfab', 'Strut-and-node geodesic sphere that hangs as a lantern or sits on a shelf.', ['geodesic', 'lattice', 'lantern'], { detail: 1 }],
    ['lattice-pendant', 'Geodesic Pendant', 'decor', 'lattice', 'cults', 'A small geodesic pendant for necklaces and keyrings.', ['jewellery', 'geodesic', 'pendant'], { detail: 0 }]
  ];

  const CREATORS = ['makerjules', 'layerlines', 'parametric.pete', 'nozzle_nora', 'printfarm42', 'hexhaus', 'the_filament_fox',
    'cadwright', 'benchwork', 'tinkerlab', 'gyroid_gal', 'studio.ply', 'overhang_otto', 'mm_works', 'printsmith', 'bridgebuilder'];
  const LICENSES = ['CC BY 4.0', 'CC BY-SA 4.0', 'CC BY-NC 4.0', 'CC0', 'GPL 3.0', 'Standard Digital File'];
  const MATERIALS = ['PLA', 'PLA', 'PLA', 'PETG', 'PETG', 'ASA', 'TPU', 'Silk PLA'];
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
  function pick(r, arr) { return arr[Math.floor(r() * arr.length)]; }

  const MODELS = RAW.map(function (row, i) {
    const [id, title, cat, shape, source, desc, tags, opts] = row;
    const seed = hash(id);
    const r = rng(seed);
    const others = SOURCES.map(s => s.id).filter(s => s !== source);
    const alsoOn = others.filter(() => r() < 0.28).slice(0, 3);
    const premium = (source === 'cults' || source === 'myminifactory') && r() < 0.55;
    const downloads = Math.round(Math.pow(r(), 2.2) * 180000 + 800);
    const likes = Math.round(downloads * (0.05 + r() * 0.12));
    const hours = Math.round((0.3 + Math.pow(r(), 1.6) * 14) * 10) / 10;
    const supports = ['dragon', 'creature', 'rocket', 'duct', 'tower'].includes(shape) ? r() < 0.6 : r() < 0.18;
    const difficulty = hours > 9 || shape === 'planetary' || shape === 'drone' ? 'Advanced' : hours > 3.5 ? 'Medium' : 'Easy';
    const day = new Date(Date.UTC(2026, 11, 18) - Math.floor(r() * 520) * 86400000);
    const formats = SOURCES.find(s => s.id === source).formats.slice(0, 2 + Math.floor(r() * 2));
    if (cat === 'engineering' && !formats.includes('STEP')) formats.push('STEP');
    return {
      id, title, cat, shape, source, desc, tags, opts: opts || {},
      seed, alsoOn,
      creator: pick(r, CREATORS),
      license: premium ? 'Standard Digital File' : pick(r, LICENSES.slice(0, 5)),
      price: premium ? [2.99, 3.49, 4.99, 6.5, 9.99][Math.floor(r() * 5)] : 0,
      downloads, likes,
      makes: Math.round(likes * (0.08 + r() * 0.2)),
      rating: Math.round((4.1 + r() * 0.9) * 10) / 10,
      hours,
      grams: Math.round(hours * (9 + r() * 10)),
      layer: pick(r, ['0.12', '0.16', '0.20', '0.20', '0.24']),
      infill: pick(r, [10, 15, 15, 20, 25, 40]),
      supports,
      material: shape === 'dragon' || shape === 'lattice' ? 'Silk PLA' : shape === 'drone' ? 'Nylon CF' : pick(r, MATERIALS),
      difficulty,
      formats,
      color: COLORS[(seed >>> 3) % COLORS.length],
      created: day.toISOString().slice(0, 10),
      trend: Math.round(r() * 100) + (i < 12 ? 40 : 0),
      size: [Math.round(30 + r() * 170), Math.round(30 + r() * 170), Math.round(15 + r() * 160)]
    };
  });

  const COLLECTIONS = [
    { id: 'first-week', title: 'Your first week with a printer', blurb: 'Calibrate, test and print useful wins, in this order.', hues: [18, 45],
      models: ['calibration-cube', 'torture-test', 'bolt-nut-test', 'print-in-place-spring', 'cable-clips', 'articulated-snake', 'spool-holder', 'twisted-spiral-vase'] },
    { id: 'desk-glow-up', title: 'Desk glow-up', blurb: 'Clear the clutter: stands, hooks and cable control.', hues: [250, 200],
      models: ['universal-phone-stand', 'headphone-desk-hook', 'cable-clips', 'laptop-riser', 'light-bar-mount', 'desk-pen-organiser', 'usb-cable-organiser'] },
    { id: 'workshop-wall', title: 'The workshop wall', blurb: 'Pegboard, bins and jigs for a tidy bench.', hues: [200, 170],
      models: ['modular-grid-bins', 'pegboard-hooks', 'hex-bit-organiser', 'quick-release-clamp', 'bearing-puller', 'honeycomb-wall-storage'] },
    { id: 'moving-parts', title: 'Things that move', blurb: 'Gears, springs and print-in-place mechanisms.', hues: [170, 265],
      models: ['herringbone-gear-set', 'planetary-gearbox', 'worm-drive', 'fidget-gear', 'compliant-gripper', 'articulated-dragon', 'propeller'] },
    { id: 'gift-season', title: 'Gifts that print overnight', blurb: 'Crowd-pleasers that finish before breakfast.', hues: [330, 18],
      models: ['spiral-ornament', 'lowpoly-fox', 'trefoil-sculpture', 'voronoi-lamp', 'hex-coasters', 'lattice-pendant', 'geometric-wall-planter'] },
    { id: 'game-night', title: 'Game night', blurb: 'Dice, terrain and deck boxes for the table.', hues: [290, 340],
      models: ['polyhedral-dice', 'dungeon-tiles', 'ruined-tower', 'card-deck-box', 'marble-run', 'keycap-set'] }
  ];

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
    SOURCES, CATEGORIES, MODELS, COLLECTIONS, PRINTERS,
    printer: id => PRINTERS.find(p => p.id === id),
    model: id => byId[id],
    source: id => SOURCES.find(s => s.id === id),
    category: id => CATEGORIES.find(c => c.id === id),
    collection: id => COLLECTIONS.find(c => c.id === id),
    searchUrl, hash, rng
  };
})();
