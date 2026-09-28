-- Migration 0004: Category form schemas
-- Each category gets a JSON form_schema defining category-specific fields.

-- house-construction
update public.categories set form_schema = '{
  "version": 1,
  "fields": [
    {"key":"plot_area_sqft","label":"Plot area","type":"number","required":true,"unit":"sq ft","min":100},
    {"key":"builtup_area_sqft","label":"Total built-up area (all floors)","type":"number","required":true,"unit":"sq ft","min":100},
    {"key":"floors","label":"Floors","type":"select","required":true,"options":[{"value":"ground_only","label":"Ground only"},{"value":"g_plus_1","label":"G+1"},{"value":"g_plus_2","label":"G+2"},{"value":"g_plus_3_or_more","label":"G+3 or more"}]},
    {"key":"bhk","label":"BHK","type":"select","options":[{"value":"1","label":"1 BHK"},{"value":"2","label":"2 BHK"},{"value":"3","label":"3 BHK"},{"value":"4","label":"4 BHK"},{"value":"5_plus","label":"5+ BHK"}]},
    {"key":"structure_type","label":"Structure type","type":"select","options":[{"value":"rcc_framed","label":"RCC framed structure"},{"value":"load_bearing","label":"Load-bearing walls"},{"value":"not_sure","label":"Not sure"}]},
    {"key":"wall_material","label":"Wall material","type":"select","options":[{"value":"red_brick","label":"Red brick"},{"value":"fly_ash_brick","label":"Fly-ash brick"},{"value":"aac_block","label":"AAC block"},{"value":"concrete_block","label":"Concrete block"},{"value":"not_sure","label":"Not sure"}]},
    {"key":"finish_grade","label":"Finish grade","type":"radio","required":true,"options":[{"value":"basic","label":"Basic"},{"value":"standard","label":"Standard"},{"value":"premium","label":"Premium"}]},
    {"key":"scope","label":"Scope","type":"radio","required":true,"options":[{"value":"turnkey","label":"Complete (material + labour)"},{"value":"labour_only","label":"Labour only"}]},
    {"key":"plan_approved","label":"Building plan approved by the authority?","type":"boolean"},
    {"key":"soil_report_available","label":"Soil test report available?","type":"boolean"},
    {"key":"include_boundary_wall","label":"Include boundary wall?","type":"boolean"}
  ]
}'::jsonb where slug = 'house-construction';

-- renovation
update public.categories set form_schema = '{
  "version": 1,
  "fields": [
    {"key":"property_type","label":"Property type","type":"select","required":true,"options":[{"value":"flat","label":"Flat/apartment"},{"value":"independent_house","label":"Independent house"},{"value":"shop_commercial","label":"Shop/commercial"}]},
    {"key":"renovation_scope","label":"Renovation scope","type":"multiselect","required":true,"options":[{"value":"structural_changes","label":"Structural changes"},{"value":"flooring","label":"Flooring"},{"value":"painting","label":"Painting"},{"value":"plumbing","label":"Plumbing"},{"value":"electrical","label":"Electrical"},{"value":"kitchen","label":"Kitchen"},{"value":"bathrooms","label":"Bathrooms"},{"value":"roof_terrace","label":"Roof/terrace"},{"value":"false_ceiling","label":"False ceiling"},{"value":"doors_windows","label":"Doors & windows"}]},
    {"key":"area_sqft","label":"Area","type":"number","required":true,"unit":"sq ft"},
    {"key":"property_age_years","label":"Property age","type":"number","unit":"years"},
    {"key":"scope","label":"Scope","type":"radio","options":[{"value":"turnkey","label":"Complete (material + labour)"},{"value":"labour_only","label":"Labour only"}]},
    {"key":"demolition_needed","label":"Demolition / breaking work needed?","type":"boolean"},
    {"key":"occupied_during_work","label":"Will people stay in the property during work?","type":"boolean"}
  ]
}'::jsonb where slug = 'renovation';

