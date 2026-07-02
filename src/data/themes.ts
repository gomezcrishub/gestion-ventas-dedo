/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ThemeConfig } from '../types';

export const THEMES: ThemeConfig[] = [
  {
    id: 'esmeralda',
    name: 'Edición Nacional (Crema)',
    description: 'Estilo editorial tradicional. Fondo crema (#F9F8F6), texto negro carbón, remates serif de la prensa clásica y acentos azul tintero.',
    bgMain: 'bg-[#F9F8F6] text-[#1A1A1A] transition-colors duration-300 min-h-screen',
    bgCard: 'bg-white border border-[#1A1A1A]/10 shadow-xs rounded-lg transition-all',
    borderClass: 'border-[#1A1A1A]/10',
    textPrimary: 'text-[#1A1A1A]',
    textSecondary: 'text-[#1A1A1A]/60',
    accentColor: 'blue',
    accentBg: 'bg-[#1A1A1A]',
    accentText: 'text-white',
    accentHover: 'hover:bg-neutral-800',
    headerBg: 'bg-white border-b border-[#1A1A1A]/10 text-[#1A1A1A]',
    badgeClass: 'bg-[#1A1A1A]/5 text-[#1A1A1A] border border-[#1A1A1A]/15',
    inputBg: 'bg-transparent border-[#1A1A1A]/15 focus:bg-white focus:border-[#1A1A1A] transition-all',
    divider: 'border-[#1A1A1A]/10',
    timelineLine: 'bg-[#1A1A1A]/20'
  },
  {
    id: 'oceano',
    name: 'Edición Nocturna (Carbono)',
    description: 'Versión del editorial de prensa nocturna. Fondo pizarra profunda con un fuerte contraste tipográfico en color tiza y blanco nítido.',
    bgMain: 'bg-[#121212] text-[#E0E0E0] transition-colors duration-300 min-h-screen',
    bgCard: 'bg-[#1A1A1A] border border-white/10 shadow-sm rounded-lg transition-all',
    borderClass: 'border-white/10',
    textPrimary: 'text-[#FFFFFF]',
    textSecondary: 'text-zinc-400',
    accentColor: 'zinc',
    accentBg: 'bg-white',
    accentText: 'text-black',
    accentHover: 'hover:bg-zinc-200',
    headerBg: 'bg-[#0F0F0F] border-b border-white/15 text-white',
    badgeClass: 'bg-zinc-800 text-zinc-100 border border-zinc-700',
    inputBg: 'bg-transparent border-white/20 focus:bg-zinc-800/20 focus:border-white transition-all',
    divider: 'border-white/10',
    timelineLine: 'bg-white/20'
  },
  {
    id: 'ambar',
    name: 'Suplemento Siena (Vintage)',
    description: 'Estilo de suplemento literario de época. Tonalidades de papel siena y pátina sepia que transmiten nostalgia y confort de lectura.',
    bgMain: 'bg-[#EFECE5] text-[#2E2822] transition-colors duration-300 min-h-screen',
    bgCard: 'bg-[#FAF8F4] border border-[#2E2822]/15 shadow-xs rounded-lg transition-all',
    borderClass: 'border-[#2E2822]/15',
    textPrimary: 'text-[#2E2822]',
    textSecondary: 'text-[#2E2822]/65',
    accentColor: 'stone',
    accentBg: 'bg-[#2E2822]',
    accentText: 'text-white',
    accentHover: 'hover:bg-[#423A31]',
    headerBg: 'bg-[#2E2822] text-[#EFECE5]',
    badgeClass: 'bg-amber-100/50 text-amber-900 border border-amber-300/60',
    inputBg: 'bg-transparent border-[#2E2822]/20 focus:bg-white focus:border-[#2E2822] transition-all',
    divider: 'border-[#2E2822]/15',
    timelineLine: 'bg-[#2E2822]/20'
  },
  {
    id: 'cyber',
    name: 'Gaceta Salvia (Botánica)',
    description: 'Un matiz orgánico y académico inspirado en catálogos del siglo XIX. Fondo pálido de lino y salvia tintero suave.',
    bgMain: 'bg-[#EFF1EA] text-[#242A20] transition-colors duration-300 min-h-screen',
    bgCard: 'bg-[#F9FAF7] border border-[#242A20]/15 shadow-xs rounded-lg transition-all',
    borderClass: 'border-[#242A20]/15',
    textPrimary: 'text-[#242A20]',
    textSecondary: 'text-[#242A20]/60',
    accentColor: 'emerald',
    accentBg: 'bg-[#3B4739]',
    accentText: 'text-white',
    accentHover: 'hover:bg-[#283127]',
    headerBg: 'bg-[#3B4739] text-[#EFF1EA]',
    badgeClass: 'bg-[#242A20]/5 text-[#3B4739] border border-[#242A20]/10',
    inputBg: 'bg-transparent border-[#242A20]/20 focus:bg-white focus:border-[#3B4739] transition-all',
    divider: 'border-[#242A20]/10',
    timelineLine: 'bg-[#3B4739]/20'
  }
];
