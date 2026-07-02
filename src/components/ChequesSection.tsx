/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { Cheque, ThemeConfig } from '../types';
import { 
  Plus, 
  Search, 
  Calendar, 
  DollarSign, 
  Hash, 
  User, 
  FileText, 
  Grid, 
  GitCommit, 
  ArrowRight, 
  Coins, 
  CheckCircle2, 
  AlertCircle, 
  Trash2,
  SlidersHorizontal,
  ChevronDown
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ChequesSectionProps {
  cheques: Cheque[];
  onAddCheque: (newCheque: Omit<Cheque, 'id'>) => void;
  onDeleteCheque: (id: string) => void;
  onUpdateChequeStatus: (id: string, nuevoEstado: Cheque['estado']) => void;
  activeTheme: ThemeConfig;
}

export const ChequesSection: React.FC<ChequesSectionProps> = ({
  cheques,
  onAddCheque,
  onDeleteCheque,
  onUpdateChequeStatus,
  activeTheme
}) => {
  // Tabs for view mode: 'cards' or 'timeline'
  const [viewMode, setViewMode] = useState<'cards' | 'timeline'>('cards');
  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);

  const isUrgentOrOverdue = (cheque: Cheque) => {
    if (cheque.estado !== 'pendiente') return false;
    if (!cheque.fechaPago) return false;
    try {
      const [year, month, day] = cheque.fechaPago.split('-').map(Number);
      const targetDate = new Date(year, month - 1, day);
      const today = new Date();
      const todayClean = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      const diffTime = targetDate.getTime() - todayClean.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays <= 7;
    } catch {
      return false;
    }
  };
  
  // Search and filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'fechaPago' | 'monto' | 'fechaCreacion'>('fechaPago');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  
  // Create cheque form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [codigo, setCodigo] = useState('');
  const [receptor, setReceptor] = useState('');
  const [monto, setMonto] = useState('');
  const [fechaCreacion, setFechaCreacion] = useState(new Date().toISOString().split('T')[0]);
  const [fechaPago, setFechaPago] = useState('');
  const [concepto, setConcepto] = useState('');

  // Selected check on timeline for focus and micro-details
  const [selectedTimelineCheckId, setSelectedTimelineCheckId] = useState<string | null>(null);

  // Helper to generate a random code
  const handleGenerateCode = () => {
    const num = Math.floor(100000 + Math.random() * 900000);
    setCodigo(`CHQ-${num}`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!codigo || !receptor || !monto || !fechaPago || !concepto) {
      alert('Por favor complete todos los campos obligatorios.');
      return;
    }

    onAddCheque({
      codigo,
      receptor,
      monto: parseFloat(monto),
      fechaCreacion,
      fechaPago,
      concepto,
      estado: 'pendiente'
    });

    // Reset Form
    setCodigo('');
    setReceptor('');
    setMonto('');
    setFechaCreacion(new Date().toISOString().split('T')[0]);
    setFechaPago('');
    setConcepto('');
    setShowAddForm(false);
  };

  // Filtered and sorted checks
  const filteredAndSortedCheques = useMemo(() => {
    return cheques
      .filter((ch) => {
        const search = searchTerm.toLowerCase();
        return (
          ch.codigo.toLowerCase().includes(search) ||
          ch.receptor.toLowerCase().includes(search) ||
          ch.concepto.toLowerCase().includes(search)
        );
      })
      .sort((a, b) => {
        let comparison = 0;
        if (sortBy === 'monto') {
          comparison = a.monto - b.monto;
        } else if (sortBy === 'fechaPago') {
          comparison = new Date(a.fechaPago).getTime() - new Date(b.fechaPago).getTime();
        } else {
          comparison = new Date(a.fechaCreacion).getTime() - new Date(b.fechaCreacion).getTime();
        }
        return sortOrder === 'asc' ? comparison : -comparison;
      });
  }, [cheques, searchTerm, sortBy, sortOrder]);

  // Chronological checks for timeline (always chronological asc by payment date)
  const chronologicalCheques = useMemo(() => {
    return [...cheques].sort((a, b) => new Date(a.fechaPago).getTime() - new Date(b.fechaPago).getTime());
  }, [cheques]);

  // Set default selected timeline check if none selected
  useMemo(() => {
    if (chronologicalCheques.length > 0 && !selectedTimelineCheckId) {
      setSelectedTimelineCheckId(chronologicalCheques[0].id);
    }
  }, [chronologicalCheques]);

  // Format currency
  const formatMoney = (val: number) => {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS',
      minimumFractionDigits: 0
    }).format(val);
  };

  // Format dates elegantly
  const formatDate = (dateStr: string) => {
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const year = parts[0];
      const month = parts[1];
      const day = parts[2];
      const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
      return `${day} ${months[parseInt(month) - 1]} ${year}`;
    }
    return dateStr;
  };

  const getDaysRemainingText = (dateStr: string) => {
    if (!dateStr) return '';
    const [year, month, day] = dateStr.split('-').map(Number);
    const targetDate = new Date(year, month - 1, day);
    
    const today = new Date();
    const todayClean = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    
    const diffTime = targetDate.getTime() - todayClean.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
      return 'hoy';
    } else if (diffDays > 0) {
      return `en ${diffDays} día${diffDays > 1 ? 's' : ''}`;
    } else {
      const absDays = Math.abs(diffDays);
      return `hace ${absDays} día${absDays > 1 ? 's' : ''}`;
    }
  };

  const totalChequesPendientesMonto = useMemo(() => {
    return cheques.filter(c => c.estado === 'pendiente').reduce((acc, ch) => acc + ch.monto, 0);
  }, [cheques]);

  const countChequesPendientes = useMemo(() => {
    return cheques.filter(c => c.estado === 'pendiente').length;
  }, [cheques]);

  const selectedTimelineCheck = chronologicalCheques.find(c => c.id === selectedTimelineCheckId);

  return (
    <div className="space-y-6">
      {/* Upper action header with tabs and Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className={`text-2xl font-bold tracking-tight ${activeTheme.textPrimary} flex items-center gap-2`}>
            <span>Emitidos</span>
            <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${activeTheme.badgeClass}`}>
              {cheques.length} {cheques.length === 1 ? 'cheque' : 'cheques'}
            </span>
          </h1>
          <p className={`text-sm ${activeTheme.textSecondary}`}>
            Administra cheques, vigila fechas de cobro y visualiza la liquidez futura en la línea de tiempo.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* View switcher */}
          <div className={`flex rounded-lg p-1 ${activeTheme.id === 'cyber' ? 'bg-neutral-900 border border-neutral-700' : 'bg-slate-100 border border-slate-200'}`}>
            <button
              onClick={() => setViewMode('cards')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                viewMode === 'cards'
                  ? `${activeTheme.accentBg} ${activeTheme.accentText} shadow-xs`
                  : `text-slate-600 hover:text-slate-900 dark:text-slate-300`
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
              Vista Tarjetas
            </button>
            <button
              onClick={() => setViewMode('timeline')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                viewMode === 'timeline'
                  ? `${activeTheme.accentBg} ${activeTheme.accentText} shadow-xs`
                  : `text-slate-600 hover:text-slate-900 dark:text-slate-300`
              }`}
            >
              <GitCommit className="w-3.5 h-3.5 rotate-90 sm:rotate-0" />
              Línea de Tiempo
            </button>
          </div>

          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold ${activeTheme.accentBg} ${activeTheme.accentText} ${activeTheme.accentHover} shadow-sm transition-colors cursor-pointer`}
          >
            <Plus className="w-4 h-4" />
            Emitir Cheque
          </button>
        </div>
      </div>

      {/* Metrics Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className={`p-4 rounded-xl border ${activeTheme.borderClass} ${activeTheme.bgCard} flex items-center justify-between shadow-xs transition-colors duration-300`}>
          <div>
            <span className={`text-[10px] uppercase font-bold tracking-wider ${activeTheme.textSecondary}`}>Monto por pagar</span>
            <span className={`text-2xl font-serif font-semibold mt-1 block ${activeTheme.textPrimary}`}>
              {formatMoney(totalChequesPendientesMonto)}
            </span>
          </div>
          <Coins className="w-8 h-8 opacity-25 text-indigo-500" />
        </div>
        <div className={`p-4 rounded-xl border ${activeTheme.borderClass} ${activeTheme.bgCard} flex items-center justify-between shadow-xs transition-colors duration-300`}>
          <div>
            <span className={`text-[10px] uppercase font-bold tracking-wider ${activeTheme.textSecondary}`}>Cheques Pendientes de pago</span>
            <span className={`text-2xl font-serif font-semibold mt-1 block ${activeTheme.textPrimary}`}>
              {countChequesPendientes}
            </span>
          </div>
          <AlertCircle className="w-8 h-8 opacity-25 text-amber-500" />
        </div>
      </div>

      {/* Emit Cheque Form Modal/Accoridion */}
      <AnimatePresence>
        {showAddForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className={`overflow-hidden rounded-2xl ${activeTheme.bgCard} border ${activeTheme.borderClass} shadow-md`}
          >
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <h3 className={`text-lg font-semibold ${activeTheme.textPrimary} border-b ${activeTheme.divider} pb-2 flex items-center justify-between`}>
                <span>Emitir Nuevo Documento Financiero</span>
                <span className="text-xs text-red-500 font-normal">* Campos obligatorios</span>
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Cheque Code */}
                <div className="space-y-1">
                  <label className={`block text-xs font-semibold ${activeTheme.textSecondary}`}>
                    Código del Cheque <span className="text-red-500">*</span>
                  </label>
                  <div className="flex gap-1.5">
                    <div className="relative flex-1">
                      <Hash className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Ej: CHQ-556734"
                        value={codigo}
                        onChange={(e) => setCodigo(e.target.value)}
                        className={`w-full pl-9 pr-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-1 focus:border-transparent ${activeTheme.inputBg}`}
                        required
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleGenerateCode}
                      className={`px-2.5 py-1 text-[11px] rounded-lg border font-medium ${activeTheme.id === 'cyber' ? 'border-neutral-700 bg-neutral-800' : 'bg-slate-100 hover:bg-slate-200'} ${activeTheme.textPrimary}`}
                    >
                      Generar
                    </button>
                  </div>
                </div>

                {/* Receptor */}
                <div className="space-y-1">
                  <label className={`block text-xs font-semibold ${activeTheme.textSecondary}`}>
                    Receptor / Beneficiario <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Ej: Distribuidora S.A."
                      value={receptor}
                      onChange={(e) => setReceptor(e.target.value)}
                      className={`w-full pl-9 pr-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-1 focus:border-transparent ${activeTheme.inputBg}`}
                      required
                    />
                  </div>
                </div>

                {/* Monto */}
                <div className="space-y-1">
                  <label className={`block text-xs font-semibold ${activeTheme.textSecondary}`}>
                    Monto (Pesos $) <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                    <input
                      type="number"
                      min="1"
                      step="0.01"
                      placeholder="Ej: 150000"
                      value={monto}
                      onChange={(e) => setMonto(e.target.value)}
                      className={`w-full pl-9 pr-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-1 focus:border-transparent ${activeTheme.inputBg}`}
                      required
                    />
                  </div>
                </div>

                {/* Fecha Creación */}
                <div className="space-y-1">
                  <label className={`block text-xs font-semibold ${activeTheme.textSecondary}`}>
                    Fecha de Emisión
                  </label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                    <input
                      type="date"
                      value={fechaCreacion}
                      onChange={(e) => setFechaCreacion(e.target.value)}
                      className={`w-full pl-9 pr-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-1 focus:border-transparent ${activeTheme.inputBg}`}
                    />
                  </div>
                </div>

                {/* Fecha Pago */}
                <div className="space-y-1">
                  <label className={`block text-xs font-semibold ${activeTheme.textSecondary}`}>
                    Fecha de Cobro <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                    <input
                      type="date"
                      value={fechaPago}
                      onChange={(e) => setFechaPago(e.target.value)}
                      className={`w-full pl-9 pr-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-1 focus:border-transparent ${activeTheme.inputBg}`}
                      required
                    />
                  </div>
                </div>

                {/* Concepto */}
                <div className="space-y-1 md:col-span-1">
                  <label className={`block text-xs font-semibold ${activeTheme.textSecondary}`}>
                    Concepto <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <FileText className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Ej: Compra repuestos"
                      value={concepto}
                      onChange={(e) => setConcepto(e.target.value)}
                      className={`w-full pl-9 pr-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-1 focus:border-transparent ${activeTheme.inputBg}`}
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t pt-4">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className={`px-4 py-2 text-xs font-semibold rounded-lg border transition-all ${
                    activeTheme.id === 'cyber' ? 'border-neutral-700 hover:bg-neutral-800' : 'bg-white hover:bg-slate-100 border-slate-300'
                  } ${activeTheme.textPrimary}`}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className={`px-4 py-2 text-xs font-semibold rounded-lg ${activeTheme.accentBg} ${activeTheme.accentText} ${activeTheme.accentHover} shadow-xs transition-colors`}
                >
                  Confirmar Emisión
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* FILTER SEARCH BAR (Only displayed for card view where list logic is handy) */}
      {viewMode === 'cards' && (
        <div className="flex flex-wrap items-center gap-3 justify-end">
          <div className="flex items-center gap-1.5">
            <SlidersHorizontal className="w-3.5 h-3.5 opacity-60" />
            <span className={`text-[11px] font-semibold ${activeTheme.textSecondary}`}>Ordenar:</span>
          </div>
          
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className={`text-xs p-1.5 border rounded-md focus:outline-none ${activeTheme.id === 'cyber' ? 'bg-neutral-900 border-neutral-700 text-zinc-300' : 'bg-white border-slate-200 text-slate-700'}`}
          >
            <option value="fechaPago">Fecha de Cobro</option>
            <option value="monto">Monto</option>
            <option value="fechaCreacion">Fecha de Emisión</option>
          </select>

          <button
            onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
            className={`text-xs px-2.5 py-1.5 border rounded-md font-medium transition-all ${
              activeTheme.id === 'cyber' ? 'border-neutral-700 bg-neutral-800' : 'bg-slate-100 hover:bg-slate-200'
            } ${activeTheme.textPrimary}`}
          >
            {sortOrder === 'asc' ? 'Ascendente ↑' : 'Descendente ↓'}
          </button>
        </div>
      )}

      {/* MAIN VIEWPORT */}
      {viewMode === 'cards' ? (
        /* VISTA TARJETAS COMPACTAS GP */
        filteredAndSortedCheques.length === 0 ? (
          <div className={`p-12 text-center rounded-2xl border ${activeTheme.borderClass} ${activeTheme.bgCard}`}>
            <AlertCircle className="w-12 h-12 mx-auto text-slate-400 mb-2" />
            <p className={`text-sm font-semibold ${activeTheme.textPrimary}`}>No se encontraron cheques</p>
            <p className={`text-xs ${activeTheme.textSecondary} mt-1`}>
              Intente cambiar los filtros o emita un cheque para empezar.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredAndSortedCheques.map((cheque) => {
              const urgent = isUrgentOrOverdue(cheque);
              return (
                <motion.div
                  key={cheque.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`p-5 rounded-2xl ${activeTheme.bgCard} relative shadow-xs group hover:shadow-md border flex flex-col justify-between transition-all ${
                    urgent 
                      ? 'border-red-500 ring-1 ring-red-500/20' 
                      : activeTheme.borderClass
                  }`}
                >
                  {/* Custom Check Header decoration */}
                  <div className="flex items-start justify-between mb-3">
                    <div className="space-y-0.5">
                      <span className="text-[10px] uppercase font-mono tracking-wider opacity-60 block">Documento Emitido</span>
                      <span className={`font-mono font-bold text-sm ${activeTheme.textPrimary}`}>{cheque.codigo}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                        cheque.estado === 'pendiente' 
                          ? 'bg-amber-100/80 text-amber-800 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900/60'
                          : cheque.estado === 'cobrado'
                          ? 'bg-emerald-100/80 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900/60'
                          : cheque.estado === 'rebotado'
                          ? 'bg-rose-100/80 text-rose-800 border border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-900/60'
                          : cheque.estado === 'en efectivo'
                          ? 'bg-sky-100/80 text-sky-800 border border-sky-200 dark:bg-sky-950/40 dark:text-sky-400 dark:border-sky-900/60'
                          : 'bg-slate-100/80 text-slate-800 border border-slate-200 dark:bg-slate-800/40 dark:text-slate-400 dark:border-slate-700'
                      }`}>
                        {cheque.estado.toUpperCase()}
                      </span>

                      {/* Dropdown status update menu */}
                      <div className="relative">
                        <button
                          onClick={() => setOpenDropdownId(openDropdownId === cheque.id ? null : cheque.id)}
                          className={`p-1 rounded border border-black/10 dark:border-white/10 ${activeTheme.id === 'cyber' || activeTheme.id === 'oceano' ? 'bg-neutral-800 hover:bg-neutral-700 text-white' : 'bg-slate-50 hover:bg-slate-100 text-slate-700'} cursor-pointer text-xs font-semibold flex items-center justify-center transition-all`}
                          title="Cambiar estado"
                          id={`dropdown-btn-${cheque.id}`}
                        >
                          <ChevronDown className="w-3.5 h-3.5" />
                        </button>
                        {openDropdownId === cheque.id && (
                          <>
                            <div 
                              className="fixed inset-0 z-40 bg-transparent" 
                              onClick={() => setOpenDropdownId(null)} 
                            />
                            <div className={`absolute right-0 mt-1 w-32 rounded-lg border shadow-lg py-1 z-50 ${activeTheme.bgCard} ${activeTheme.borderClass} animate-in fade-in slide-in-from-top-1 duration-150`}>
                              <button
                                onClick={() => {
                                  onUpdateChequeStatus(cheque.id, 'cobrado');
                                  setOpenDropdownId(null);
                                }}
                                className="w-full text-left px-3 py-1.5 text-xs hover:bg-black/5 dark:hover:bg-white/5 transition-all text-emerald-600 dark:text-emerald-400 font-medium"
                              >
                                Cobrado
                              </button>
                              <button
                                onClick={() => {
                                  onUpdateChequeStatus(cheque.id, 'rebotado');
                                  setOpenDropdownId(null);
                                }}
                                className="w-full text-left px-3 py-1.5 text-xs hover:bg-black/5 dark:hover:bg-white/5 transition-all text-rose-600 dark:text-rose-400 font-medium"
                              >
                                Rebotado
                              </button>
                              <button
                                onClick={() => {
                                  onUpdateChequeStatus(cheque.id, 'en efectivo');
                                  setOpenDropdownId(null);
                                }}
                                className="w-full text-left px-3 py-1.5 text-xs hover:bg-black/5 dark:hover:bg-white/5 transition-all text-sky-600 dark:text-sky-400 font-medium"
                              >
                                En Efectivo
                              </button>
                              <div className={`border-t ${activeTheme.divider} my-1`}></div>
                              <button
                                onClick={() => {
                                  onUpdateChequeStatus(cheque.id, 'pendiente');
                                  setOpenDropdownId(null);
                                }}
                                className="w-full text-left px-3 py-1 text-[11px] hover:bg-black/5 dark:hover:bg-white/5 transition-all opacity-70 text-slate-500"
                              >
                                Pendiente
                              </button>
                            </div>
                          </>
                        )}
                      </div>

                      <button
                        onClick={() => onDeleteCheque(cheque.id)}
                        className="text-slate-400 hover:text-red-500 p-1 rounded-md hover:bg-red-50/50 dark:hover:bg-red-950/20 transition-all cursor-pointer"
                        title="Eliminar Cheque"
                        id={`del-cheque-${cheque.id}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2 mt-1">
                    <div className="flex items-baseline justify-between">
                      <span className={`text-xs ${activeTheme.textSecondary}`}>Receptor:</span>
                      <span className={`text-sm font-semibold text-right truncate pl-2 ${activeTheme.textPrimary}`}>{cheque.receptor}</span>
                    </div>

                    <div className={`border-t ${activeTheme.divider} my-2`}></div>
                    
                    <div className="text-xs space-y-1.5">
                      <p className={`italic ${activeTheme.textSecondary} line-clamp-2`}>"{cheque.concepto}"</p>
                      
                      <div className="flex items-center justify-between text-[11px] pt-1">
                        <span className={activeTheme.textSecondary}>Emisión: {formatDate(cheque.fechaCreacion)}</span>
                        <span className={`font-semibold flex items-center gap-1 ${activeTheme.accentBg.replace('bg-', 'text-')}`}>
                          Cobro: {formatDate(cheque.fechaPago)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Amount display strip */}
                  <div className={`mt-4 p-3 rounded-xl flex items-center justify-between ${
                    urgent
                      ? 'bg-red-500/5 border border-red-500/20'
                      : activeTheme.id === 'cyber' ? 'bg-neutral-950 border border-zinc-800' :
                        activeTheme.id === 'oceano' ? 'bg-slate-950 border border-slate-800' :
                        activeTheme.id === 'ambar' ? 'bg-amber-50/40 border border-amber-100' :
                        'bg-slate-50 border border-slate-100'
                  }`}>
                    <span className={`text-xs font-medium ${activeTheme.textSecondary}`}>Monto Neto:</span>
                    <span className={`text-base font-bold font-mono tracking-tight ${activeTheme.id === 'cyber' ? 'text-cyan-400' : activeTheme.textPrimary}`}>
                      {formatMoney(cheque.monto)}
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )
      ) : (
        /* HORIZONTAL SCROLLABLE TIMELINE VIEW WITH PINS */
        <div className="space-y-6">
          <div className={`p-4 rounded-xl ${activeTheme.bgCard} border ${activeTheme.borderClass} text-xs ${activeTheme.textSecondary} flex items-center gap-2`}>
            <AlertCircle className="w-4 h-4 text-emerald-500" />
            <span>
              Línea de tiempo ordenada por fecha de pago. Haz clic en cualquiera de los <strong>pines circulares</strong> o tarjetas para previsualizar los detalles en tiempo real.
            </span>
          </div>

          {chronologicalCheques.length === 0 ? (
            <div className={`p-12 text-center rounded-2xl border ${activeTheme.borderClass} ${activeTheme.bgCard}`}>
              <p className={`text-sm font-semibold ${activeTheme.textPrimary}`}>No hay cheques disponibles para armar la línea de tiempo.</p>
            </div>
          ) : (
            <div className={`p-6 rounded-2xl ${activeTheme.bgCard} border ${activeTheme.borderClass} overflow-hidden shadow-sm`}>
              
              {/* Outer horizontal container for timeline layout */}
              <div className="relative py-16 px-4 overflow-x-auto scrollbar-thin flex flex-col justify-center min-w-full">
                
                {/* 1. Track representation rail */}
                <div className="absolute left-0 right-0 h-1 bg-slate-200 dark:bg-slate-800 rounded-full" style={{ top: '50%', transform: 'translateY(-50%)' }}></div>
                
                {/* Dynamic colored timeline indicator line based on chosen active selection */}
                <div 
                  className={`absolute left-0 h-1 transition-all duration-500 rounded-full ${activeTheme.timelineLine}`}
                  style={{ 
                    top: '50%', 
                    transform: 'translateY(-50%)', 
                    width: '100%' 
                  }}
                ></div>

                {/* 2. Interactive timeline nodes */}
                <div className="flex justify-between items-center gap-12 relative z-10 min-w-[800px] px-8">
                  {chronologicalCheques.map((cheque, idx) => {
                    const isSelected = cheque.id === selectedTimelineCheckId;
                    
                    // Alternating pins layout style for higher legibility
                    const isEven = idx % 2 === 0;

                    return (
                      <div 
                        key={cheque.id} 
                        className="flex flex-col items-center relative cursor-pointer group"
                        onClick={() => setSelectedTimelineCheckId(cheque.id)}
                        style={{ flex: '1 0 160px' }}
                      >
                        {/* 1. Top floating content: Alternating layout (Pines superiores) */}
                        {isEven && (
                          <div className={`absolute bottom-8 text-center transition-all duration-300 ${isSelected ? 'scale-105' : 'opacity-85 group-hover:opacity-100'}`}>
                            <div className={`p-2 rounded border text-center text-xs shadow-xs transition-colors min-w-[120px] scale-[0.8] origin-bottom ${
                              isSelected 
                                ? `${activeTheme.accentBg} ${activeTheme.accentText} border-transparent`
                                : `${activeTheme.id === 'cyber' ? 'bg-zinc-950 border-neutral-800' : 'bg-white'} ${activeTheme.textPrimary}`
                            }`}>
                              <p className="text-[8px] uppercase tracking-[0.15em] opacity-60">Pago</p>
                              <p className="font-serif italic font-bold text-[12px] mt-0.5">{formatMoney(cheque.monto)}</p>
                              <span className="block text-[9px] uppercase tracking-wider opacity-75 font-serif italic mt-0.5">
                                {getDaysRemainingText(cheque.fechaPago)}
                              </span>
                            </div>
                            {/* Short connector vertical stem line */}
                            <div className="w-[1px] h-3 bg-neutral-300 dark:bg-neutral-800 mx-auto mt-1"></div>
                          </div>
                        )}

                        {/* 2. Main Rotated Square (Diamond) Pin directly on line */}
                        <div 
                          className={`w-3.5 h-3.5 rotate-45 transition-all duration-300 relative z-20 ${
                            isSelected 
                              ? `scale-125 ring-4 ring-offset-2 ${
                                  activeTheme.id === 'esmeralda' ? 'ring-slate-300 ring-offset-[#F9F8F6]' :
                                  activeTheme.id === 'oceano' ? 'ring-zinc-700 ring-offset-[#121212]' :
                                  activeTheme.id === 'ambar' ? 'ring-stone-300 ring-offset-[#EFECE5]' :
                                  'ring-emerald-300 ring-offset-[#EFF1EA]'
                                } ${activeTheme.accentBg}`
                              : `bg-white dark:bg-[#1A1A1A] border-2 hover:border-black dark:hover:border-white scale-100`
                          }`}
                          style={{ borderColor: isSelected ? 'transparent' : 'currentcolor' }}
                        />

                        {/* Date badge on timeline pin */}
                        <div className={`mt-3 text-[10px] uppercase tracking-wider font-bold ${isSelected ? activeTheme.accentBg.replace('bg-', 'text-') : activeTheme.textSecondary}`}>
                          {formatDate(cheque.fechaPago)}
                        </div>

                        {/* 3. Bottom floating content: Alternating layout (Pines inferiores) */}
                        {!isEven && (
                          <div className={`absolute top-10 text-center transition-all duration-300 ${isSelected ? 'scale-105' : 'opacity-85 group-hover:opacity-100'}`}>
                            {/* Short connector vertical stem line */}
                            <div className="w-[1px] h-3 bg-neutral-300 dark:bg-neutral-800 mx-auto mb-1"></div>
                            <div className={`p-2 rounded border text-center text-xs shadow-xs transition-colors min-w-[120px] scale-[0.8] origin-top ${
                              isSelected 
                                ? `${activeTheme.accentBg} ${activeTheme.accentText} border-transparent`
                                : `${activeTheme.id === 'cyber' ? 'bg-zinc-950 border-neutral-800' : 'bg-white'} ${activeTheme.textPrimary}`
                            }`}>
                              <p className="text-[8px] uppercase tracking-[0.15em] opacity-60">Pago</p>
                              <p className="font-serif italic font-bold text-[12px] mt-0.5">{formatMoney(cheque.monto)}</p>
                              <span className="block text-[9px] uppercase tracking-wider opacity-75 font-serif italic mt-0.5">
                                {getDaysRemainingText(cheque.fechaPago)}
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

              </div>

              {/* Detail Panel of Selected Timeline Check */}
              {selectedTimelineCheck && (
                <div className={`mt-8 p-5 rounded-xl ${
                  activeTheme.id === 'cyber' ? 'bg-[#0a0a0c] border border-neutral-800' :
                  activeTheme.id === 'oceano' ? 'bg-slate-950/80 border border-indigo-950' :
                  activeTheme.id === 'ambar' ? 'bg-[#fcfaf7] border border-amber-200/50' :
                  'bg-slate-50 border border-slate-200/60'
                } border`}>
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono tracking-widest uppercase text-slate-400">[ DETALLE DE PIN ]</span>
                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${activeTheme.badgeClass}`}>
                          {selectedTimelineCheck.codigo}
                        </span>
                      </div>
                      <h4 className={`text-base font-bold mt-1.5 ${activeTheme.textPrimary}`}>
                        Beneficiario: {selectedTimelineCheck.receptor}
                      </h4>
                      <p className={`text-xs mt-1 italic ${activeTheme.textSecondary}`}>
                        Concepto: "{selectedTimelineCheck.concepto}"
                      </p>
                    </div>

                    <div className="text-left sm:text-right">
                      <p className={`text-xs ${activeTheme.textSecondary}`}>Fecha Programada de Cobro:</p>
                      <p className={`text-base font-bold mt-0.5 ${activeTheme.id === 'cyber' ? 'text-cyan-400' : activeTheme.accentBg.replace('bg-', 'text-')}`}>
                        {formatDate(selectedTimelineCheck.fechaPago)}
                      </p>
                      <div className="mt-2 text-xs font-mono">
                        <span className="opacity-60">Creado el {formatDate(selectedTimelineCheck.fechaCreacion)}</span>
                      </div>
                    </div>
                  </div>

                  <div className={`mt-4 border-t ${activeTheme.divider} pt-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3`}>
                    <div className="flex items-center gap-1.5 text-xs">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 animate-pulse" />
                      <span className={activeTheme.textSecondary}>Fondo reservado en liquidez bancaria para cobro.</span>
                    </div>

                    <div className="text-xl font-bold font-mono tracking-tight flex items-baseline gap-1">
                      <span className="text-xs font-light text-slate-400">Total:</span> 
                      <span className={activeTheme.textPrimary}>{formatMoney(selectedTimelineCheck.monto)}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
