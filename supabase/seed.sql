insert into public.categories (slug, name, icon, sort_order) values
  ('house-construction', 'House Construction', 'home', 1),
  ('renovation',         'Renovation',         'hammer', 2),
  ('nali-drainage',      'Nali / Drainage',    'waves', 3),
  ('boundary-wall',      'Boundary Wall',      'brick-wall', 4),
  ('fabrication',        'Fabrication (Gates, Grills, Sheds)', 'cog', 5),
  ('plumbing',           'Plumbing',           'droplets', 6),
  ('electrical',         'Electrical',         'zap', 7),
  ('flooring-tiling',    'Flooring & Tiling',  'layout-grid', 8),
  ('painting',           'Painting',           'paint-roller', 9),
  ('waterproofing',      'Waterproofing',      'umbrella', 10),
  ('false-ceiling-pop',  'False Ceiling / POP','layers', 11),
  ('carpentry',          'Carpentry',          'ruler', 12)
on conflict (slug) do nothing;
