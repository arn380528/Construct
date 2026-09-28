/**
 * Maps category icon strings (from the database) to lucide-react icon names.
 * Some seeded icon names like 'brick-wall' may not exist in the installed
 * lucide version, so we provide safe fallbacks.
 */
import {
  Home,
  Hammer,
  Waves,
  Cog,
  Droplets,
  Zap,
  LayoutGrid,
  PaintRoller,
  Umbrella,
  Layers,
  Ruler,
  HardHat,
  type LucideIcon,
} from 'lucide-react';

const iconMap: Record<string, LucideIcon> = {
  home: Home,
  hammer: Hammer,
  waves: Waves,
  'brick-wall': HardHat, // lucide doesn't have brick-wall, use HardHat as fallback
  cog: Cog,
  droplets: Droplets,
  zap: Zap,
  'layout-grid': LayoutGrid,
  'paint-roller': PaintRoller,
  umbrella: Umbrella,
  layers: Layers,
  ruler: Ruler,
};

export function getCategoryIcon(iconName: string | null): LucideIcon {
  if (!iconName) return HardHat;
  return iconMap[iconName] ?? HardHat;
}
