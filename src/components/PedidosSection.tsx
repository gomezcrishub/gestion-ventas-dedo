import { useState, useMemo } from 'react';
import { Venta, ThemeConfig } from '../types';
import { generateConsolidatedVentasPDF } from '../utils/pdfGenerator';
import { 
  FileText, 
  Layers, 
  Copy, 
  Check, 
  Trash2, 
  X, 
  CheckSquare, 
  Square,
  Sparkles,
  Inbox,
  Clock,
  User,
  DollarSign,
  MapPin,
  Route
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface PedidosSectionProps {
  ventas: Venta[];
  onToggleVentaRealizada: (id: string) => void;
  onDeleteVenta: (id: string) => void;
  activeTheme: ThemeConfig;
}

export function PedidosSection({ 
  ventas, 
  onToggleVentaRealizada, 
  onDeleteVenta,
  activeTheme 
}: PedidosSectionProps) {
  // Filter for only pending sales
  const pendingVentas = useMemo(() => {
    return (ventas || []).filter(v => !v.realizada);
  }, [ventas]);

  // Selected sales state containing Venta IDs
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  
  // Status state for aggregated order modal
  const [showPedidoModal, setShowPedidoModal] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [isCopiedRuta, setIsCopiedRuta] = useState(false);

  // Copy structured route details list to clipboard
  const handleCopyRuta = async () => {
    if (selectedVentas.length === 0) {
      alert('Por favor, selecciona al menos una venta para generar la ruta.');
      return;
    }

    const days = ['DOMINGO', 'LUNES', 'MARTES', 'MIÉRCOLES', 'JUEVES', 'VIERNES', 'SÁBADO'];
    const today = new Date();
    const dayName = days[today.getDay()];
    const dd = String(today.getDate()).padStart(2, '0');
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const yyyy = today.getFullYear();
    const formattedDate = `${dd}/${mm}/${yyyy}`;

    let text = `*RUTA DE ENTREGAS ${dayName}-${formattedDate}*\n\n`;

    selectedVentas.forEach((venta, index) => {
      const num = index + 1;
      const amount = (venta.articulos || []).reduce((acc, item) => acc + (item.cantidad * item.precio), 0);
      
      const detailsList = (venta.articulos || [])
        .map(item => `   • ${item.cantidad}x ${item.articulo}`)
        .join('\n');

      text += `${num}. *${venta.cliente}*\n`;
      text += `   ${formatMoney(amount)}\n`;
      
      if (detailsList) {
        text += `   *DETALLE:*\n${detailsList}\n`;
      } else {
        text += `   *DETALLE:* Sin especificar\n`;
      }
      
      if (venta.ubicacion) {
        const link = venta.ubicacion.startsWith('http') 
          ? venta.ubicacion 
          : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venta.ubicacion)}`;
        text += `   *UBICACION:* ${link}\n`;
      } else {
        text += `   *UBICACION:* No especificada\n`;
      }
      text += `\n`;
    });

    try {
      await navigator.clipboard.writeText(text.trim());
      setIsCopiedRuta(true);
      setTimeout(() => setIsCopiedRuta(false), 2000);
    } catch (err) {
      console.error('Error al copiar ruta al portapapeles', err);
    }
  };

  // Toggle single selection
  const handleToggleSelect = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  // Toggle select all visible pending sales
  const handleToggleSelectAll = () => {
    if (selectedIds.length === pendingVentas.length && pendingVentas.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(pendingVentas.map(v => v.id));
    }
  };

  // Extract selected Venta objects
  const selectedVentas = useMemo(() => {
    return pendingVentas.filter(v => selectedIds.includes(v.id));
  }, [pendingVentas, selectedIds]);

  // 1. Generate consolidated PDF
  const handleGeneratePDF = () => {
    if (selectedVentas.length === 0) {
      alert('Por favor, selecciona al menos una venta para generar el PDF de pedidos.');
      return;
    }
    generateConsolidatedVentasPDF(selectedVentas);
  };

  // 2. Aggregate articles across selected sales
  const aggregatedArticles = useMemo(() => {
    const map = new Map<string, { articulo: string; cantidad: number; total: number }>();
    
    selectedVentas.forEach((venta) => {
      (venta.articulos || []).forEach((item) => {
        const cleanKey = (item.articulo || '').trim().toLowerCase();
        if (!cleanKey) return;

        const itemCant = item.cantidad || 0;
        const itemPrice = item.precio || 0;
        const subtotal = itemCant * itemPrice;

        const existing = map.get(cleanKey);
        if (existing) {
          existing.cantidad += itemCant;
          existing.total += subtotal;
        } else {
          map.set(cleanKey, {
            articulo: item.articulo.trim(),
            cantidad: itemCant,
            total: subtotal
          });
        }
      });
    });

    return Array.from(map.values()).sort((a, b) => b.cantidad - a.cantidad);
  }, [selectedVentas]);

  // Overall monetary total of selected sales
  const totalAmountSelected = useMemo(() => {
    return selectedVentas.reduce((acc, venta) => {
      const sub = (venta.articulos || []).reduce((s, item) => s + (item.cantidad * item.precio), 0);
      return acc + sub;
    }, 0);
  }, [selectedVentas]);

  const formatMoney = (val: number) => {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS',
      minimumFractionDigits: 0
    }).format(val);
  };

  // Copy quantities and names to clipboard
  const handleCopyClipboard = async () => {
    if (aggregatedArticles.length === 0) return;
    
    const textLines = aggregatedArticles.map(
      item => `${item.cantidad} x ${item.articulo}`
    );
    
    const textToCopy = `📋 *PEDIDO CONSOLIDADO GENERAL* 📋\n\n` + 
                       textLines.join('\n') + 
                       `\n\n💰 *Total Estimado:* ${formatMoney(totalAmountSelected)}`;

    try {
      await navigator.clipboard.writeText(textToCopy);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch (err) {
      console.error('Error al copiar al portapapeles', err);
    }
  };

  // Get current active selection text ratio
  const selectionInfoText = useMemo(() => {
    return `${selectedIds.length} de ${pendingVentas.length} seleccionados`;
  }, [selectedIds, pendingVentas]);

  return (
    <div className="space-y-6">
      
      {/* 1. SECTION HIGHLIGHT HEADER */}
      <div className={`p-6 rounded-2xl ${activeTheme.bgCard} border ${activeTheme.borderClass} shadow-xs`}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-serif italic tracking-tight flex items-center gap-2">
              <Clock className="w-5.5 h-5.5 text-amber-500 animate-pulse" />
              Gestión de Pedidos
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xl">
              Visualiza y unifica todas tus ventas que aún están pendientes de entrega. Selecciónalas para generar hojas de ruta originales/duplicados agrupadas o consolidar sus mercaderías al instante.
            </p>
          </div>

          {/* Action Row */}
          <div className="flex flex-wrap items-center gap-2.5">
            
            {/* Multi-Selection Control Summary */}
            <div className="text-xs font-semibold px-3 py-2 bg-slate-500/10 rounded-lg text-slate-600 dark:text-slate-300">
              {selectionInfoText}
            </div>

            {/* GENERAR PDF BUTTON */}
            <button
              id="btn-generar-pdf-pedidos"
              onClick={handleGeneratePDF}
              disabled={selectedIds.length === 0}
              className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                selectedIds.length > 0
                  ? 'bg-red-600 hover:bg-red-700 text-white shadow-xs hover:scale-[1.02]'
                  : 'bg-slate-400/20 text-slate-400 cursor-not-allowed'
              }`}
              title="Descargar PDF consolidado con los recibos impresos"
            >
              <FileText className="w-4 h-4" />
              <span>Generar PDF</span>
            </button>

            {/* GENERAR PEDIDO SUMMARY BUTTON */}
            <button
              id="btn-generar-pedido-consolidado"
              onClick={() => {
                if (selectedIds.length === 0) {
                  alert('Por favor, selecciona al menos una venta para unificar mercaderías.');
                  return;
                }
                setShowPedidoModal(true);
              }}
              disabled={selectedIds.length === 0}
              className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                selectedIds.length > 0
                  ? `${activeTheme.accentBg} ${activeTheme.accentText} ${activeTheme.accentHover} shadow-xs hover:scale-[1.02]`
                  : 'bg-slate-400/20 text-slate-400 cursor-not-allowed'
              }`}
              title="Agrupar y sumar todos los artículos ordenados"
            >
              <Layers className="w-4 h-4" />
              <span>Generar Pedido</span>
            </button>

            {/* COPIAR RUTA BUTTON FOR WHATSAPP */}
            <button
              id="btn-copiar-ruta-entregas"
              onClick={handleCopyRuta}
              disabled={selectedIds.length === 0}
              className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                selectedIds.length > 0
                  ? isCopiedRuta
                    ? 'bg-emerald-700 text-white'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs hover:scale-[1.02]'
                  : 'bg-slate-400/20 text-slate-400 cursor-not-allowed'
              }`}
              title="Copiar lista de entregas formateada para enviar por WhatsApp"
            >
              <Route className="w-4 h-4" />
              <span>{isCopiedRuta ? '¡Copiado!' : 'RUTA'}</span>
            </button>

          </div>
        </div>

        {/* Bulk toggle options check box bar */}
        {pendingVentas.length > 0 && (
          <div className="flex items-center justify-between border-t border-slate-500/10 mt-5 pt-4">
            <button
              id="btn-select-all-pedidos"
              onClick={handleToggleSelectAll}
              className="flex items-center gap-2 text-xs font-bold transition-colors hover:text-amber-500 cursor-pointer text-slate-600 dark:text-slate-300"
            >
              {selectedIds.length === pendingVentas.length ? (
                <CheckSquare className="w-4.5 h-4.5 text-amber-500" />
              ) : (
                <Square className="w-4.5 h-4.5 opacity-60" />
              )}
              <span>
                {selectedIds.length === pendingVentas.length ? 'Desmarcar todas' : 'Marcar todas las ventas'}
              </span>
            </button>
            <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">
              Control de Lote
            </span>
          </div>
        )}
      </div>

      {/* 2. PENDING SALES RESULTS SECTION */}
      {pendingVentas.length === 0 ? (
        <div className={`p-12 text-center rounded-2xl ${activeTheme.bgCard} border ${activeTheme.borderClass}`}>
          <div className="p-4 bg-emerald-500/10 text-emerald-500 rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-4 animate-bounce">
            <Inbox className="w-10 h-10" />
          </div>
          <h3 className="text-lg font-bold font-serif italic text-slate-700 dark:text-slate-200">
            ¡Ningún pedido pendiente!
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 max-w-sm mx-auto">
            Todas tus transacciones cargadas se encuentran debidamente entregadas y cobradas. Puedes registrar nuevas ventas en la pestaña de Ventas.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <AnimatePresence mode="popLayout">
            {pendingVentas.map((venta) => {
              const isSelected = selectedIds.includes(venta.id);
              const subtotalVenta = (venta.articulos || []).reduce(
                (sum, val) => sum + (val.cantidad * val.precio), 
                0
              );

              return (
                <motion.div
                  key={venta.id}
                  id={`pedido-card-${venta.id}`}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ 
                    opacity: 1, 
                    scale: 1,
                    boxShadow: isSelected ? '0 4px 20px -2px rgba(245, 158, 11, 0.15)' : 'none'
                  }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className={`p-5 rounded-2xl border transition-all duration-300 relative overflow-hidden flex flex-col justify-between ${
                    isSelected 
                      ? `bg-amber-500/5 dark:bg-amber-500/5 border-amber-500/50` 
                      : `${activeTheme.bgCard} border-slate-500/10`
                  }`}
                >
                  
                  {/* Card Background Glow for selected ones */}
                  {isSelected && (
                    <div className="absolute top-0 right-0 w-16 h-16 bg-amber-500/10 rounded-full blur-xl -mr-6 -mt-6 pointer-events-none" />
                  )}

                  <div>
                    {/* Header: Checkbox + Client Name */}
                    <div className="flex items-start justify-between gap-3 mb-2.5">
                      <div className="flex items-center gap-2.5">
                        {/* Selector check box button */}
                        <button
                          id={`chk-pedido-${venta.id}`}
                          onClick={() => handleToggleSelect(venta.id)}
                          className="text-amber-500 transition-transform scale-100 hover:scale-110 active:scale-95 cursor-pointer flex-shrink-0"
                          title={isSelected ? 'Desmarcar esta venta' : 'Seleccionar esta venta'}
                        >
                          {isSelected ? (
                            <CheckSquare className="w-5.5 h-5.5" />
                          ) : (
                            <Square className="w-5.5 h-5.5 text-slate-400 hover:text-amber-500" />
                          )}
                        </button>
                        
                        <div>
                          <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block">
                            CLIENTE
                          </span>
                          <h3 className="text-sm font-bold tracking-tight text-slate-800 dark:text-slate-100 line-clamp-1">
                            {venta.cliente}
                          </h3>
                        </div>
                      </div>

                      {/* Small Pending Bullet */}
                      <span className="flex-shrink-0 px-2 py-0.5 rounded-full text-[9px] font-bold tracking-wider uppercase bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping" />
                        Ped. Pendiente
                      </span>
                    </div>

                    {/* Metadata strip */}
                    <div className="flex items-center gap-3 text-[10px] text-slate-400 dark:text-slate-500 mb-4 font-semibold">
                      <span>F: {venta.fechaCreacion}</span>
                      <span>•</span>
                      <span>ID: {venta.id.substring(2, 8).toUpperCase()}</span>
                    </div>

                    {/* Articles list overview */}
                    <div className="space-y-1.5 bg-slate-500/5 p-3 rounded-xl mb-4 border border-slate-500/5">
                      <span className="text-[9px] uppercase font-bold tracking-wider text-slate-400 block mb-1">
                        Artículos del Pedido
                      </span>
                      {venta.articulos && venta.articulos.length > 0 ? (
                        venta.articulos.map((item, idx) => (
                          <div 
                            key={idx} 
                            className="flex justify-between items-center text-[11px] text-slate-700 dark:text-slate-300"
                          >
                            <span className="font-semibold line-clamp-1 max-w-[150px]">
                              {item.articulo}
                            </span>
                            <span className="text-slate-400 font-mono text-xs">
                              {item.cantidad} x {formatMoney(item.precio)}
                            </span>
                          </div>
                        ))
                      ) : (
                        <p className="text-[11px] italic text-slate-400">Sin artículos definidos</p>
                      )}
                    </div>

                    {/* Optional notes */}
                    {venta.notasOptional && (
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mb-4 italic line-clamp-2">
                        💡 {venta.notasOptional}
                      </div>
                    )}

                    {/* Optional Delivery Location */}
                    {venta.ubicacion && (
                      <div className="mb-4 p-2.5 rounded-xl border border-sky-500/20 bg-sky-500/[0.03] flex items-center justify-between gap-2.5">
                        <div className="min-w-0 flex-1">
                          <span className="text-[9px] uppercase font-bold tracking-wider text-sky-600 dark:text-sky-400 block">
                            ENTREGA / MAPA
                          </span>
                          <p className="text-[11px] text-slate-700 dark:text-slate-300 truncate" title={venta.ubicacion}>
                            {venta.ubicacion}
                          </p>
                        </div>
                        <a
                          href={venta.ubicacion.startsWith('http') ? venta.ubicacion : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venta.ubicacion)}`}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="p-1.5 rounded-lg bg-sky-500 hover:bg-sky-600 transition-colors text-white cursor-pointer hover:scale-105 active:scale-95 flex-shrink-0"
                          title="Abrir mapa de entrega"
                        >
                          <MapPin className="w-4 h-4" />
                        </a>
                      </div>
                    )}
                  </div>

                  {/* Footer: total and toggle done action */}
                  <div className="flex items-center justify-between pt-3 border-t border-slate-500/10 mt-auto">
                    <div>
                      <span className="text-[9px] uppercase font-bold tracking-wider text-slate-400 block">
                        TOTAL PEDIDO
                      </span>
                      <span className="text-sm font-bold text-slate-800 dark:text-slate-100 font-mono">
                        {formatMoney(subtotalVenta)}
                      </span>
                    </div>

                    {/* Quick switch completed action */}
                    <button
                      id={`btn-toggle-completado-pedido-${venta.id}`}
                      onClick={() => onToggleVentaRealizada(venta.id)}
                      className={`text-[10px] font-bold px-2.5 py-1.5 rounded-lg border transition-colors cursor-pointer ${
                        activeTheme.accentBg !== 'bg-amber-600'
                          ? 'border-emerald-500/20 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10'
                          : 'border-blue-500/20 text-blue-600 dark:text-blue-400 hover:bg-blue-500/10'
                      }`}
                      title="Marcar esta venta como entregada/pagada"
                    >
                      Entregado
                    </button>
                  </div>

                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {/* 3. MODAL DE PEDIDO CONSOLIDADO ("EL CARTEL") */}
      <AnimatePresence>
        {showPedidoModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            
            {/* Dark blur overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowPedidoModal(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-xs cursor-pointer"
            />

            {/* Modal Box */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              transition={{ type: 'spring', damping: 25, stiffness: 350 }}
              className={`w-full max-w-lg rounded-2xl shadow-xl overflow-hidden border ${activeTheme.borderClass} ${activeTheme.bgCard} relative z-10 flex flex-col max-h-[90vh]`}
            >
              
              {/* Header */}
              <div className="p-5 border-b border-slate-500/10 flex items-center justify-between bg-slate-500/5">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-amber-500/25 rounded-lg text-amber-600 dark:text-amber-400">
                    <Layers className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-serif italic text-lg leading-tight">
                      Pedido Consolidado
                    </h3>
                    <p className="text-[10px] uppercase font-bold tracking-wider text-slate-400 mt-0.5">
                      Unificación de {selectedVentas.length} ventas seleccionadas
                    </p>
                  </div>
                </div>

                {/* Close Button */}
                <button
                  id="btn-close-consolidado-modal"
                  onClick={() => setShowPedidoModal(false)}
                  className="p-1 px-2.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Table / List Body */}
              <div className="p-5 overflow-y-auto space-y-4 flex-1">
                
                {aggregatedArticles.length === 0 ? (
                  <p className="text-sm italic text-center text-slate-400">
                    No hay ningún artículo cargado en las ventas seleccionadas.
                  </p>
                ) : (
                  <div className="rounded-xl border border-slate-500/10 overflow-hidden">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-500/5 text-[10px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-500/10">
                          <th className="py-2.5 px-3">Cantidad</th>
                          <th className="py-2.5 px-3">Artículo</th>
                          <th className="py-2.5 px-3 text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-500/10 text-xs">
                        {aggregatedArticles.map((item, idx) => (
                          <tr 
                            key={idx} 
                            className="hover:bg-slate-500/5 transition-colors font-medium text-slate-700 dark:text-slate-200"
                          >
                            <td className="py-2.5 px-3 w-20 font-mono text-amber-500 text-sm">
                              {item.cantidad}
                            </td>
                            <td className="py-2.5 px-3 capitalize">
                              {item.articulo}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono text-slate-600 dark:text-slate-400">
                              {formatMoney(item.total)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Final Total Summary Card */}
                <div className="p-4 bg-amber-500/5 rounded-xl border border-amber-500/20 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block">
                      MONTO TOTAL SELECCIONADO
                    </span>
                    <span className="text-xl font-bold font-mono text-amber-500">
                      {formatMoney(totalAmountSelected)}
                    </span>
                  </div>
                  <div className="p-2 bg-amber-500/10 text-amber-500 rounded-lg">
                    <DollarSign className="w-6 h-6" />
                  </div>
                </div>

              </div>

              {/* Action Foooter Row */}
              <div className="p-4 bg-slate-500/5 border-t border-slate-500/10 flex items-center justify-between gap-3">
                
                {/* Copy Text Button */}
                <button
                  id="btn-copiar-articulos-consolidado"
                  onClick={handleCopyClipboard}
                  disabled={aggregatedArticles.length === 0}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                    isCopied
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-700 hover:bg-slate-800 text-white shadow-xs'
                  }`}
                  title="Copiar lista de mercaderías consolidadas para pegar en WhatsApp o chat"
                >
                  {isCopied ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>¡Copiado con Éxito!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Copiar cantidad y artículos</span>
                    </>
                  )}
                </button>

                {/* Secondary Close Button */}
                <button
                  id="btn-close-modal-footer"
                  onClick={() => setShowPedidoModal(false)}
                  className="px-5 py-3 border border-slate-500/20 hover:bg-slate-500/10 rounded-xl text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                >
                  Cerrar
                </button>

              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
