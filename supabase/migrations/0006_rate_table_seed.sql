-- Migration 0006: Rate table seed for Nagpur (2026 Maharashtra/Nagpur market ranges)
-- Re-runnable: deletes existing Nagpur rows first, then re-inserts.

DELETE FROM public.rate_table WHERE city = 'Nagpur';

-- ============ house-construction ============
INSERT INTO public.rate_table (category_id, item_name, unit, rate_min, rate_max, city, notes)
SELECT id, item_name, unit, rate_min, rate_max, 'Nagpur', notes FROM public.categories
CROSS JOIN (VALUES
  ('Cement (OPC 53)', 'bag', 380.00, 420.00, 'Approx 0.4 bags per sq ft built-up for RCC frame'),
  ('Steel / Reinforcement', 'kg', 72.00, 82.00, 'Approx 4-5 kg per sq ft built-up for RCC frame'),
  ('Bricks / AAC Blocks', 'sq ft wall area', 28.00, 38.00, 'Material cost per sq ft of wall area'),
  ('Sand & Aggregate', 'sq ft built-up', 18.00, 25.00, 'River sand + 20mm aggregate combined'),
  ('RCC Work Labour', 'sq ft built-up', 55.00, 75.00, 'Shuttering + bar bending + concreting labour'),
  ('Masonry Labour', 'sq ft wall area', 22.00, 30.00, 'Brick/block laying labour'),
  ('Plastering (internal + external)', 'sq ft', 18.00, 28.00, 'Cement plastering both sides'),
  ('Flooring Base (PCC + screeding)', 'sq ft', 25.00, 35.00, 'PCC bed + cement screeding'),
  ('Electrical Rough-in', 'sq ft built-up', 35.00, 50.00, 'Conduit, wiring, DB board'),
  ('Plumbing Rough-in', 'sq ft built-up', 30.00, 45.00, 'CPVC/UPVC piping, fittings'),
  ('Finishing – Basic Grade', 'sq ft built-up', 80.00, 120.00, 'Putty + distemper, basic tiles, standard fittings'),
  ('Finishing – Standard Grade', 'sq ft built-up', 150.00, 220.00, 'Emulsion, vitrified tiles, decent fittings'),
  ('Finishing – Premium Grade', 'sq ft built-up', 250.00, 400.00, 'Premium paint, marble/granite, branded fittings'),
  ('Contractor Supervision', 'sq ft built-up', 15.00, 25.00, 'Site supervision and overheads')
) AS v(item_name, unit, rate_min, rate_max, notes)
WHERE slug = 'house-construction';

-- ============ renovation ============
INSERT INTO public.rate_table (category_id, item_name, unit, rate_min, rate_max, city, notes)
SELECT id, item_name, unit, rate_min, rate_max, 'Nagpur', notes FROM public.categories
CROSS JOIN (VALUES
  ('Demolition', 'sq ft', 15.00, 25.00, 'Breaking walls, old flooring removal'),
  ('Debris Removal', 'sq ft', 8.00, 14.00, 'Hauling and dumping charges'),
  ('Structural Changes (wall shifting)', 'sq ft affected', 120.00, 180.00, 'New lintel, column reinforcement'),
  ('Flooring (supply + laying)', 'sq ft', 50.00, 90.00, 'Vitrified/ceramic with labour'),
  ('Painting (interior emulsion)', 'sq ft wall area', 14.00, 22.00, 'Putty + primer + 2 coats'),
  ('Plumbing Rework', 'point', 800.00, 1400.00, 'Per point including fittings'),
  ('Electrical Rework', 'point', 500.00, 900.00, 'Per point including wiring'),
  ('Kitchen Renovation', 'sq ft', 250.00, 450.00, 'Modular kitchen installation per sq ft'),
  ('Bathroom Renovation', 'per bathroom', 35000.00, 75000.00, 'Complete tiling, fixtures, plumbing'),
  ('Roof / Terrace Repair', 'sq ft', 40.00, 70.00, 'Waterproofing + re-plastering'),
  ('False Ceiling (POP/Gypsum)', 'sq ft', 65.00, 110.00, 'Material + labour'),
  ('Doors & Windows', 'per unit', 6000.00, 18000.00, 'Flush door / aluminium window supply+fix')
) AS v(item_name, unit, rate_min, rate_max, notes)
WHERE slug = 'renovation';

