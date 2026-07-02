/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Cheque {
  id: string;
  codigo: string;
  receptor: string;
  monto: number;
  fechaCreacion: string;
  fechaPago: string;
  concepto: string;
  estado: 'pendiente' | 'cobrado' | 'vencido' | 'rebotado' | 'en efectivo';
}

export interface Tarea {
  id: string;
  texto: string;
  completada: boolean;
  fechaCreacion: string;
}

export interface ItemVenta {
  articulo: string;
  cantidad: number;
  precio: number;
}

export interface Venta {
  id: string;
  cliente: string;
  articulos: ItemVenta[];
  fechaCreacion: string;
  notasOptional?: string;
  realizada?: boolean;
  ubicacion?: string;
}

export type ThemeId = 'esmeralda' | 'oceano' | 'ambar' | 'cyber';

export interface ThemeConfig {
  id: ThemeId;
  name: string;
  description: string;
  // CSS Classes for dynamic theme injection
  bgMain: string;
  bgCard: string;
  borderClass: string;
  textPrimary: string;
  textSecondary: string;
  accentColor: string; // Tailwind accent base (e.g. emerald-600)
  accentBg: string;
  accentText: string;
  accentHover: string;
  headerBg: string;
  badgeClass: string;
  inputBg: string;
  divider: string;
  timelineLine: string;
}