-- nali-drainage
update public.categories set form_schema = '{
  "version": 1,
  "fields": [
    {"key":"drain_type","label":"Drain type","type":"select","required":true,"options":[{"value":"open_nali","label":"Open nali"},{"value":"covered_rcc_drain","label":"Covered RCC drain"},{"value":"underground_pipe","label":"Underground pipe line"},{"value":"stormwater_drain","label":"Storm-water drain"}]},
    {"key":"length_m","label":"Length","type":"number","required":true,"unit":"m"},
    {"key":"width_mm","label":"Width","type":"number","unit":"mm","showIf":{"key":"drain_type","in":["open_nali","covered_rcc_drain","stormwater_drain"]}},
    {"key":"depth_mm","label":"Depth","type":"number","unit":"mm","showIf":{"key":"drain_type","in":["open_nali","covered_rcc_drain","stormwater_drain"]}},
    {"key":"pipe_diameter_mm","label":"Pipe diameter","type":"select","showIf":{"key":"drain_type","equals":"underground_pipe"},"options":[{"value":"100","label":"100mm"},{"value":"150","label":"150mm"},{"value":"200","label":"200mm"},{"value":"300","label":"300mm"},{"value":"450_plus","label":"450mm+"}]},
    {"key":"material","label":"Material","type":"select","options":[{"value":"brick_masonry","label":"Brick masonry"},{"value":"pcc_rcc","label":"PCC/RCC"},{"value":"precast_hume_pipe","label":"Precast/hume pipe"},{"value":"pvc_pipe","label":"PVC pipe"},{"value":"not_sure","label":"Not sure"}]},
    {"key":"manholes_count","label":"Number of manholes","type":"number","min":0},
    {"key":"demolish_old_drain","label":"Remove/break existing drain?","type":"boolean"},
    {"key":"outlet","label":"Outlet","type":"select","options":[{"value":"municipal_drain","label":"Municipal drain"},{"value":"soak_pit","label":"Soak pit"},{"value":"septic_tank","label":"Septic tank"},{"value":"not_sure","label":"Not sure"}]}
  ]
}'::jsonb where slug = 'nali-drainage';

-- boundary-wall
update public.categories set form_schema = '{
  "version": 1,
  "fields": [
    {"key":"length_m","label":"Length","type":"number","required":true,"unit":"m"},
    {"key":"height_ft","label":"Height","type":"number","required":true,"unit":"ft"},
    {"key":"wall_type","label":"Wall type","type":"select","required":true,"options":[{"value":"brick_masonry","label":"Brick masonry"},{"value":"concrete_block","label":"Concrete block"},{"value":"precast_panel","label":"Precast panel"},{"value":"stone_masonry","label":"Stone masonry"}]},
    {"key":"wall_thickness","label":"Wall thickness","type":"select","options":[{"value":"nine_inch","label":"9 inch"},{"value":"four_and_half_inch","label":"4.5 inch"},{"value":"not_sure","label":"Not sure"}]},
    {"key":"foundation_type","label":"Foundation type","type":"select","options":[{"value":"strip_pcc","label":"Strip / PCC"},{"value":"column_footing_plinth_beam","label":"Column footings + plinth beam"},{"value":"not_sure","label":"Not sure"}]},
    {"key":"plaster_both_sides","label":"Plaster both sides?","type":"boolean"},
    {"key":"top_finish","label":"Top finish","type":"select","options":[{"value":"none","label":"None"},{"value":"coping","label":"Coping"},{"value":"barbed_wire","label":"Barbed wire"},{"value":"iron_grill","label":"Iron grill"}]},
    {"key":"include_gate","label":"Include gate?","type":"boolean"},
    {"key":"gate_width_ft","label":"Gate width","type":"number","unit":"ft","showIf":{"key":"include_gate","equals":true}},
    {"key":"paint_included","label":"Paint included?","type":"boolean"},
    {"key":"materials_supplied_by","label":"Materials supplied by","type":"radio","options":[{"value":"client","label":"I will supply materials"},{"value":"contractor","label":"Contractor supplies materials"},{"value":"mixed","label":"Mixed / discuss"}]}
  ]
}'::jsonb where slug = 'boundary-wall';