-- ============ nali-drainage ============
INSERT INTO public.rate_table (category_id, item_name, unit, rate_min, rate_max, city, notes)
SELECT id, item_name, unit, rate_min, rate_max, 'Nagpur', notes FROM public.categories
CROSS JOIN (VALUES
  ('Excavation (0–1 m depth)', 'running metre', 120.00, 200.00, 'Earth excavation with manual labour'),
  ('Excavation (1–2 m depth)', 'running metre', 200.00, 350.00, 'Deeper trenching'),
  ('Brick Masonry Drain', 'running metre', 450.00, 700.00, 'Open nali / covered brick drain'),
  ('PCC/RCC Drain Construction', 'running metre', 600.00, 1000.00, 'Formed RCC channel'),
  ('Pipe Line Laying (100–150 mm)', 'running metre', 250.00, 400.00, 'PVC/Hume pipe supply + laying'),
  ('Pipe Line Laying (200–300 mm)', 'running metre', 400.00, 650.00, 'Larger dia pipes'),
  ('Pipe Line Laying (450+ mm)', 'running metre', 650.00, 1100.00, 'Large diameter'),
  ('Manhole Construction', 'per unit', 4000.00, 8000.00, 'Standard brick/RCC manhole'),
  ('Backfilling & Compaction', 'running metre', 60.00, 110.00, 'Refilling trench after pipe laying')
) AS v(item_name, unit, rate_min, rate_max, notes)
WHERE slug = 'nali-drainage';

-- ============ boundary-wall ============
INSERT INTO public.rate_table (category_id, item_name, unit, rate_min, rate_max, city, notes)
SELECT id, item_name, unit, rate_min, rate_max, 'Nagpur', notes FROM public.categories
CROSS JOIN (VALUES
  ('Excavation + Foundation (strip PCC)', 'running metre', 350.00, 550.00, 'Trench + PCC strip footing'),
  ('Excavation + Foundation (column+plinth)', 'running metre', 600.00, 950.00, 'Column footings + plinth beam'),
  ('Brick Masonry Wall (9 inch)', 'sq ft face', 45.00, 60.00, 'Material + labour'),
  ('Brick Masonry Wall (4.5 inch)', 'sq ft face', 28.00, 40.00, 'Half-brick wall'),
  ('Concrete Block Wall', 'sq ft face', 35.00, 50.00, 'Hollow/solid blocks'),
  ('Plaster (one side)', 'sq ft', 12.00, 18.00, 'Cement plaster 12mm'),
  ('Coping', 'running metre', 150.00, 250.00, 'Concrete or stone coping'),
  ('Gate Supply + Installation', 'sq ft of gate', 180.00, 350.00, 'MS/SS gate fabrication + fixing'),
  ('Paint (exterior)', 'sq ft', 10.00, 16.00, 'Weatherproof paint per sq ft')
) AS v(item_name, unit, rate_min, rate_max, notes)
WHERE slug = 'boundary-wall';

-- ============ fabrication ============
INSERT INTO public.rate_table (category_id, item_name, unit, rate_min, rate_max, city, notes)
SELECT id, item_name, unit, rate_min, rate_max, 'Nagpur', notes FROM public.categories
CROSS JOIN (VALUES
  ('Mild Steel Material', 'kg', 75.00, 95.00, 'MS flat/angle/pipe'),
  ('Stainless Steel Material', 'kg', 220.00, 320.00, 'SS 304 grade'),
  ('Aluminium Material', 'kg', 250.00, 350.00, 'Aluminium sections'),
  ('Fabrication Labour', 'kg', 25.00, 40.00, 'Cutting, welding, grinding'),
  ('Primer + Enamel Paint', 'sq ft', 12.00, 20.00, 'Red oxide + enamel 2 coats'),
  ('Powder Coating', 'sq ft', 22.00, 35.00, 'Factory powder coat finish'),
  ('Galvanising', 'kg', 12.00, 20.00, 'Hot-dip galvanising'),
  ('Installation', 'per unit', 1500.00, 4000.00, 'Transport + fixing at site'),
  ('Shed Roofing Sheet (GI/CC)', 'sq ft', 35.00, 55.00, 'GI or colour-coated sheet'),
  ('Polycarbonate Sheet', 'sq ft', 60.00, 100.00, 'Transparent/translucent roofing')
) AS v(item_name, unit, rate_min, rate_max, notes)
WHERE slug = 'fabrication';

