/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Cheque, Tarea, Venta } from '../types';

export const initialCheques: Cheque[] = [
  {
    id: 'ch-1',
    codigo: 'CHQ-004829',
    receptor: 'Construcciones S.A.',
    monto: 450000,
    fechaCreacion: '2026-05-15',
    fechaPago: '2026-06-10',
    concepto: 'Pago de materiales de cimentación',
    estado: 'pendiente'
  },
  {
    id: 'ch-2',
    codigo: 'CHQ-004830',
    receptor: 'Distribuidora Alimentos S.R.L.',
    monto: 125000,
    fechaCreacion: '2026-05-20',
    fechaPago: '2026-06-15',
    concepto: 'Provisión mensual de cafetería central',
    estado: 'pendiente'
  },
  {
    id: 'ch-3',
    codigo: 'CHQ-004831',
    receptor: 'Estudio Jurídico Martínez & Asoc.',
    monto: 85000,
    fechaCreacion: '2026-06-01',
    fechaPago: '2026-06-05',
    concepto: 'Honorarios asesoría societaria mayo',
    estado: 'pendiente'
  },
  {
    id: 'ch-4',
    codigo: 'CHQ-004832',
    receptor: 'Seguros El Sol',
    monto: 56000,
    fechaCreacion: '2026-05-10',
    fechaPago: '2026-06-20',
    concepto: 'Póliza de flota vehicular cuota 3',
    estado: 'pendiente'
  },
  {
    id: 'ch-5',
    codigo: 'CHQ-004833',
    receptor: 'Maderas Chaco',
    monto: 310000,
    fechaCreacion: '2026-06-02',
    fechaPago: '2026-06-25',
    concepto: 'Compra de placas de MDF cepillado',
    estado: 'pendiente'
  }
];

export const initialTareas: Tarea[] = [
  {
    id: 't-1',
    texto: 'Llamar al banco para confirmar la acreditación del cheque CHQ-004831',
    completada: false,
    fechaCreacion: '2026-06-04'
  },
  {
    id: 't-2',
    texto: 'Firma de autorización para el cheque de Seguros El Sol',
    completada: true,
    fechaCreacion: '2026-06-03'
  },
  {
    id: 't-3',
    texto: 'Revisar saldo de cuenta corriente antes del pago del 15 de junio',
    completada: false,
    fechaCreacion: '2026-06-04'
  },
  {
    id: 't-4',
    texto: 'Enviar constancia de retención a Distribuidora Alimentos',
    completada: false,
    fechaCreacion: '2026-06-02'
  }
];

export const initialVentas: Venta[] = [
  {
    id: 'v-1',
    cliente: 'Supermercado Horizonte',
    articulos: [
      { articulo: 'Pallets de Gaseosas Cola', cantidad: 15, precio: 12500 }
    ],
    fechaCreacion: '2026-06-01',
    notasOptional: 'Entrega programada para el lunes a primera hora.'
  },
  {
    id: 'v-2',
    cliente: 'Maderera del Sur',
    articulos: [
      { articulo: 'Listones de Pino Premium', cantidad: 50, precio: 4500 }
    ],
    fechaCreacion: '2026-06-03',
    notasOptional: 'Cliente retira directamente en sucursal Barracas.'
  },
  {
    id: 'v-3',
    cliente: 'Distribuidora Junín',
    articulos: [
      { articulo: 'Packs de Agua Mineral 1.5L', cantidad: 120, precio: 1800 }
    ],
    fechaCreacion: '2026-06-04'
  },
  {
    id: 'v-4',
    cliente: 'Ferretería El Tornillo',
    articulos: [
      { articulo: 'Cajas de Tornillos Autoperforantes', cantidad: 8, precio: 9200 }
    ],
    fechaCreacion: '2026-06-02'
  }
];