-- fabrication
update public.categories set form_schema = '{
  "version": 1,
  "fields": [
    {"key":"item_type","label":"Item type","type":"select","required":true,"options":[{"value":"main_gate","label":"Main gate"},{"value":"window_grill","label":"Window grill"},{"value":"shed_roofing","label":"Shed/roofing"},{"value":"staircase_railing","label":"Staircase railing"},{"value":"steel_staircase","label":"Steel staircase"},{"value":"mezzanine_platform","label":"Mezzanine/platform"},{"value":"other","label":"Other"}]},
    {"key":"material","label":"Material","type":"select","required":true,"options":[{"value":"mild_steel","label":"Mild steel"},{"value":"stainless_steel","label":"Stainless steel"},{"value":"aluminium","label":"Aluminium"}]},
    {"key":"length_ft","label":"Length","type":"number","required":true,"unit":"ft"},
    {"key":"height_ft","label":"Height / width","type":"number","unit":"ft"},
    {"key":"quantity","label":"Quantity","type":"number","required":true,"min":1},
    {"key":"shed_roof_sheet","label":"Roof sheet type","type":"select","showIf":{"key":"item_type","equals":"shed_roofing"},"options":[{"value":"gi_sheet","label":"GI sheet"},{"value":"colour_coated","label":"Colour coated"},{"value":"polycarbonate","label":"Polycarbonate"},{"value":"not_sure","label":"Not sure"}]},
    {"key":"finish","label":"Finish","type":"select","options":[{"value":"primer_only","label":"Primer only"},{"value":"enamel_paint","label":"Enamel paint"},{"value":"powder_coating","label":"Powder coating"},{"value":"galvanised","label":"Galvanised"}]},
    {"key":"design_complexity","label":"Design complexity","type":"radio","options":[{"value":"simple","label":"Simple"},{"value":"standard","label":"Standard"},{"value":"decorative","label":"Decorative"}]},
    {"key":"has_drawing","label":"Do you already have a design / drawing?","type":"boolean"},
    {"key":"installation_included","label":"Installation included?","type":"boolean"}
  ]
}'::jsonb where slug = 'fabrication';

-- plumbing
update public.categories set form_schema = '{
  "version": 1,
  "fields": [
    {"key":"work_type","label":"Work type","type":"multiselect","required":true,"options":[{"value":"new_installation","label":"New installation"},{"value":"leakage_repair","label":"Leakage repair"},{"value":"bathroom_fittings","label":"Bathroom fittings"},{"value":"kitchen_plumbing","label":"Kitchen plumbing"},{"value":"water_tank_pump","label":"Water tank/pump"},{"value":"drainage_soil_pipe","label":"Drainage/soil pipe"},{"value":"borewell_connection","label":"Borewell connection"}]},
    {"key":"property_status","label":"Property status","type":"radio","options":[{"value":"new_construction","label":"New construction"},{"value":"existing_building","label":"Existing building"}]},
    {"key":"bathrooms_count","label":"Number of bathrooms","type":"number","min":0},
    {"key":"kitchens_count","label":"Number of kitchens","type":"number","min":0},
    {"key":"floors_count","label":"Number of floors","type":"number","min":1},
    {"key":"pipe_material","label":"Pipe material","type":"select","options":[{"value":"cpvc","label":"CPVC"},{"value":"upvc","label":"UPVC"},{"value":"ppr","label":"PPR"},{"value":"gi","label":"GI"},{"value":"not_sure","label":"Not sure"}]},
    {"key":"concealed","label":"Concealed pipes (inside walls)?","type":"boolean"},
    {"key":"fixtures_supplied_by","label":"Fixtures supplied by","type":"radio","options":[{"value":"client","label":"I will supply fixtures"},{"value":"contractor","label":"Contractor supplies fixtures"},{"value":"mixed","label":"Mixed / discuss"}]}
  ]
}'::jsonb where slug = 'plumbing';

-- electrical
update public.categories set form_schema = '{
  "version": 1,
  "fields": [
    {"key":"work_type","label":"Work type","type":"multiselect","required":true,"options":[{"value":"new_wiring","label":"New wiring"},{"value":"rewiring","label":"Rewiring"},{"value":"add_points","label":"Add points"},{"value":"distribution_board","label":"Distribution board"},{"value":"earthing","label":"Earthing"},{"value":"fixture_installation","label":"Fixture installation"},{"value":"inverter_backup","label":"Inverter/backup"}]},
    {"key":"property_status","label":"Property status","type":"radio","options":[{"value":"new_construction","label":"New construction"},{"value":"existing_building","label":"Existing building"}]},
    {"key":"area_sqft","label":"Area","type":"number","unit":"sq ft"},
    {"key":"rooms_count","label":"Number of rooms","type":"number"},
    {"key":"points_estimate","label":"Approximate number of points","type":"number","help":"Approximate number of light, fan and plug points"},
    {"key":"wiring_style","label":"Wiring style","type":"select","options":[{"value":"concealed_conduit","label":"Concealed conduit"},{"value":"surface_casing","label":"Surface casing"},{"value":"not_sure","label":"Not sure"}]},
    {"key":"phase","label":"Phase","type":"select","options":[{"value":"single_phase","label":"Single phase"},{"value":"three_phase","label":"Three phase"},{"value":"not_sure","label":"Not sure"}]},
    {"key":"materials_supplied_by","label":"Materials supplied by","type":"radio","options":[{"value":"client","label":"I will supply materials"},{"value":"contractor","label":"Contractor supplies materials"},{"value":"mixed","label":"Mixed / discuss"}]}
  ]
}'::jsonb where slug = 'electrical';

