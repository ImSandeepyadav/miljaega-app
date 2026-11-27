/**
 * Icon — line icons taken 1:1 from the MilJaega design (react-native-svg).
 * Each entry is the raw inner SVG markup of the design's icon; we wrap it in an
 * <svg> with the requested stroke color/width so paths render identically.
 * Stroke icons pass `fill={false}` (default); solid glyphs pass `fill`.
 */
import React from 'react';
import { SvgXml } from 'react-native-svg';

type IconDef = { vb?: string; body: string };

const ICONS: Record<string, IconDef> = {
  // navigation / chevrons
  'chevron-left': { body: '<path d="M15 18l-6-6 6-6"/>' },
  'chevron-right': { body: '<path d="M9 6l6 6-6 6"/>' },
  'chevron-down': { body: '<path d="M6 9l6 6 6-6"/>' },
  'arrow-right': { vb: '0 0 26 14', body: '<path d="M2 7h20M17 2l5 5-5 5"/>' },
  plus: { body: '<path d="M12 5v14M5 12h14"/>' },
  close: { body: '<path d="M6 6l12 12M18 6L6 18"/>' },
  check: { body: '<path d="M5 12l5 5L20 6"/>' },
  'check-sm': { body: '<path d="M20 6L9 17l-5-5"/>' },

  // search / camera / mic
  search: { body: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.2-4.2"/>' },
  'search-check': { body: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.2-4.2"/><path d="M8.5 11l2 2 4-4.4"/>' },
  camera: { body: '<path d="M4 8h3l1.6-2h6.8L19 8h1a1 1 0 011 1v9a1 1 0 01-1 1H4a1 1 0 01-1-1V9a1 1 0 011-1z"/><circle cx="12" cy="13" r="3.3"/>' },
  mic: { body: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M6 11a6 6 0 0012 0M12 17v4"/>' },

  // location
  pin: { body: '<path d="M12 21s-6.5-5.7-6.5-10.5a6.5 6.5 0 1113 0C18.5 15.3 12 21 12 21z"/><circle cx="12" cy="10.5" r="2.4"/>' },
  'pin-filled': { body: '<path d="M12 22s7-6.3 7-12a7 7 0 10-14 0c0 5.7 7 12 7 12z"/><circle cx="12" cy="10" r="2.6" fill="#fff" stroke="none"/>' },

  // status / time / info
  clock: { body: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>' },
  'check-circle': { body: '<path d="M9 12l2 2 4-4"/><circle cx="12" cy="12" r="9"/>' },
  'alert-circle': { body: '<circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16h.01"/>' },
  'alert-triangle': { body: '<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9L2 18a2 2 0 001.7 3h16.6a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z"/>' },
  info: { body: '<path d="M12 8v.01M11 12h1v4h1"/><circle cx="12" cy="12" r="9"/>' },
  help: { body: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 015 0c0 1.7-2.5 2-2.5 4M12 17h.01"/>' },
  circle: { body: '<circle cx="12" cy="12" r="9"/>' },
  'circle-lg': { body: '<circle cx="12" cy="12" r="10"/>' },

  // trust
  shield: { body: '<path d="M12 2l7 3v6c0 5-3.5 8-7 9-3.5-1-7-4-7-9V5z"/><path d="M9 12l2 2 4-4"/>' },
  lock: { body: '<rect x="4" y="10" width="16" height="10" rx="2"/><path d="M8 10V7a4 4 0 018 0v3"/>' },
  'badge-check': { body: '<path d="M12 1l2.4 2.1 3.1-.5 1.3 2.9 2.9 1.3-.5 3.1L23 12l-2.3 2.1.5 3.1-2.9 1.3-1.3 2.9-3.1-.5L12 23l-2.4-2.1-3.1.5-1.3-2.9L2.3 17.2l.5-3.1L1 12l2.3-2.1-.5-3.1L5.7 5.5 7 2.6l3.1.5z"/><path d="M8 12l2.5 2.5L16 9"/>' },
  star: { body: '<path d="M12 2l2.9 6 6.6.6-5 4.3 1.5 6.5L12 16l-6 3.4 1.5-6.5-5-4.3 6.6-.6z"/>' },
  heart: { body: '<path d="M12 21s-7-4.5-9.5-9C1 8.5 3 5 6.5 5 9 5 12 8 12 8s3-3 5.5-3C21 5 23 8.5 21.5 12c-2.5 4.5-9.5 9-9.5 9z"/>' },
  gift: { body: '<path d="M20 12v10H4V12"/><path d="M2 7h20v5H2z"/><path d="M12 22V7M12 7H7.5a2.5 2.5 0 010-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 000-5C13 2 12 7 12 7z"/>' },
  refresh: { body: '<path d="M21 12a9 9 0 11-3-6.7L21 8"/><path d="M21 3v5h-5"/>' },

  // tab bar / nav
  home: { body: '<path d="M4 11l8-7 8 7"/><path d="M6 10v9h12v-9"/>' },
  menu: { body: '<path d="M4 6h16M4 12h16M4 18h10"/>' },
  box: { body: '<path d="M6 4h12l1 4H5z"/><path d="M5 8v11h14V8"/>' },
  'box-line': { body: '<path d="M6 4h12l1 4H5z"/><path d="M5 8v11h14V8"/><path d="M9 12h6"/>' },
  bag: { body: '<path d="M3 9l1-5h16l1 5"/><path d="M4 9v11h16V9"/><path d="M9 9v0M15 9v0"/>' },
  user: { body: '<circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 4-6 8-6s8 2 8 6"/>' },
  bell: { body: '<path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 01-3.4 0"/>' },
  rupee: { body: '<path d="M12 1v22M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/>' },
  cart: { body: '<circle cx="6" cy="17" r="3"/><circle cx="18" cy="17" r="3"/><path d="M6 17h6l3-6h3M9 11l3 6"/>' },

  // misc
  card: { body: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 10h18"/>' },
  phone: { body: '<path d="M4 4h4l2 5-2.5 1.5a11 11 0 005 5L14 12l5 2v4a2 2 0 01-2 2A15 15 0 013 6a2 2 0 011-2z"/>' },
  bolt: { body: '<path d="M13 2L4.5 13.5H11l-1 8.5L19.5 10H13z"/>' },
  'trending-up': { body: '<path d="M3 17l6-6 4 4 7-8"/><path d="M21 7v4h-4"/>' },
  file: { body: '<path d="M14 3v4a1 1 0 001 1h4"/><path d="M17 21H7a2 2 0 01-2-2V5a2 2 0 012-2h7l5 5v11a2 2 0 01-2 2z"/>' },
  download: { body: '<path d="M12 3v12M8 11l4 4 4-4M5 21h14"/>' },
  share: { body: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>' },
  send: { body: '<path d="M4 12l16-8-5 16-3-6-8-2z"/>' },
  briefcase: { body: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 012-2h4a2 2 0 012 2v2"/>' },
  target: { body: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>' },
  settings: { body: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/>' },
  cpu: { body: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M3 10h3M3 14h3M18 10h3M18 14h3M10 3v3M14 3v3"/>' },
  sparkles: { body: '<path d="M12 3l1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8z"/><path d="M18 15l.9 2.1L21 18l-2.1.9L18 21l-.9-2.1L15 18l2.1-.9z"/>' },
  upload: { body: '<path d="M12 3v12M8 11l4 4 4-4M5 21h14"/>' },
  grid: { body: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3M21 21v-3M17 21h4"/>' },
  layout: { body: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>' },
  wrench: { body: '<path d="M14.7 6.3a4 4 0 01-5.4 5.4L4 17v3h3l5.3-5.3a4 4 0 005.4-5.4l-2.6 2.6-2.8-.5-.5-2.8z"/>' },
};

interface Props {
  name: keyof typeof ICONS | string;
  size?: number;
  color: string;
  strokeWidth?: number;
  fill?: boolean;
}

export function Icon({ name, size = 24, color, strokeWidth = 2, fill = false }: Props) {
  const def = ICONS[name] ?? ICONS.circle;
  const vb = def.vb ?? '0 0 24 24';
  const stroke = fill ? 'none' : color;
  const f = fill ? color : 'none';
  const xml = `<svg viewBox="${vb}" fill="${f}" stroke="${stroke}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">${def.body}</svg>`;
  return <SvgXml xml={xml} width={size} height={size} />;
}
