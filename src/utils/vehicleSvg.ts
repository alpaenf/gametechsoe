import type { Vehicle } from '@/core/Types';

export function renderVehicleSvg(v: Pick<Vehicle, 'category' | 'type' | 'color'>): string {
  const col = v.color || '#dc2626';

  if (v.category === 'moto') {
    return `<svg viewBox="0 0 180 90" aria-hidden="true">
      <circle cx="44" cy="66" r="17" fill="#111" stroke="#64748b" stroke-width="4"/>
      <circle cx="136" cy="66" r="17" fill="#111" stroke="#64748b" stroke-width="4"/>
      <path d="M44 66 L76 42 L116 42 L136 66" stroke="#94a3b8" stroke-width="6" fill="none" stroke-linecap="round"/>
      <path d="M55 44 Q90 22 124 38 L112 52 L60 52 Z" fill="${col}"/>
      <rect x="114" y="25" width="16" height="6" rx="3" fill="#e2e8f0"/>
    </svg>`;
  }

  if (v.category === 'bus') {
    const bodyLen = v.type === 'minibus' ? 124 : 144;
    const xStart = v.type === 'minibus' ? 28 : 18;
    return `<svg viewBox="0 0 180 90" aria-hidden="true">
      <rect x="${xStart}" y="20" width="${bodyLen}" height="44" rx="7" fill="${col}"/>
      <rect x="${xStart + 6}" y="26" width="${bodyLen - 20}" height="15" rx="3" fill="#0f172a"/>
      <rect x="${xStart + bodyLen - 12}" y="25" width="10" height="19" rx="2" fill="#38bdf8"/>
      <rect x="${xStart + 28}" y="15" width="38" height="5" rx="2" fill="#cbd5e1"/>
      <rect x="${xStart}" y="47" width="${bodyLen}" height="5" fill="#f8fafc" opacity="0.85"/>
      <circle cx="48" cy="67" r="13" fill="#111" stroke="#cbd5e1" stroke-width="4"/>
      <circle cx="132" cy="67" r="13" fill="#111" stroke="#cbd5e1" stroke-width="4"/>
    </svg>`;
  }

  if (v.category === 'truck') {
    const cargo =
      v.type === 'box_truck'
        ? `<rect x="20" y="16" width="84" height="46" rx="4" fill="#e2e8f0"/><rect x="20" y="36" width="84" height="7" fill="${col}"/>`
        : v.type === 'dump_truck'
          ? `<polygon points="18,24 102,20 102,60 22,60" fill="#eab308"/>`
          : v.type === 'heavy_truck'
            ? `<rect x="22" y="46" width="82" height="14" rx="2" fill="#334155"/><rect x="44" y="36" width="22" height="10" rx="2" fill="#cbd5e1"/>`
            : `<rect x="20" y="40" width="84" height="20" rx="3" fill="${col}"/>`;

    return `<svg viewBox="0 0 180 90" aria-hidden="true">
      ${cargo}
      <path d="M108 24 L146 24 L158 44 L158 62 L108 62 Z" fill="${col}"/>
      <polygon points="116,30 142,30 150,44 116,44" fill="#0f172a"/>
      <circle cx="48" cy="66" r="14" fill="#111" stroke="#94a3b8" stroke-width="4"/>
      <circle cx="134" cy="66" r="14" fill="#111" stroke="#94a3b8" stroke-width="4"/>
    </svg>`;
  }

  const roof =
    v.type === 'pickup'
      ? `<path d="M68 24 L112 24 L126 42 L68 42 Z" fill="${col}"/><polygon points="74,29 108,29 118,41 74,41" fill="#0f172a"/>`
      : v.type === 'double_cabin'
        ? `<path d="M52 24 L112 24 L128 42 L52 42 Z" fill="${col}"/><polygon points="58,29 108,29 118,41 58,41" fill="#0f172a"/>`
        : v.type === 'hatchback' || v.type === 'lcgc'
          ? `<path d="M40 24 L108 24 L128 42 L32 42 Z" fill="${col}"/><polygon points="46,29 104,29 118,41 40,41" fill="#0f172a"/>`
          : v.type === 'sports_car'
            ? `<path d="M54 28 L108 28 L128 42 L42 42 Z" fill="${col}"/><polygon points="60,32 104,32 118,41 50,41" fill="#0f172a"/><rect x="20" y="32" width="14" height="4" fill="#1e293b"/>`
            : `<path d="M48 24 L114 24 L132 42 L34 42 Z" fill="${col}"/><polygon points="54,29 110,29 122,41 44,41" fill="#0f172a"/>`;

  return `<svg viewBox="0 0 180 90" aria-hidden="true">
    ${roof}
    <rect x="20" y="41" width="140" height="23" rx="6" fill="${col}"/>
    <circle cx="50" cy="66" r="14" fill="#111" stroke="#cbd5e1" stroke-width="4"/>
    <circle cx="130" cy="66" r="14" fill="#111" stroke="#cbd5e1" stroke-width="4"/>
    <rect x="152" y="46" width="8" height="6" rx="2" fill="#fef08a"/>
  </svg>`;
}
