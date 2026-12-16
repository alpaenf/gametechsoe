import type { PaintFinish } from '@/core/Types';

export interface PaintSwatch {
  name: string;
  hex: string;
}

export const PAINT_SWATCHES: readonly PaintSwatch[] = [
  { name: 'Crimson Red', hex: '#dc2626' },
  { name: 'Ocean Blue', hex: '#2563eb' },
  { name: 'Pearl White', hex: '#e2e8f0' },
  { name: 'Obsidian Black', hex: '#1e293b' },
  { name: 'Solar Amber', hex: '#f59e0b' },
  { name: 'Emerald Green', hex: '#059669' },
  { name: 'Titanium Silver', hex: '#94a3b8' },
  { name: 'Midnight Purple', hex: '#7c3aed' },
  { name: 'Sunset Orange', hex: '#ea580c' },
  { name: 'Sandstone Gold', hex: '#ca8a04' },
];

export const PAINT_FINISHES: readonly { id: PaintFinish; label: string }[] = [
  { id: 'gloss', label: 'Gloss Metallic' },
  { id: 'matte', label: 'Stealth Matte' },
];