-- flooring-tiling
update public.categories set form_schema = '{
  "version": 1,
  "fields": [
    {"key":"area_sqft","label":"Area","type":"number","required":true,"unit":"sq ft"},
    {"key":"flooring_type","label":"Flooring type","type":"select","required":true,"options":[{"value":"vitrified","label":"Vitrified"},{"value":"ceramic","label":"Ceramic"},{"value":"granite","label":"Granite"},{"value":"marble","label":"Marble"},{"value":"kota_stone","label":"Kota stone"},{"value":"wooden_laminate","label":"Wooden laminate"},{"value":"not_decided","label":"Not decided"}]},
    {"key":"areas","label":"Areas","type":"multiselect","options":[{"value":"living_bedrooms","label":"Living/bedrooms"},{"value":"kitchen","label":"Kitchen"},{"value":"bathrooms","label":"Bathrooms"},{"value":"balcony_terrace","label":"Balcony/terrace"},{"value":"parking_outdoor","label":"Parking/outdoor"}]},
    {"key":"remove_old_flooring","label":"Remove old flooring?","type":"boolean"},
    {"key":"skirting","label":"Skirting?","type":"boolean"},
    {"key":"wall_tiles","label":"Wall tiles?","type":"boolean"},
    {"key":"wall_tiles_area_sqft","label":"Wall tiles area","type":"number","unit":"sq ft","showIf":{"key":"wall_tiles","equals":true}},
    {"key":"materials_supplied_by","label":"Materials supplied by","type":"radio","options":[{"value":"client","label":"I will supply materials"},{"value":"contractor","label":"Contractor supplies materials"},{"value":"mixed","label":"Mixed / discuss"}]}
  ]
}'::jsonb where slug = 'flooring-tiling';

-- painting
update public.categories set form_schema = '{
  "version": 1,
  "fields": [
    {"key":"paint_scope","label":"Paint scope","type":"select","required":true,"options":[{"value":"interior","label":"Interior"},{"value":"exterior","label":"Exterior"},{"value":"both","label":"Both"}]},
    {"key":"carpet_area_sqft","label":"Carpet area","type":"number","required":true,"unit":"sq ft","help":"Approximate carpet area; wall area is estimated from this"},
    {"key":"floors_count","label":"Number of floors","type":"number","min":1},
    {"key":"paint_type","label":"Paint type","type":"select","options":[{"value":"distemper","label":"Distemper"},{"value":"emulsion","label":"Emulsion"},{"value":"premium_emulsion","label":"Premium emulsion"},{"value":"texture","label":"Texture"},{"value":"weatherproof_exterior","label":"Weatherproof exterior"}]},
    {"key":"putty_required","label":"Putty required?","type":"boolean"},
    {"key":"primer_required","label":"Primer required?","type":"boolean"},
    {"key":"ceiling_included","label":"Ceiling included?","type":"boolean"},
    {"key":"wood_metal_paint","label":"Wood/metal paint?","type":"boolean"},
    {"key":"furniture_shifting","label":"Furniture shifting?","type":"boolean"},
    {"key":"materials_supplied_by","label":"Materials supplied by","type":"radio","options":[{"value":"client","label":"I will supply materials"},{"value":"contractor","label":"Contractor supplies materials"},{"value":"mixed","label":"Mixed / discuss"}]}
  ]
}'::jsonb where slug = 'painting';