-- ============ plumbing ============
INSERT INTO public.rate_table (category_id, item_name, unit, rate_min, rate_max, city, notes)
SELECT id, item_name, unit, rate_min, rate_max, 'Nagpur', notes FROM public.categories
CROSS JOIN (VALUES
  ('New Installation (per point)', 'point', 800.00, 1300.00, 'Water supply point with pipe + fitting'),
  ('Leakage Repair', 'per visit', 500.00, 1500.00, 'Diagnosis + repair per instance'),
  ('Bathroom Fixture Installation', 'per fixture', 600.00, 1200.00, 'Basin, WC, shower installation'),
  ('Kitchen Plumbing', 'per kitchen', 3000.00, 6000.00, 'Sink + drain + dishwasher point'),
  ('Water Tank + Pump', 'per unit', 8000.00, 18000.00, 'Overhead/underground tank + pump set'),
  ('Drainage / Soil Pipe', 'running metre', 200.00, 350.00, 'uPVC 110mm soil pipe'),
  ('Borewell Connection', 'lump sum', 5000.00, 12000.00, 'Connecting borewell to overhead tank'),
  ('CPVC Pipe', 'running metre', 60.00, 90.00, 'CPVC pipe material per metre'),
  ('uPVC Pipe', 'running metre', 45.00, 70.00, 'uPVC pipe material per metre'),
  ('PPR Pipe', 'running metre', 70.00, 100.00, 'PPR pipe material per metre')
) AS v(item_name, unit, rate_min, rate_max, notes)
WHERE slug = 'plumbing';

-- ============ electrical ============
INSERT INTO public.rate_table (category_id, item_name, unit, rate_min, rate_max, city, notes)
SELECT id, item_name, unit, rate_min, rate_max, 'Nagpur', notes FROM public.categories
CROSS JOIN (VALUES
  ('New Wiring (concealed, per point)', 'point', 550.00, 850.00, 'Conduit + wire + switch/socket'),
  ('New Wiring (surface, per point)', 'point', 350.00, 550.00, 'Casing/capping + wire'),
  ('Rewiring (per sq ft)', 'sq ft', 18.00, 30.00, 'Remove old + new concealed wiring'),
  ('Distribution Board', 'per unit', 3500.00, 7000.00, 'MCB board supply + installation'),
  ('Earthing', 'per unit', 3000.00, 6000.00, 'Copper/GI earthing pit'),
  ('Fixture Installation', 'per point', 200.00, 400.00, 'Fan, light, exhaust installation'),
  ('Inverter / Backup Setup', 'lump sum', 8000.00, 20000.00, 'Inverter + battery + wiring'),
  ('Three Phase Connection', 'lump sum', 5000.00, 12000.00, 'Three phase meter + DB setup')
) AS v(item_name, unit, rate_min, rate_max, notes)
WHERE slug = 'electrical';

-- ============ flooring-tiling ============
INSERT INTO public.rate_table (category_id, item_name, unit, rate_min, rate_max, city, notes)
SELECT id, item_name, unit, rate_min, rate_max, 'Nagpur', notes FROM public.categories
CROSS JOIN (VALUES
  ('Vitrified Tiles (material + laying)', 'sq ft', 45.00, 75.00, '2x2 or 2x4 vitrified'),
  ('Ceramic Tiles (material + laying)', 'sq ft', 30.00, 50.00, 'Standard ceramic'),
  ('Granite Flooring', 'sq ft', 80.00, 150.00, 'Polished granite slab'),
  ('Marble Flooring', 'sq ft', 100.00, 200.00, 'Indian marble'),
  ('Kota Stone', 'sq ft', 35.00, 55.00, 'Kota stone natural finish'),
  ('Wooden Laminate', 'sq ft', 60.00, 120.00, 'Laminate with underlay'),
  ('Old Flooring Removal', 'sq ft', 12.00, 22.00, 'Breaking + debris disposal'),
  ('Skirting', 'running ft', 30.00, 55.00, 'Matching tile/stone skirting'),
  ('Wall Tiles (material + laying)', 'sq ft', 40.00, 70.00, 'Bathroom/kitchen wall tiles')
) AS v(item_name, unit, rate_min, rate_max, notes)
WHERE slug = 'flooring-tiling';

