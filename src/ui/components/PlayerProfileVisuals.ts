import type { PlayerCharacterId, PlayerGender } from '@/core/Types';

export const PLAYER_CHARACTERS: ReadonlyArray<{
  id: PlayerCharacterId;
  name: string;
  description: string;
}> = [
  { id: 'street', name: 'Anak Jalanan', description: 'Jaket santai dan kacamata' },
  { id: 'mechanic', name: 'Mekanik', description: 'Overall bengkel dan kunci' },
  { id: 'executive', name: 'Eksekutif', description: 'Jas rapi untuk pemilik usaha' },
];

const PORTRAIT_PALETTES: Record<PlayerCharacterId, {
  background: string;
  outfit: string;
  accent: string;
  hair: string;
}> = {
  street: { background: '#3a2b17', outfit: '#f59e0b', accent: '#fcd34d', hair: '#211711' },
  mechanic: { background: '#172b45', outfit: '#2563eb', accent: '#93c5fd', hair: '#211711' },
  executive: { background: '#243147', outfit: '#172033', accent: '#fbbf24', hair: '#211711' },
};

export function renderPlayerPortrait(
  gender: PlayerGender,
  character: PlayerCharacterId,
): string {
  const palette = PORTRAIT_PALETTES[character];
  const hair = gender === 'female'
    ? `<path d="M21 35c0-15 8-23 19-23s19 8 19 23v10H21z" fill="${palette.hair}"/><path d="M22 35c-2 12 0 24 6 29V40zM58 35c2 12 0 24-6 29V40z" fill="${palette.hair}"/>`
    : `<path d="M23 34c0-13 7-21 17-21s17 8 17 21l-4-5c-7 2-18 2-27 0z" fill="${palette.hair}"/>`;

  return `<svg viewBox="0 0 80 80" aria-hidden="true" focusable="false">
    <rect width="80" height="80" rx="18" fill="${palette.background}"/>
    <path d="M9 80c2-18 13-27 31-27s29 9 31 27" fill="${palette.outfit}"/>
    <path d="m33 53 7 10 7-10-7-4z" fill="${palette.accent}"/>
    <rect x="35" y="43" width="10" height="13" rx="4" fill="#b9784e"/>
    ${hair}
    <path d="M25 33c0-12 6-18 15-18s15 6 15 18v9c0 10-7 17-15 17s-15-7-15-17z" fill="#d89a6b"/>
    <path d="M25 35c1-4 4-7 8-8 7 4 15 4 22 1v-5c-4-8-10-12-17-12-10 0-17 8-17 20l4 4z" fill="${palette.hair}"/>
    <path d="M31 38h4M45 38h4" stroke="#302019" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M36 47c2 2 6 2 8 0" fill="none" stroke="#75452f" stroke-width="1.8" stroke-linecap="round"/>
    ${character === 'street' ? '<path d="M27 37h10v7H27zM43 37h10v7H43zM37 39h6" fill="none" stroke="#172033" stroke-width="2"/>' : ''}
    ${character === 'mechanic' ? '<path d="m51 58 5 5m-1-9 4 4-8 8-4-4z" fill="none" stroke="#dbeafe" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' : ''}
  </svg>`;
}