-- waterproofing
update public.categories set form_schema = '{
  "version": 1,
  "fields": [
    {"key":"areas","label":"Areas","type":"multiselect","required":true,"options":[{"value":"roof_terrace","label":"Roof/terrace"},{"value":"bathroom","label":"Bathroom"},{"value":"basement","label":"Basement"},{"value":"external_wall","label":"External wall"},{"value":"water_tank","label":"Water tank"},{"value":"balcony","label":"Balcony"}]},
    {"key":"area_sqft","label":"Area","type":"number","required":true,"unit":"sq ft"},
    {"key":"issue_status","label":"Issue status","type":"radio","required":true,"options":[{"value":"preventive","label":"Preventive (no leakage yet)"},{"value":"existing_leakage","label":"Existing leakage"}]},
    {"key":"method","label":"Method","type":"select","options":[{"value":"chemical_coating","label":"Chemical coating"},{"value":"brick_bat_coba","label":"Brick bat coba"},{"value":"membrane","label":"Membrane"},{"value":"injection_grouting","label":"Injection grouting"},{"value":"not_sure","label":"Not sure"}]},
    {"key":"warranty_expected","label":"Warranty expected","type":"select","options":[{"value":"none","label":"None"},{"value":"five_years","label":"5 years"},{"value":"ten_years","label":"10 years"}]},
    {"key":"materials_supplied_by","label":"Materials supplied by","type":"radio","options":[{"value":"client","label":"I will supply materials"},{"value":"contractor","label":"Contractor supplies materials"},{"value":"mixed","label":"Mixed / discuss"}]}
  ]
}'::jsonb where slug = 'waterproofing';

-- false-ceiling-pop
update public.categories set form_schema = '{
  "version": 1,
  "fields": [
    {"key":"area_sqft","label":"Area","type":"number","required":true,"unit":"sq ft"},
    {"key":"ceiling_type","label":"Ceiling type","type":"select","required":true,"options":[{"value":"pop","label":"POP"},{"value":"gypsum_board","label":"Gypsum board"},{"value":"pvc","label":"PVC"},{"value":"grid_mineral_fibre","label":"Grid / mineral fibre"}]},
    {"key":"design_style","label":"Design style","type":"select","options":[{"value":"plain_flat","label":"Plain/flat"},{"value":"cove_peripheral","label":"Cove/peripheral"},{"value":"multi_level","label":"Multi-level"},{"value":"designer","label":"Designer"}]},
    {"key":"rooms_count","label":"Number of rooms","type":"number"},
    {"key":"ceiling_height_ft","label":"Ceiling height","type":"number","unit":"ft"},
    {"key":"light_wiring_included","label":"Light wiring included?","type":"boolean"},
    {"key":"paint_included","label":"Paint included?","type":"boolean"}
  ]
}'::jsonb where slug = 'false-ceiling-pop';

-- carpentry
update public.categories set form_schema = '{
  "version": 1,
  "fields": [
    {"key":"items","label":"Items","type":"multiselect","required":true,"options":[{"value":"modular_kitchen","label":"Modular kitchen"},{"value":"wardrobe","label":"Wardrobe"},{"value":"doors","label":"Doors"},{"value":"windows","label":"Windows"},{"value":"bed_furniture","label":"Bed/furniture"},{"value":"tv_unit","label":"TV unit"},{"value":"study_table","label":"Study table"},{"value":"wall_panelling","label":"Wall panelling"}]},
    {"key":"material","label":"Material","type":"select","options":[{"value":"plywood","label":"Plywood"},{"value":"solid_wood","label":"Solid wood"},{"value":"mdf_particle_board","label":"MDF/particle board"},{"value":"not_decided","label":"Not decided"}]},
    {"key":"finish","label":"Finish","type":"select","options":[{"value":"laminate","label":"Laminate"},{"value":"veneer","label":"Veneer"},{"value":"paint_pu","label":"Paint/PU"},{"value":"not_decided","label":"Not decided"}]},
    {"key":"hardware_quality","label":"Hardware quality","type":"select","options":[{"value":"standard","label":"Standard"},{"value":"branded_premium","label":"Branded/premium"},{"value":"not_decided","label":"Not decided"}]},
    {"key":"size_notes","label":"Size notes","type":"textarea","placeholder":"e.g. 2 wardrobes, 6 ft x 7 ft each"},
    {"key":"materials_supplied_by","label":"Materials supplied by","type":"radio","options":[{"value":"client","label":"I will supply materials"},{"value":"contractor","label":"Contractor supplies materials"},{"value":"mixed","label":"Mixed / discuss"}]}
  ]
}'::jsonb where slug = 'carpentry';
