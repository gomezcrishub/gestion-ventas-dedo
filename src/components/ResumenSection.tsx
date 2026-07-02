import { useState, useMemo } from 'react';
import { Venta, ThemeConfig } from '../types';
import { 
  FileText, 
  DollarSign, 
  Calendar, 
  ShoppingBag, 
  Inbox,
  ChevronDown,
  ChevronUp,
  TrendingUp,
  Trash2,
  ShieldAlert,
  Lock
} from 'lucide-react';
import { generateResumenPDF } from '../utils/pdfGenerator';

interface ResumenSectionProps {
  ventas: Venta[];
  onDeleteVentasRealizadas: () => void;
  activeTheme: ThemeConfig;
}

export function ResumenSection({ ventas, onDeleteVentasRealizadas, activeTheme }: ResumenSectionProps) {
  const [expandedSaleId, setExpandedSaleId] = useState<string | null>(null);
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [passwordError, setPasswordError] = useState(false);

  const handleDeleteClick = () => {
    if (realizadasVentas.length === 0) {
      alert('No hay ventas realizadas para eliminar.');
      return;
    }
    setPasswordInput('');
    setPasswordError(false);
    setShowConfirmDelete(true);
  };

  const handleConfirmDelete = () => {
    if (passwordInput === '000') {
      onDeleteVentasRealizadas();
      setShowConfirmDelete(false);
      setPasswordInput('');
      setPasswordError(false);
    } else {
      setPasswordError(true);
    }
  };

  // Filter completed sales
  const realizadasVentas = useMemo(() => {
    return ventas.filter(v => v.realizada === true);
  }, [ventas]);

  // Calculations
  const totalRecaudado = useMemo(() => {
    return realizadasVentas.reduce((acc, v) => {
      const vTotal = (v.articulos || []).reduce((sum, item) => sum + (item.cantidad * item.precio), 0);
      return acc + vTotal;
    }, 0);
  }, [realizadasVentas]);

  const totalArticulosVendidos = useMemo(() => {
    return realizadasVentas.reduce((acc, v) => {
      const vTotal = (v.articulos || []).reduce((sum, item) => sum + item.cantidad, 0);
      return acc + vTotal;
    }, 0);
  }, [realizadasVentas]);

  // Date range
  const { fechaDesde, fechaHasta } = useMemo(() => {
    if (realizadasVentas.length === 0) return { fechaDesde: '-', fechaHasta: '-' };
    const dates = realizadasVentas.map(v => v.fechaCreacion).filter(Boolean).sort();
    return {
      fechaDesde: dates[0] || '-',
      fechaHasta: dates[dates.length - 1] || '-'
    };
  }, [realizadasVentas]);

  // Group items by name for the summary list
  const consolidatedArticles = useMemo(() => {
    const summary: { [name: string]: { cantidad: number; subtotal: number } } = {};
    realizadasVentas.forEach((venta) => {
      (venta.articulos || []).forEach((item) => {
        const name = item.articulo || 'Sin especificar';
        const cant = item.cantidad || 0;
        const price = item.precio || 0;
        if (!summary[name]) {
          summary[name] = { cantidad: 0, subtotal: 0 };
        }
        summary[name].cantidad += cant;
        summary[name].subtotal += cant * price;
      });
    });

    return Object.entries(summary).map(([articulo, data]) => ({
      articulo,
      ...data
    })).sort((a, b) => b.subtotal - a.subtotal);
  }, [realizadasVentas]);

  const formatMoney = (val: number) => {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS',
      minimumFractionDigits: 0
    }).format(val);
  };

  const handleDownloadPDF = () => {
    if (realizadasVentas.length === 0) {
      alert('No hay ventas realizadas para generar el resumen.');
      return;
    }
    generateResumenPDF(realizadasVentas);
  };

  const calculateSaleTotal = (venta: Venta) => {
    return (venta.articulos || []).reduce((acc, item) => acc + (item.cantidad * item.precio), 0);
  };

  return (
    <div className="space-y-6">
      {/* Overview Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        
        {/* Total Collected Card */}
        <div className={`p-5 rounded-2xl border ${activeTheme.borderClass} ${activeTheme.bgCard} shadow-xs relative overflow-hidden flex flex-col justify-between`}>
          <div className="flex items-start justify-between">
            <div>
              <p className={`text-[10px] font-bold uppercase tracking-wider ${activeTheme.textSecondary}`}>
                Total Recaudado
              </p>
              <h3 className={`text-2xl font-mono font-bold tracking-tight mt-1.5 ${activeTheme.textPrimary}`}>
                {formatMoney(totalRecaudado)}
              </h3>
            </div>
            <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-1.5 text-xs text-slate-500 font-medium">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
            <span>Ventas realizadas: {realizadasVentas.length}</span>
          </div>
        </div>

        {/* Date Range Card */}
        <div className={`p-5 rounded-2xl border ${activeTheme.borderClass} ${activeTheme.bgCard} shadow-xs relative overflow-hidden flex flex-col justify-between`}>
          <div className="flex items-start justify-between">
            <div>
              <p className={`text-[10px] font-bold uppercase tracking-wider ${activeTheme.textSecondary}`}>
                Periodo de Fechas
              </p>
              <h3 className={`text-base font-semibold tracking-tight mt-2 ${activeTheme.textPrimary}`}>
                {fechaDesde === fechaHasta ? fechaDesde : `${fechaDesde} — ${fechaHasta}`}
              </h3>
            </div>
            <div className="p-2.5 rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400">
              <Calendar className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 text-xs text-slate-500 font-medium">
            Rango de transacciones realizadas
          </div>
        </div>

        {/* Total Articles Card */}
        <div className={`p-5 rounded-2xl border ${activeTheme.borderClass} ${activeTheme.bgCard} shadow-xs relative overflow-hidden flex flex-col justify-between`}>
          <div className="flex items-start justify-between">
            <div>
              <p className={`text-[10px] font-bold uppercase tracking-wider ${activeTheme.textSecondary}`}>
                Artículos Vendidos
              </p>
              <h3 className={`text-2xl font-mono font-bold tracking-tight mt-1.5 ${activeTheme.textPrimary}`}>
                {totalArticulosVendidos} u.
              </h3>
            </div>
            <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <ShoppingBag className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 text-xs text-slate-500 font-medium">
            Suma total consolidada de ítems vendidos
          </div>
        </div>

      </div>

      {/* Action Generator Strip */}
      <div className={`p-4 sm:p-5 rounded-2xl border ${activeTheme.borderClass} ${activeTheme.bgCard} flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xs`}>
        <div className="min-w-0 flex-1 text-center sm:text-left">
          <h4 className={`text-sm font-bold ${activeTheme.textPrimary}`}>
            Generar Reporte Consolidado
          </h4>
          <p className={`text-xs mt-1 ${activeTheme.textSecondary}`}>
            Exporta un documento PDF profesional con el resumen general, desglose del consolidado de artículos, y el listado de ventas individuales.
          </p>
        </div>
        <button
          onClick={handleDownloadPDF}
          disabled={realizadasVentas.length === 0}
          className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold uppercase tracking-wider text-xs transition-colors cursor-pointer w-full sm:w-auto justify-center select-none shadow-xs ${
            realizadasVentas.length > 0
              ? `${activeTheme.accentBg} ${activeTheme.accentText} ${activeTheme.accentHover}`
              : 'bg-slate-300/40 text-slate-400 dark:bg-slate-800/40 cursor-not-allowed'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Generar RESUMEN PDF</span>
        </button>
      </div>

      {/* Action Delete Realizadas Strip (directly below the generator box) */}
      <div className={`p-4 sm:p-5 rounded-2xl border border-red-500/20 bg-red-500/[0.02] flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xs`}>
        <div className="min-w-0 flex-1 text-center sm:text-left">
          <h4 className="text-sm font-bold text-rose-600 dark:text-rose-455">
            Eliminar Ventas Realizadas
          </h4>
          <p className={`text-xs mt-1 ${activeTheme.textSecondary}`}>
            Borra permanentemente todas las ventas que ya han sido completadas/realizadas ({realizadasVentas.length} total).
          </p>
        </div>
        <button
          onClick={handleDeleteClick}
          disabled={realizadasVentas.length === 0}
          className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold uppercase tracking-wider text-xs transition-all cursor-pointer w-full sm:w-auto justify-center select-none shadow-md ${
            realizadasVentas.length > 0
              ? 'bg-rose-600 hover:bg-rose-700 active:scale-95 text-white'
              : 'bg-slate-300/40 text-slate-400 dark:bg-slate-800/40 cursor-not-allowed'
          }`}
        >
          <Trash2 className="w-4 h-4" />
          <span>ELIMINAR VENTAS REALIZADAS</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Left Side: Consolidated Articles Table */}
        <div className={`p-5 rounded-2xl border ${activeTheme.borderClass} ${activeTheme.bgCard} shadow-xs space-y-4`}>
          <div>
            <h4 className={`text-sm font-bold uppercase tracking-wide tracking-tight ${activeTheme.textPrimary}`}>
              Consolidado de Artículos
            </h4>
            <p className={`text-[11px] mt-0.5 ${activeTheme.textSecondary}`}>
              Suma total acumulada de artículos y subtotal de ventas completadas.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className={`border-b ${activeTheme.divider} ${activeTheme.textSecondary} font-semibold uppercase tracking-wider text-[10px]`}>
                  <th className="py-2.5">Cant.</th>
                  <th className="py-2.5">Artículo</th>
                  <th className="py-2.5 text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.05]">
                {consolidatedArticles.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="py-8 text-center font-medium text-slate-400">
                      No hay artículos para listar en las ventas de este período.
                    </td>
                  </tr>
                ) : (
                  consolidatedArticles.map((item, idx) => (
                    <tr key={idx} className="hover:bg-slate-500/[0.02] dark:hover:bg-white/[0.02]">
                      <td className={`py-3 font-mono font-bold ${activeTheme.textPrimary}`}>
                        {item.cantidad}
                      </td>
                      <td className={`py-3 ${activeTheme.textPrimary}`}>
                        {item.articulo}
                      </td>
                      <td className={`py-3 font-mono text-right font-medium ${activeTheme.textPrimary}`}>
                        {formatMoney(item.subtotal)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Side: List of completed sales */}
        <div className={`p-5 rounded-2xl border ${activeTheme.borderClass} ${activeTheme.bgCard} shadow-xs space-y-4`}>
          <div>
            <h4 className={`text-sm font-bold uppercase tracking-wide tracking-tight ${activeTheme.textPrimary}`}>
              Ventas Realizadas ({realizadasVentas.length})
            </h4>
            <p className={`text-[11px] mt-0.5 ${activeTheme.textSecondary}`}>
              Listado detallado de todas las ventas con estado "Realizada".
            </p>
          </div>

          <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
            {realizadasVentas.length === 0 ? (
              <div className="text-center py-12 border border-dashed rounded-2xl border-slate-300 dark:border-slate-800 flex flex-col items-center justify-center gap-2">
                <Inbox className="w-8 h-8 text-slate-300 dark:text-slate-700" />
                <p className="text-xs font-semibold text-slate-400">No hay ventas realizadas registradas.</p>
              </div>
            ) : (
              realizadasVentas.map((venta, idx) => {
                const isExpanded = expandedSaleId === venta.id;
                const totalItem = calculateSaleTotal(venta);
                
                return (
                  <div 
                    key={venta.id} 
                    className={`border ${activeTheme.borderClass} rounded-xl p-3 hover:bg-slate-500/[0.03] dark:hover:bg-white/[0.03] transition-colors cursor-pointer`}
                    onClick={() => setExpandedSaleId(isExpanded ? null : venta.id)}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[10px] font-mono bg-slate-500/10 text-slate-600 dark:text-slate-400 px-1.5 py-0.5 rounded font-bold">
                            #{idx + 1}
                          </span>
                          <h5 className={`text-xs font-bold truncate ${activeTheme.textPrimary}`}>
                            {venta.cliente}
                          </h5>
                        </div>
                        <p className={`text-[10px] mt-1 ${activeTheme.textSecondary}`}>
                          {venta.fechaCreacion} • {venta.articulos?.length || 0} ítems
                        </p>
                      </div>

                      <div className="text-right flex items-center gap-2">
                        <div>
                          <p className={`text-xs font-bold font-mono ${activeTheme.textPrimary}`}>
                            {formatMoney(totalItem)}
                          </p>
                          <span className="text-[9px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded uppercase tracking-wider font-mono">
                            Realizada
                          </span>
                        </div>
                        {isExpanded ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                      </div>
                    </div>

                    {isExpanded && (
                      <div className={`mt-3 pt-3 border-t ${activeTheme.divider} space-y-2`}>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Detalle de la Venta:
                        </p>
                        <div className="space-y-1 bg-slate-500/[0.03] dark:bg-white/[0.03] p-2 rounded-lg text-[11px]">
                          {(venta.articulos || []).map((art, aIdx) => (
                            <div key={aIdx} className="flex justify-between items-center text-slate-700 dark:text-slate-300">
                              <span>
                                {art.cantidad}x {art.articulo}
                                <span className="opacity-45 text-[10px] ml-1">
                                  ({formatMoney(art.precio)} c/u)
                                </span>
                              </span>
                              <span className="font-mono font-medium text-slate-900 dark:text-slate-100">
                                {formatMoney(art.cantidad * art.precio)}
                              </span>
                            </div>
                          ))}
                        </div>
                        {venta.notasOptional && (
                          <div className="text-[10px] text-slate-500">
                            <strong>Notas: </strong> {venta.notasOptional}
                          </div>
                        )}
                        {venta.ubicacion && (
                          <div className="text-[10px] text-sky-500 flex items-center gap-1">
                            <strong>Ubicación: </strong> {venta.ubicacion}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

      </div>

      {/* Dynamic Confirmation Modal with Password */}
      {showConfirmDelete && (
        <div className="fixed inset-0 z-55 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div 
            className={`w-full max-w-md p-6 rounded-3xl border shadow-2xl relative animate-in fade-in zoom-in duration-200 ${activeTheme.bgCard} ${activeTheme.borderClass}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-4">
              <div className="p-3 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 shrink-0">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className={`text-lg font-bold tracking-tight ${activeTheme.textPrimary}`}>
                  ¿Confirmar eliminación?
                </h3>
                <p className={`text-xs mt-1.5 leading-relaxed ${activeTheme.textSecondary}`}>
                  Estás a punto de eliminar de forma permanente todas las <strong>ventas realizadas ({realizadasVentas.length})</strong>. Esta acción no se puede deshacer.
                </p>
              </div>
            </div>

            {/* Password input area */}
            <div className="mt-6 space-y-2.5">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Para confirmar, escribe la contraseña "000":
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type="password"
                  placeholder="Escribe la contraseña..."
                  value={passwordInput}
                  onChange={(e) => {
                    setPasswordInput(e.target.value);
                    if (passwordError) setPasswordError(false);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      handleConfirmDelete();
                    }
                  }}
                  className={`w-full pl-9 pr-4 py-3 rounded-xl border text-sm font-mono tracking-widest ${
                    passwordError 
                      ? 'border-rose-500 focus:ring-rose-500/20 text-rose-650' 
                      : 'border-slate-300 dark:border-slate-700 focus:ring-primary/20 text-slate-900 dark:text-slate-100'
                  } bg-transparent outline-hidden focus:ring-4 transition-all`}
                  autoFocus
                />
              </div>
              {passwordError && (
                <p className="text-[11px] font-bold text-rose-600 dark:text-rose-455 animate-bounce">
                  ⚠️ Contraseña incorrecta. Inténtalo de nuevo.
                </p>
              )}
            </div>

            {/* Actions list */}
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                onClick={() => {
                  setShowConfirmDelete(false);
                  setPasswordInput('');
                  setPasswordError(false);
                }}
                className={`px-4 py-2.5 rounded-xl border text-xs font-bold uppercase tracking-wider transition-colors hover:bg-slate-500/5 ${activeTheme.textSecondary} cursor-pointer`}
              >
                Cancelar
              </button>
              <button
                onClick={handleConfirmDelete}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-750 text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
              >
                Eliminar Permanentemente
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