-- ============ painting ============
INSERT INTO public.rate_table (category_id, item_name, unit, rate_min, rate_max, city, notes)
SELECT id, item_name, unit, rate_min, rate_max, 'Nagpur', notes FROM public.categories
CROSS JOIN (VALUES
  ('Wall Putty', 'sq ft', 5.00, 9.00, 'JK/Birla wall putty 2 coats'),
  ('Primer', 'sq ft', 3.00, 5.00, 'Water-based primer'),
  ('Distemper Paint', 'sq ft', 6.00, 10.00, 'Acrylic distemper 2 coats'),
  ('Emulsion Paint (standard)', 'sq ft', 10.00, 16.00, 'Asian/Berger emulsion'),
  ('Premium Emulsion', 'sq ft', 16.00, 28.00, 'Royale/Ultima class'),
  ('Texture Paint', 'sq ft', 30.00, 55.00, 'Textured wall finish'),
  ('Exterior Weatherproof', 'sq ft', 12.00, 20.00, 'Apex/weathercoat exterior'),
  ('Wood & Metal Paint', 'sq ft', 15.00, 28.00, 'Enamel/PU on doors, grills'),
  ('Furniture Shifting', 'lump sum', 2000.00, 5000.00, 'Moving + covering furniture')
) AS v(item_name, unit, rate_min, rate_max, notes)
WHERE slug = 'painting';

-- ============ waterproofing ============
INSERT INTO public.rate_table (category_id, item_name, unit, rate_min, rate_max, city, notes)
SELECT id, item_name, unit, rate_min, rate_max, 'Nagpur', notes FROM public.categories
CROSS JOIN (VALUES
  ('Chemical Coating', 'sq ft', 18.00, 30.00, 'Dr. Fixit / SikaFlex type'),
  ('Brick Bat Coba', 'sq ft', 35.00, 55.00, 'Traditional brick bat + IPS'),
  ('Membrane Waterproofing', 'sq ft', 40.00, 65.00, 'APP/SBS membrane + protection'),
  ('Injection Grouting', 'sq ft', 50.00, 90.00, 'PU/epoxy injection for cracks'),
  ('Surface Preparation', 'sq ft', 8.00, 15.00, 'Cleaning, crack filling, priming')
) AS v(item_name, unit, rate_min, rate_max, notes)
WHERE slug = 'waterproofing';

-- ============ false-ceiling-pop ============
INSERT INTO public.rate_table (category_id, item_name, unit, rate_min, rate_max, city, notes)
SELECT id, item_name, unit, rate_min, rate_max, 'Nagpur', notes FROM public.categories
CROSS JOIN (VALUES
  ('POP Ceiling (plain flat)', 'sq ft', 55.00, 75.00, 'POP false ceiling flat finish'),
  ('POP Ceiling (cove/peripheral)', 'sq ft', 70.00, 100.00, 'With L-shaped cove'),
  ('POP Ceiling (multi-level/designer)', 'sq ft', 100.00, 160.00, 'Complex designs'),
  ('Gypsum Board Ceiling', 'sq ft', 65.00, 95.00, 'Gyproc/USG board + framework'),
  ('PVC Ceiling', 'sq ft', 30.00, 50.00, 'PVC panels with frame'),
  ('Grid / Mineral Fibre', 'sq ft', 45.00, 70.00, 'Armstrong type grid ceiling'),
  ('Light Wiring (per point)', 'point', 350.00, 600.00, 'Cove light / spot light wiring'),
  ('Ceiling Paint', 'sq ft', 8.00, 14.00, 'White emulsion on POP/gypsum')
) AS v(item_name, unit, rate_min, rate_max, notes)
WHERE slug = 'false-ceiling-pop';

-- ============ carpentry ============
INSERT INTO public.rate_table (category_id, item_name, unit, rate_min, rate_max, city, notes)
SELECT id, item_name, unit, rate_min, rate_max, 'Nagpur', notes FROM public.categories
CROSS JOIN (VALUES
  ('Modular Kitchen (plywood + laminate)', 'running ft', 1800.00, 2800.00, 'Base + wall units'),
  ('Modular Kitchen (MDF/particle board)', 'running ft', 1200.00, 1800.00, 'Budget modular'),
  ('Wardrobe (plywood + laminate)', 'sq ft', 650.00, 1000.00, 'Including hardware'),
  ('Wardrobe (MDF)', 'sq ft', 400.00, 650.00, 'Budget wardrobe'),
  ('Flush Door (solid wood frame)', 'per unit', 5000.00, 9000.00, 'Flush door supply + installation'),
  ('Window Frame (wood)', 'per unit', 3500.00, 7000.00, 'Sal/teak frame + shutters'),
  ('Bed / Furniture (plywood)', 'per unit', 12000.00, 25000.00, 'King size bed basic'),
  ('TV Unit', 'per unit', 8000.00, 18000.00, 'Wall-mounted / floor-standing'),
  ('Study Table', 'per unit', 5000.00, 12000.00, 'Desk + drawers'),
  ('Wall Panelling', 'sq ft', 120.00, 250.00, 'Decorative veneer/laminate panels')
) AS v(item_name, unit, rate_min, rate_max, notes)
WHERE slug = 'carpentry';
