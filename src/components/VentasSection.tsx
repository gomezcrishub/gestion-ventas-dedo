/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Venta, ThemeConfig } from '../types';
import { 
  Plus, 
  Trash2, 
  ChevronDown, 
  ChevronUp, 
  ShoppingBag, 
  UserPlus, 
  Layers, 
  BadgePercent, 
  Info,
  Calendar,
  CheckCircle,
  TrendingUp,
  DollarSign,
  Square,
  CheckSquare,
  FileText,
  Edit,
  MapPin,
  FileSpreadsheet,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { generateVentaPDF } from '../utils/pdfGenerator';

interface ImportedProduct {
  articulo: string;
  precio: number;
}

function convertGoogleSheetUrl(urlStr: string): string {
  const url = urlStr.trim();
  
  if (url.includes('/export?') || url.includes('/pub?')) {
    return url;
  }

  const regularMatch = url.match(/\/d\/([a-zA-Z0-9-_]+)/);
  if (regularMatch && regularMatch[1]) {
    const sheetId = regularMatch[1];
    const gidMatch = url.match(/[#&?]gid=([0-9]+)/);
    const gidParam = gidMatch ? `&gid=${gidMatch[1]}` : '';
    return `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv${gidParam}`;
  }

  const publishedMatch = url.match(/\/d\/e\/([a-zA-Z0-9-_]+)/);
  if (publishedMatch && publishedMatch[1]) {
    const pubId = publishedMatch[1];
    return `https://docs.google.com/spreadsheets/d/e/${pubId}/pub?output=csv`;
  }

  return url;
}

function splitCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if ((char === ',' || char === ';') && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current);
  return result;
}

function parseCSV(csvText: string): ImportedProduct[] {
  const lines: string[] = [];
  let currentLine = '';
  let inQuotes = false;
  
  for (let i = 0; i < csvText.length; i++) {
    const char = csvText[i];
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === '\n' && !inQuotes) {
      lines.push(currentLine);
      currentLine = '';
    } else if (char === '\r' && !inQuotes) {
      // skip
    } else {
      currentLine += char;
    }
  }
  if (currentLine) {
    lines.push(currentLine);
  }

  if (lines.length < 2) return [];

  const headerCells = splitCSVLine(lines[0]);
  let articuloIdx = -1;
  let precioIdx = -1;

  for (let i = 0; i < headerCells.length; i++) {
    const header = headerCells[i].trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    if (header === 'articulo' || header === 'articulos' || header === 'producto' || header === 'productos' || header === 'name' || header === 'item') {
      articuloIdx = i;
    } else if (header === 'precio' || header === 'precios' || header === 'valor' || header === 'price' || header === 'costo' || header === 'cost') {
      precioIdx = i;
    }
  }

  if (articuloIdx === -1) articuloIdx = 0;
  if (precioIdx === -1) precioIdx = 1;

  const products: ImportedProduct[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cells = splitCSVLine(lines[i]);
    if (cells.length > Math.max(articuloIdx, precioIdx)) {
      const art = cells[articuloIdx].trim().replace(/^"|"$/g, '');
      const priceStr = cells[precioIdx].trim().replace(/^"|"$/g, '').replace(/[^0-9.,-]/g, '').replace(',', '.');
      const price = parseFloat(priceStr);
      if (art && !isNaN(price)) {
        products.push({ articulo: art, precio: price });
      }
    }
  }
  return products;
}

interface VentasSectionProps {
  ventas: Venta[];
  onAddVenta: (newVenta: Omit<Venta, 'id'>) => void;
  onDeleteVenta: (id: string) => void;
  onToggleVentaRealizada: (id: string) => void;
  onEditVenta: (updatedVenta: Venta) => void;
  activeTheme: ThemeConfig;
}

export const VentasSection: React.FC<VentasSectionProps> = ({
  ventas,
  onAddVenta,
  onDeleteVenta,
  onToggleVentaRealizada,
  onEditVenta,
  activeTheme
}) => {
  // Input form state
  const [cliente, setCliente] = useState('');
  const [tempCantidad, setTempCantidad] = useState('');
  const [tempArticulo, setTempArticulo] = useState('');
  const [tempPrecio, setTempPrecio] = useState('');
  const [articulosList, setArticulosList] = useState<{ articulo: string; cantidad: number; precio: number }[]>([]);
  const [notas, setNotas] = useState('');
  const [ubicacion, setUbicacion] = useState('');

  // Editing state
  const [editingVentaId, setEditingVentaId] = useState<string | null>(null);
  const [editCliente, setEditCliente] = useState('');
  const [editArticulosList, setEditArticulosList] = useState<{ articulo: string; cantidad: number; precio: number }[]>([]);
  const [editTempCantidad, setEditTempCantidad] = useState('');
  const [editTempArticulo, setEditTempArticulo] = useState('');
  const [editTempPrecio, setEditTempPrecio] = useState('');
  const [editNotas, setEditNotas] = useState('');
  const [editUbicacion, setEditUbicacion] = useState('');

  // Geolocation handling states
  const [isFetchingLocation, setIsFetchingLocation] = useState(false);
  const [fetchingCardId, setFetchingCardId] = useState<string | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);

  // Product catalog from Google Sheet state
  const [importedProducts, setImportedProducts] = useState<ImportedProduct[]>(() => {
    try {
      const cached = localStorage.getItem('imported_products_catalog');
      return cached ? JSON.parse(cached) : [];
    } catch {
      return [];
    }
  });
  const [showImportModal, setShowImportModal] = useState(false);
  const [sheetUrl, setSheetUrl] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [showSuggestions, setShowSuggestions] = useState<'add' | 'edit' | null>(null);

  const handleImportSheet = async () => {
    setIsImporting(true);
    setImportError(null);
    try {
      if (!sheetUrl.trim()) {
        throw new Error('Por favor ingresa una URL de Google Sheets.');
      }
      const csvUrl = convertGoogleSheetUrl(sheetUrl);
      const response = await fetch(csvUrl);
      if (!response.ok) {
        throw new Error('No se pudo acceder al enlace. Verifica que la hoja de cálculo sea pública ("Cualquier persona con el enlace puede ver").');
      }
      const text = await response.text();
      const parsed = parseCSV(text);
      if (parsed.length === 0) {
        throw new Error('No se encontraron artículos válidos. Asegúrate de tener las columnas con encabezado "Articulo" y "Precio" en la primera fila.');
      }
      setImportedProducts(parsed);
      localStorage.setItem('imported_products_catalog', JSON.stringify(parsed));
      alert(`¡Éxito! Se importaron ${parsed.length} artículos correctamente.`);
      setShowImportModal(false);
      setSheetUrl('');
    } catch (err: any) {
      console.error('Error importing sheet:', err);
      setImportError(err.message || 'Ocurrió un error desconocido al importar.');
    } finally {
      setIsImporting(false);
    }
  };

  const handleGetLocation = (target: 'add' | 'edit') => {
    setIsFetchingLocation(true);
    setLocationError(null);
    if (!navigator.geolocation) {
      setLocationError('Tu navegador no soporta geolocalización o GPS.');
      setIsFetchingLocation(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        const gmapsLink = `https://www.google.com/maps?q=${latitude},${longitude}`;
        if (target === 'add') {
          setUbicacion(gmapsLink);
        } else {
          setEditUbicacion(gmapsLink);
        }
        setIsFetchingLocation(false);
      },
      (error) => {
        console.error('Error getting location:', error);
        if (error.code === error.PERMISSION_DENIED) {
          setLocationError('Permiso de GPS denegado por el navegador.');
        } else {
          setLocationError('No se pudo determinar el GPS actual.');
        }
        setIsFetchingLocation(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleStartEdit = (venta: Venta) => {
    setEditingVentaId(venta.id || '');
    setEditCliente(venta.cliente || '');
    setEditArticulosList([...(venta.articulos || [])]);
    setEditTempCantidad('');
    setEditTempArticulo('');
    setEditTempPrecio('');
    setEditNotas(venta.notasOptional || '');
    setEditUbicacion(venta.ubicacion || '');
  };

  const handleCancelEdit = () => {
    setEditingVentaId(null);
    setEditCliente('');
    setEditArticulosList([]);
    setEditTempCantidad('');
    setEditTempArticulo('');
    setEditTempPrecio('');
    setEditNotas('');
    setEditUbicacion('');
    setLocationError(null);
  };

  const handleEditAddItem = () => {
    const cleanArticulo = (editTempArticulo || '').trim();
    if (!cleanArticulo || !editTempCantidad || !editTempPrecio) {
      alert('Por favor complete todos los datos del artículo para agregar (Cantidad, Artículo y Precio).');
      return;
    }
    const cant = parseInt(editTempCantidad, 10);
    const prec = parseFloat(editTempPrecio);
    if (isNaN(cant) || cant <= 0) {
      alert('La cantidad debe ser mayor a 0.');
      return;
    }
    if (isNaN(prec) || prec <= 0) {
      alert('El precio debe ser mayor a 0.');
      return;
    }

    setEditArticulosList(prev => [
      ...prev,
      {
        articulo: cleanArticulo,
        cantidad: cant,
        precio: prec
      }
    ]);
    setEditTempArticulo('');
    setEditTempCantidad('');
    setEditTempPrecio('');
  };

  const handleSaveEdit = (venta: Venta) => {
    const cleanCliente = (editCliente || '').trim();
    if (!cleanCliente) {
      alert('Por favor complete el nombre del cliente.');
      return;
    }

    let finalArticulos = [...editArticulosList];
    // Auto-add if some inputs are filled but they forgot to click add
    const cleanTempArticulo = (editTempArticulo || '').trim();
    if (cleanTempArticulo && editTempCantidad && editTempPrecio) {
      const cant = parseInt(editTempCantidad, 10);
      const prec = parseFloat(editTempPrecio);
      if (!isNaN(cant) && cant > 0 && !isNaN(prec) && prec > 0) {
        finalArticulos.push({
          articulo: cleanTempArticulo,
          amount: cant, // wait, property is 'cantidad' and 'precio' - let's keep exact structure
          cantidad: cant,
          precio: prec
        });
      }
    }

    if (finalArticulos.length === 0) {
      alert('Debe tener al menos un artículo en la edición.');
      return;
    }

    onEditVenta({
      ...venta,
      cliente: cleanCliente,
      articulos: finalArticulos,
      notasOptional: (editNotas || '').trim() || undefined,
      ubicacion: (editUbicacion || '').trim() || undefined
    });

    setEditingVentaId(null);
  };

  // Expandable card tracking map
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const handleAddItemTemp = () => {
    if (!tempArticulo.trim() || !tempCantidad || !tempPrecio) {
      alert('Por favor complete todos los datos del artículo (Cantidad, Artículo y Precio).');
      return;
    }
    const cant = parseInt(tempCantidad, 10);
    const prec = parseFloat(tempPrecio);
    if (isNaN(cant) || cant <= 0) {
      alert('La cantidad debe ser mayor a 0.');
      return;
    }
    if (isNaN(prec) || prec <= 0) {
      alert('El precio debe ser mayor a 0.');
      return;
    }

    setArticulosList(prev => [
      ...prev,
      {
        articulo: tempArticulo.trim(),
        cantidad: cant,
        precio: prec
      }
    ]);
    setTempArticulo('');
    setTempCantidad('');
    setTempPrecio('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cliente.trim()) {
      alert('Por favor complete el nombre del cliente.');
      return;
    }

    let finalArticulos = [...articulosList];
    // If they have typed in the article field but didn't click "Agregar artículo", auto-add it!
    if (tempArticulo.trim() && tempCantidad && tempPrecio) {
      const cant = parseInt(tempCantidad, 10);
      const prec = parseFloat(tempPrecio);
      if (!isNaN(cant) && cant > 0 && !isNaN(prec) && prec > 0) {
        finalArticulos.push({
          articulo: tempArticulo.trim(),
          cantidad: cant,
          precio: prec
        });
      }
    }

    if (finalArticulos.length === 0) {
      alert('Debe agregar al menos un artículo a la venta.');
      return;
    }

    onAddVenta({
      cliente: cliente.trim(),
      articulos: finalArticulos,
      fechaCreacion: new Date().toISOString().split('T')[0],
      notasOptional: notas.trim() || undefined,
      ubicacion: ubicacion.trim() || undefined
    });

    // Reset inputs
    setCliente('');
    setArticulosList([]);
    setTempArticulo('');
    setTempCantidad('');
    setTempPrecio('');
    setNotas('');
    setUbicacion('');
  };

  // Helper to calculate total for a single sale
  const getVentaTotal = (venta: Venta) => {
    if (!venta.articulos || venta.articulos.length === 0) return 0;
    return venta.articulos.reduce((acc, item) => acc + (item.cantidad * item.precio), 0);
  };

  // Calculations
  const totalPendientesMonto = ventas
    .filter(v => !v.realizada)
    .reduce((acc, v) => acc + getVentaTotal(v), 0);

  const totalRealizadasMonto = ventas
    .filter(v => v.realizada)
    .reduce((acc, v) => acc + getVentaTotal(v), 0);

  // Formatting currency
  const formatMoney = (val: number) => {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS',
      minimumFractionDigits: 0
    }).format(val);
  };

  // Format dates
  const formatDate = (dateStr: string) => {
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
      return `${parts[2]} de ${months[parseInt(parts[1]) - 1]}`;
    }
    return dateStr;
  };

  return (
    <div className="space-y-6">
      
      {/* Upper header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className={`text-2xl font-bold tracking-tight ${activeTheme.textPrimary} flex items-center gap-2`}>
            <span>Registro de Ventas</span>
            <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${activeTheme.badgeClass}`}>
              {ventas.length} cerradas
            </span>
          </h1>
          <p className={`text-sm ${activeTheme.textSecondary}`}>
            Registra transacciones de tus comercializaciones. Haz clic en las tarjetas de venta para expandirlas y ver detalles avanzados.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Sales Registration Form (col-span-5) */}
        <div className={`col-span-1 lg:col-span-5 p-5 rounded-2xl ${activeTheme.bgCard} border ${activeTheme.borderClass} shadow-xs space-y-4`}>
          <h2 className={`font-semibold text-base ${activeTheme.textPrimary} flex items-center gap-2 border-b ${activeTheme.divider} pb-2.5`}>
            <UserPlus className={`w-4 h-4 ${activeTheme.accentBg.replace('bg-', 'text-')}`} />
            Registrar Nueva Venta
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Input: Cliente */}
            <div className="space-y-1">
              <label className={`block text-xs font-semibold ${activeTheme.textSecondary}`}>
                Cliente <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                placeholder="Nombre del cliente"
                value={cliente || ''}
                onChange={(e) => setCliente(e.target.value)}
                className={`w-full px-3 py-2 text-xs border rounded-lg focus:outline-none focus:ring-1 focus:border-transparent ${activeTheme.inputBg}`}
                required
              />
            </div>

            {/* Row: Cantidad, Articulo, Precio */}
            <div className="grid grid-cols-12 gap-2 items-end">
              <div className="col-span-3 space-y-1">
                <label className={`block text-[10px] font-semibold uppercase ${activeTheme.textSecondary}`}>
                  Cant.
                </label>
                <input
                  type="number"
                  min="1"
                  placeholder="Ej: 10"
                  value={tempCantidad || ''}
                  onChange={(e) => setTempCantidad(e.target.value)}
                  className={`w-full px-2 py-2 text-xs border rounded-lg focus:outline-none focus:ring-1 focus:border-transparent ${activeTheme.inputBg}`}
                />
              </div>

              <div className="col-span-5 space-y-1 relative">
                <label className={`block text-[10px] font-semibold uppercase ${activeTheme.textSecondary}`}>
                  Artículo
                </label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Ej: Baldes de Pintura"
                    value={tempArticulo || ''}
                    onChange={(e) => {
                      setTempArticulo(e.target.value);
                      setShowSuggestions('add');
                    }}
                    onFocus={() => setShowSuggestions('add')}
                    onBlur={() => {
                      setTimeout(() => setShowSuggestions(null), 250);
                    }}
                    className={`w-full px-2 py-2 text-xs border rounded-lg focus:outline-none focus:ring-1 focus:border-transparent ${activeTheme.inputBg}`}
                  />
                  {showSuggestions === 'add' && tempArticulo.trim().length > 0 && (
                    <div className={`absolute left-0 right-0 top-full mt-1 z-30 max-h-48 overflow-y-auto rounded-lg border shadow-lg ${activeTheme.bgCard} ${activeTheme.borderClass} divide-y divide-slate-100 dark:divide-slate-800`}>
                      {importedProducts
                        .filter(p => p.articulo.toLowerCase().includes(tempArticulo.toLowerCase()))
                        .map((p, idx) => (
                          <div
                            key={idx}
                            onMouseDown={(e) => {
                              e.preventDefault();
                              setTempArticulo(p.articulo);
                              setTempPrecio(p.precio.toString());
                              setShowSuggestions(null);
                            }}
                            className="px-3 py-2 text-xs hover:bg-slate-500/10 cursor-pointer flex justify-between items-center transition-colors gap-2"
                          >
                            <span className={`font-medium truncate ${activeTheme.textPrimary}`}>{p.articulo}</span>
                            <span className="font-mono text-emerald-500 font-bold shrink-0">{formatMoney(p.precio)}</span>
                          </div>
                        ))
                      }
                      {importedProducts.filter(p => p.articulo.toLowerCase().includes(tempArticulo.toLowerCase())).length === 0 && (
                        <div className="px-3 py-2 text-xs text-slate-400 italic">No hay coincidencias</div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="col-span-4 space-y-1">
                <label className={`block text-[10px] font-semibold uppercase ${activeTheme.textSecondary}`}>
                  Pr. Unit. ($)
                </label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  placeholder="Ej: 4500"
                  value={tempPrecio || ''}
                  onChange={(e) => setTempPrecio(e.target.value)}
                  className={`w-full px-2 py-2 text-xs border rounded-lg focus:outline-none focus:ring-1 focus:border-transparent ${activeTheme.inputBg}`}
                />
              </div>
            </div>

            {/* Button: Agregar Artículo */}
            <div>
              <button
                type="button"
                onClick={handleAddItemTemp}
                className={`w-full py-2 border border-dashed border-slate-300 dark:border-slate-700 bg-slate-500/5 hover:bg-slate-500/10 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer text-slate-700 dark:text-slate-300`}
              >
                <Plus className="w-3.5 h-3.5" />
                Agregar Artículo
              </button>
            </div>

            {/* List: *(cantidad) (articulo) (precio)* en caso de agregarse */}
            {articulosList.length > 0 && (
              <div className="space-y-1.5 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-500/[0.015]">
                <p className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Artículos Agregados:</p>
                <div className="space-y-1 divide-y divide-slate-100 dark:divide-slate-800/40">
                  {articulosList.map((item, idx) => (
                    <div key={idx} className="flex justify-between items-center text-xs py-1.5 first:pt-0 last:pb-0">
                      <span className={`italic font-medium ${activeTheme.textPrimary}`}>
                        *{item.cantidad} {item.articulo} {formatMoney(item.precio)}*
                      </span>
                      <button
                        type="button"
                        onClick={() => setArticulosList(prev => prev.filter((_, i) => i !== idx))}
                        className="text-red-500 text-[10px] font-semibold hover:underline cursor-pointer"
                      >
                        Quitar
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Input: Notas Opcionales */}
            <div className="space-y-1">
              <label className={`block text-xs font-semibold ${activeTheme.textSecondary}`}>
                Notas / Especificaciones Adicionales
              </label>
              <textarea
                placeholder="Escribe detalles extras, método de entrega, plazos de cobro..."
                value={notas || ''}
                onChange={(e) => setNotas(e.target.value)}
                className={`w-full p-3 text-xs border rounded-lg focus:outline-none focus:ring-1 focus:border-transparent ${activeTheme.inputBg}`}
                rows={2}
              />
            </div>

            {/* Input: Ubicación / GPS */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className={`block text-xs font-semibold ${activeTheme.textSecondary}`}>
                  Ubicación de la Venta (Opcional)
                </label>
                <button
                  type="button"
                  onClick={() => handleGetLocation('add')}
                  disabled={isFetchingLocation}
                  className="text-[10px] font-bold text-amber-500 hover:text-amber-600 dark:hover:text-amber-400 flex items-center gap-1 cursor-pointer disabled:opacity-40 select-none transition-colors"
                  title="Obtener coordenadas de mi ubicación de GPS actual"
                >
                  <MapPin className={`w-3.5 h-3.5 ${isFetchingLocation ? 'animate-bounce' : ''}`} />
                  <span>{isFetchingLocation ? 'Trazando...' : 'Obtener mi GPS'}</span>
                </button>
              </div>
              <input
                type="text"
                placeholder="Dirección física o enlace de Google Maps"
                value={ubicacion || ''}
                onChange={(e) => setUbicacion(e.target.value)}
                className={`w-full px-3 py-2 text-xs border rounded-lg focus:outline-none focus:ring-1 focus:border-transparent ${activeTheme.inputBg}`}
              />
              {locationError && (
                <p className="text-[10px] font-semibold text-red-500 ml-1 mt-0.5">{locationError}</p>
              )}
            </div>

            <button
              type="submit"
              className={`w-full py-2.5 rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${activeTheme.accentBg} ${activeTheme.accentText} ${activeTheme.accentHover}`}
            >
              <Plus className="w-4 h-4" />
              Guardar Registro de Venta
            </button>
          </form>

          {/* Quick info tip under style switcher */}
          <div className="p-3 bg-slate-500/5 rounded-xl flex items-start gap-2 text-[11px] leading-relaxed opacity-85">
            <Info className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" />
            <p className={activeTheme.textSecondary}>
              El sistema tabulará de forma automática los montos individuales calculando el valor total neto de la venta (precio consolidado).
            </p>
          </div>
        </div>

        {/* Listing & statistics dashboard (col-span-7) */}
        <div className="col-span-1 lg:col-span-7 space-y-4">
          
          {/* Revenue Statistics Banner Card */}
          <div className={`p-4 rounded-xl border ${activeTheme.borderClass} ${activeTheme.bgCard} grid grid-cols-2 gap-4 divide-x ${activeTheme.id === 'cyber' ? 'divide-zinc-800' : 'divide-slate-200'}`}>
            <div className="flex gap-3 items-center">
              <div className="p-2 bg-emerald-500/10 text-emerald-500 rounded-lg">
                <TrendingUp className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <p className="text-[10px] uppercase font-mono tracking-wider opacity-60">Total Recaudado</p>
                <p className="text-base font-bold font-mono tracking-tight text-emerald-500">{formatMoney(totalPendientesMonto)}</p>
              </div>
            </div>

            <div className="flex gap-3 items-center pl-4">
              <div className="p-2 bg-indigo-500/10 text-indigo-500 rounded-lg">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] uppercase font-mono tracking-wider opacity-60">Ventas Realizadas</p>
                <p className={`text-base font-bold font-mono tracking-tight text-indigo-500`}>{formatMoney(totalRealizadasMonto)}</p>
              </div>
            </div>
          </div>

          {/* Compact with expandable logic listings */}
          <div className="space-y-2.5">
            {ventas.length === 0 ? (
              <div className={`p-10 text-center rounded-2xl border ${activeTheme.borderClass} ${activeTheme.bgCard}`}>
                <ShoppingBag className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                <p className={`text-sm font-semibold ${activeTheme.textPrimary}`}>Sin ventas registradas</p>
                <p className={`text-xs ${activeTheme.textSecondary} mt-1`}>
                  Completa el formulario lateral para registrar la primera venta de tu empresa.
                </p>
              </div>
            ) : (
              ventas.map((venta) => {
                const isExpanded = !!expandedIds[venta.id];
                const totalItem = getVentaTotal(venta);

                return (
                  <div
                    key={venta.id}
                    className={`p-4 rounded-xl border transition-all ${activeTheme.bgCard} ${
                      venta.realizada
                        ? 'border-emerald-500/25 bg-emerald-500/[0.015] shadow-xs'
                        : isExpanded 
                          ? 'border-violet-500/40 ring-1 ring-violet-500/10 shadow-sm' 
                          : 'hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    {/* Compact Card Header row */}
                    <div 
                      onClick={() => toggleExpand(venta.id)}
                      className="flex items-center justify-between cursor-pointer focus:outline-none"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-grow pr-3">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleVentaRealizada(venta.id);
                          }}
                          className={`p-1.5 rounded-lg shrink-0 transition-all ${
                            venta.realizada
                              ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 hover:bg-emerald-500/25'
                              : 'bg-slate-500/5 border border-black/10 dark:border-white/10 text-slate-400 hover:border-black/20 dark:hover:border-white/20'
                          } cursor-pointer`}
                          title={venta.realizada ? 'Marcar como pendiente' : 'Marcar como realizada'}
                          id={`toggle-venta-${venta.id}`}
                        >
                          {venta.realizada ? (
                            <CheckSquare className="w-4.5 h-4.5" />
                          ) : (
                            <Square className="w-4.5 h-4.5" />
                          )}
                        </button>

                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <h3 className={`text-xs font-semibold leading-tight truncate ${
                              venta.realizada 
                                ? 'line-through opacity-70 text-slate-400 dark:text-slate-500' 
                                : activeTheme.textPrimary
                            }`}>
                              {venta.cliente}
                            </h3>
                          </div>
                          <div className={`flex flex-wrap items-center gap-2 mt-1 text-[11px] ${activeTheme.textSecondary}`}>
                            <span>{venta.articulos && venta.articulos.length > 1 ? `${venta.articulos.length} artículos` : `${venta.articulos?.[0]?.cantidad || 0}u. de ${venta.articulos?.[0]?.articulo || 'Sin detalle'}`}</span>
                            {venta.articulos && venta.articulos.length > 1 && (
                              <>
                                <span className="opacity-45">•</span>
                                <span className="text-[10px] bg-slate-500/5 px-1 py-0.5 rounded tracking-wide font-mono">Consolidado</span>
                              </>
                            )}
                            {venta.ubicacion && (
                              <>
                                <span className="opacity-45">•</span>
                                <span className="text-[9px] bg-sky-500/10 text-sky-600 dark:text-sky-400 font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5" title="Tiene ubicación GPS registrada">
                                  <MapPin className="w-2.5 h-2.5" />
                                  <span>Con Mapa</span>
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right flex flex-col items-end gap-1">
                          <p className="text-xs font-bold font-mono tracking-tight">
                            {formatMoney(totalItem)}
                          </p>
                          {venta.realizada ? (
                            <span className="text-[9px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded uppercase tracking-wider shrink-0 font-mono">
                              Realizada
                            </span>
                          ) : (
                            <span className="text-[9px] font-bold text-amber-600 dark:text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded uppercase tracking-wider shrink-0 font-mono">
                              Pendiente
                            </span>
                          )}
                        </div>
                        <div className={`p-1 rounded-sm text-slate-400 hover:text-slate-600`}>
                          {isExpanded ? <ChevronUp className="w-4.5 h-4.5" /> : <ChevronDown className="w-4.5 h-4.5" />}
                        </div>
                      </div>
                    </div>

                    {/* Expandable Box details */}
                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div
                           initial={{ opacity: 0, height: 0 }}
                           animate={{ opacity: 1, height: 'auto' }}
                           exit={{ opacity: 0, height: 0 }}
                           className="overflow-hidden"
                        >
                          {editingVentaId === venta.id ? (
                            <div className={`mt-3 pt-3 border-t ${activeTheme.divider} space-y-3`}>
                              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-500">
                                Editar Datos de Venta
                              </h4>

                              {/* Input Client */}
                              <div className="space-y-1">
                                <label className={`block text-[10px] font-semibold uppercase ${activeTheme.textSecondary}`}>
                                  Cliente <span className="text-red-500">*</span>
                                </label>
                                <input
                                  type="text"
                                  value={editCliente || ''}
                                  onChange={(e) => setEditCliente(e.target.value)}
                                  className={`w-full px-2.5 py-1.5 text-xs border rounded-lg focus:outline-none focus:ring-1 focus:border-transparent ${activeTheme.inputBg}`}
                                  placeholder="Nombre del cliente"
                                  required
                                />
                              </div>

                              {/* Articles List / Add Item Row */}
                              <div className="space-y-1.5">
                                <label className={`block text-[10px] font-semibold uppercase ${activeTheme.textSecondary}`}>
                                  Artículos en esta Venta ({editArticulosList.length})
                                </label>

                                {editArticulosList.length > 0 && (
                                  <div className="space-y-1 p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-500/[0.015]">
                                    {editArticulosList.map((item, idx) => (
                                      <div key={idx} className="flex justify-between items-center text-xs py-1">
                                        <span className={activeTheme.textPrimary}>
                                          {item.cantidad}x {item.articulo} ({formatMoney(item.precio)})
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() => setEditArticulosList(prev => prev.filter((_, i) => i !== idx))}
                                          className="text-red-500 text-[10px] font-semibold hover:underline cursor-pointer"
                                        >
                                          Quitar
                                        </button>
                                      </div>
                                    ))}
                                  </div>
                                )}

                                {/* Row to add a new item within editing */}
                                <div className="grid grid-cols-12 gap-1.5 items-end pt-1">
                                  <div className="col-span-3">
                                    <input
                                      type="number"
                                      placeholder="Cant."
                                      value={editTempCantidad || ''}
                                      onChange={(e) => setEditTempCantidad(e.target.value)}
                                      className={`w-full px-2 py-1.5 text-xs border rounded-lg focus:outline-none focus:ring-1 focus:border-transparent ${activeTheme.inputBg}`}
                                    />
                                  </div>
                                  <div className="col-span-5 relative">
                                    <div className="relative">
                                      <input
                                        type="text"
                                        placeholder="Artículo"
                                        value={editTempArticulo || ''}
                                        onChange={(e) => {
                                          setEditTempArticulo(e.target.value);
                                          setShowSuggestions('edit');
                                        }}
                                        onFocus={() => setShowSuggestions('edit')}
                                        onBlur={() => {
                                          setTimeout(() => setShowSuggestions(null), 250);
                                        }}
                                        className={`w-full px-2 py-1.5 text-xs border rounded-lg focus:outline-none focus:ring-1 focus:border-transparent ${activeTheme.inputBg}`}
                                      />
                                      {showSuggestions === 'edit' && editTempArticulo.trim().length > 0 && (
                                        <div className={`absolute left-0 right-0 top-full mt-1 z-30 max-h-36 overflow-y-auto rounded-lg border shadow-lg ${activeTheme.bgCard} ${activeTheme.borderClass} divide-y divide-slate-150 dark:divide-slate-800`}>
                                          {importedProducts
                                            .filter(p => p.articulo.toLowerCase().includes(editTempArticulo.toLowerCase()))
                                            .map((p, idx) => (
                                              <div
                                                key={idx}
                                                onMouseDown={(e) => {
                                                  e.preventDefault();
                                                  setEditTempArticulo(p.articulo);
                                                  setEditTempPrecio(p.precio.toString());
                                                  setShowSuggestions(null);
                                                }}
                                                className="px-3 py-1.5 text-xs hover:bg-slate-500/10 cursor-pointer flex justify-between items-center transition-colors gap-2"
                                              >
                                                <span className={`font-medium truncate ${activeTheme.textPrimary}`}>{p.articulo}</span>
                                                <span className="font-mono text-emerald-500 font-bold shrink-0">{formatMoney(p.precio)}</span>
                                              </div>
                                            ))
                                          }
                                          {importedProducts.filter(p => p.articulo.toLowerCase().includes(editTempArticulo.toLowerCase())).length === 0 && (
                                            <div className="px-3 py-1.5 text-xs text-slate-400 italic">No hay coincidencias</div>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                  <div className="col-span-4">
                                    <input
                                      type="number"
                                      min="0.01"
                                      step="0.01"
                                      placeholder="Pr. Unit ($)"
                                      value={editTempPrecio || ''}
                                      onChange={(e) => setEditTempPrecio(e.target.value)}
                                      className={`w-full px-2 py-1.5 text-xs border rounded-lg focus:outline-none focus:ring-1 focus:border-transparent ${activeTheme.inputBg}`}
                                    />
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  onClick={handleEditAddItem}
                                  className={`w-full py-1.5 border border-dashed border-slate-300 dark:border-slate-700 bg-slate-500/5 hover:bg-slate-500/10 text-[10px] font-semibold rounded-lg flex items-center justify-center gap-1 transition-colors cursor-pointer text-slate-700 dark:text-slate-300`}
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                  Agregar Artículo a la Edición
                                </button>
                              </div>

                              {/* Input Notes */}
                              <div className="space-y-1">
                                <label className={`block text-[10px] font-semibold uppercase ${activeTheme.textSecondary}`}>
                                  Notas Opcionales
                                </label>
                                <textarea
                                  rows={2}
                                  value={editNotas || ''}
                                  onChange={(e) => setEditNotas(e.target.value)}
                                  className={`w-full px-2.5 py-1.5 text-xs border rounded-lg focus:outline-none focus:ring-1 focus:border-transparent ${activeTheme.inputBg} resize-none`}
                                  placeholder="Notas de entrega o especificaciones adicionales..."
                                />
                              </div>

                              {/* Input Edit Ubicación */}
                              <div className="space-y-1">
                                <div className="flex items-center justify-between">
                                  <label className={`block text-[10px] font-semibold uppercase ${activeTheme.textSecondary}`}>
                                    Ubicación / GPS (Opcional)
                                  </label>
                                  <button
                                    type="button"
                                    onClick={() => handleGetLocation('edit')}
                                    disabled={isFetchingLocation}
                                    className="text-[9px] font-bold text-amber-500 hover:text-amber-600 dark:hover:text-amber-400 flex items-center gap-0.5 cursor-pointer disabled:opacity-50 select-none transition-colors"
                                    title="Trazar coordenadas con GPS"
                                  >
                                    <MapPin className={`w-3 h-3 ${isFetchingLocation ? 'animate-bounce' : ''}`} />
                                    <span>{isFetchingLocation ? 'Obteniendo...' : 'Actualizar GPS'}</span>
                                  </button>
                                </div>
                                <input
                                  type="text"
                                  value={editUbicacion || ''}
                                  onChange={(e) => setEditUbicacion(e.target.value)}
                                  className={`w-full px-2.5 py-1.5 text-xs border rounded-lg focus:outline-none focus:ring-1 focus:border-transparent ${activeTheme.inputBg}`}
                                  placeholder="Dirección o enlace de Google Maps"
                                />
                              </div>

                              {/* Actions Bar for Save/Cancel */}
                              <div className="flex justify-end gap-1.5 pt-1">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleCancelEdit();
                                  }}
                                  className="text-xs px-2.5 py-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold border border-slate-300 dark:border-slate-700 transition-all cursor-pointer"
                                >
                                  Cancelar
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleSaveEdit(venta);
                                  }}
                                  className="text-xs px-2.5 py-1.5 bg-amber-600 hover:bg-amber-700 active:bg-amber-800 text-white font-semibold rounded-lg shadow-xs transition-all flex items-center gap-1 cursor-pointer"
                                >
                                  Guardar Cambios
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className={`mt-3 pt-3 border-t ${activeTheme.divider} space-y-2.5`}>
                              
                              <div className="grid grid-cols-2 gap-2 text-xs">
                                <div className={`p-2 rounded-lg bg-slate-500/5`}>
                                  <span className={`block text-[10px] uppercase font-semibold ${activeTheme.textSecondary}`}>Fecha de Ingreso</span>
                                  <span className={`font-mono font-medium ${activeTheme.textPrimary}`}>{formatDate(venta.fechaCreacion)}</span>
                                </div>
                                <div className={`p-2 rounded-lg bg-slate-500/5`}>
                                  <span className={`block text-[10px] uppercase font-semibold ${activeTheme.textSecondary}`}>ID de Transacción</span>
                                  <span className="font-mono text-slate-400 text-[10px] truncate block">TRX-{venta.id}</span>
                                </div>
                              </div>

                              {/* Detailed articles table/list */}
                              <div className="p-2.5 rounded-lg border border-slate-200/50 dark:border-slate-800 bg-slate-500/5 space-y-1.5">
                                <span className={`block text-[10px] uppercase font-bold tracking-wider ${activeTheme.textSecondary}`}>Artículos Registrados:</span>
                                <div className="space-y-1">
                                  {venta.articulos && venta.articulos.map((item, idx) => (
                                    <div key={idx} className="flex justify-between text-xs items-center">
                                      <span className={activeTheme.textPrimary}>{item.cantidad}x {item.articulo}</span>
                                      <span className="font-mono text-[11px] font-bold opacity-80">{formatMoney(item.precio * item.cantidad)}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>

                              {/* Optional notes section if user loaded custom writeup */}
                              <div className={`p-2.5 rounded-lg border ${activeTheme.borderClass} ${
                                activeTheme.id === 'cyber' ? 'bg-neutral-950' : 'bg-[#fcfaf7]'
                              }`}>
                                <span className={`block text-[10px] uppercase font-semibold ${activeTheme.textSecondary} mb-0.5`}>Notas Adicionales:</span>
                                <p className={`text-xs italic leading-relaxed ${activeTheme.textPrimary}`}>
                                  {venta.notasOptional || 'Sin especificaciones ni notas ingresadas para este lote.'}
                                </p>
                              </div>

                              {/* Ubicación / GPS Section */}
                              {venta.ubicacion ? (
                                <div className={`p-2.5 rounded-lg border ${activeTheme.borderClass} bg-sky-500/[0.03] dark:bg-sky-500/[0.02] border-sky-500/20 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3`}>
                                  <div className="min-w-0 flex-1">
                                    <span className="block text-[10px] uppercase font-bold tracking-wider text-sky-600 dark:text-sky-400">
                                      Ubicación Registrada
                                    </span>
                                    <p className={`text-xs mt-0.5 truncate ${activeTheme.textPrimary}`} title={venta.ubicacion}>
                                      {venta.ubicacion}
                                    </p>
                                  </div>
                                  <a
                                    href={venta.ubicacion.startsWith('http') ? venta.ubicacion : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venta.ubicacion)}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    onClick={(e) => e.stopPropagation()}
                                    className="px-2.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-600 text-white font-bold text-[10px] uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-colors shrink-0"
                                  >
                                    <MapPin className="w-3.5 h-3.5" />
                                    <span>Ver en Google Maps</span>
                                  </a>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setFetchingCardId(venta.id);
                                    if (!navigator.geolocation) {
                                      alert('Tu dispositivo o navegador no soporta GPS.');
                                      setFetchingCardId(null);
                                      return;
                                    }
                                    navigator.geolocation.getCurrentPosition(
                                      (position) => {
                                        const { latitude, longitude } = position.coords;
                                        const gmapsLink = `https://www.google.com/maps?q=${latitude},${longitude}`;
                                        onEditVenta({
                                          ...venta,
                                          ubicacion: gmapsLink
                                        });
                                        setFetchingCardId(null);
                                      },
                                      (err) => {
                                        console.error(err);
                                        alert('No se pudo obtener la ubicación actual. Verifica los permisos de GPS.');
                                        setFetchingCardId(null);
                                      },
                                      { enableHighAccuracy: true, timeout: 8000 }
                                    );
                                  }}
                                  disabled={fetchingCardId !== null}
                                  className="w-full text-center py-2 border border-dashed border-sky-300 dark:border-sky-800 bg-sky-500/5 hover:bg-sky-500/10 text-[10px] font-bold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer transition-colors text-sky-600 dark:text-sky-400 disabled:opacity-50"
                                >
                                  <MapPin className={`w-3.5 h-3.5 ${fetchingCardId === venta.id ? 'animate-bounce text-sky-500' : ''}`} />
                                  <span>
                                    {fetchingCardId === venta.id 
                                      ? 'Trazando ubicación por GPS...' 
                                      : 'Marcar Ubicación de Venta (GPS Actual)'}
                                  </span>
                                </button>
                              )}

                              {/* Actions bar: PDF & Delete */}
                              <div className="flex justify-end gap-1.5 pt-1">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleStartEdit(venta);
                                  }}
                                  className="text-xs px-2.5 py-1.5 rounded-lg text-amber-600 dark:text-amber-400 hover:text-white hover:bg-amber-600 active:bg-amber-700 font-semibold border border-amber-500/25 transition-all flex items-center gap-1 cursor-pointer"
                                  id={`edit-venta-${venta.id}`}
                                >
                                  <Edit className="w-3.5 h-3.5" />
                                  Editar Venta
                                </button>

                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    generateVentaPDF(venta);
                                  }}
                                  className="text-xs px-2.5 py-1.5 rounded-lg text-emerald-600 dark:text-emerald-400 hover:text-white hover:bg-emerald-600 active:bg-emerald-700 font-semibold border border-emerald-500/25 transition-all flex items-center gap-1 cursor-pointer"
                                  id={`pdf-venta-${venta.id}`}
                                >
                                  <FileText className="w-3.5 h-3.5" />
                                  Crear Boleta en PDF
                                </button>

                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onDeleteVenta(venta.id);
                                  }}
                                  className="text-xs px-2.5 py-1.5 rounded-lg text-red-500 hover:text-white hover:bg-red-600 active:bg-red-700 font-semibold border border-red-500/25 transition-all flex items-center gap-1 cursor-pointer"
                                  id={`del-venta-${venta.id}`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  Eliminar Registro
                                </button>
                              </div>

                            </div>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>

                  </div>
                );
              })
            )}
          </div>

        </div>

      </div>

      {/* Catalog status / Import products button section at the bottom */}
      <div className={`mt-8 pt-4 border-t ${activeTheme.divider} flex flex-col sm:flex-row items-center justify-between gap-4 text-xs`}>
        <div className="flex items-center gap-2">
          <FileSpreadsheet className={`w-4.5 h-4.5 ${activeTheme.accentBg.replace('bg-', 'text-')}`} />
          <div>
            <span className={`font-semibold ${activeTheme.textPrimary}`}>Catálogo de Autocompletado: </span>
            <span className={activeTheme.textSecondary}>
              {importedProducts.length > 0 
                ? `${importedProducts.length} productos cargados.` 
                : 'Ningún artículo importado aún.'}
            </span>
          </div>
        </div>
        <div className="flex gap-2">
          {importedProducts.length > 0 && (
            <button
              onClick={() => {
                if (confirm('¿Estás seguro de que deseas vaciar el catálogo de productos importados?')) {
                  setImportedProducts([]);
                  localStorage.removeItem('imported_products_catalog');
                }
              }}
              className="px-2.5 py-1.5 rounded-lg text-red-500 hover:bg-red-500/15 font-semibold transition-colors cursor-pointer border border-red-500/20"
            >
              Vaciar catálogo
            </button>
          )}
          <button
            onClick={() => setShowImportModal(true)}
            className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${activeTheme.accentBg} ${activeTheme.accentText} ${activeTheme.accentHover} shadow-xs text-xs`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>{importedProducts.length > 0 ? 'Actualizar Catálogo' : 'Importar Catálogo (Google Sheets)'}</span>
          </button>
        </div>
      </div>

      {/* Google Sheets Import Modal Dialog */}
      <AnimatePresence>
        {showImportModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={`w-full max-w-md p-6 rounded-2xl border ${activeTheme.borderClass} ${activeTheme.bgCard} shadow-xl space-y-4`}
            >
              <div className="flex justify-between items-center pb-2 border-b border-slate-100 dark:border-slate-800">
                <h3 className={`text-base font-bold flex items-center gap-2 ${activeTheme.textPrimary}`}>
                  <FileSpreadsheet className="w-5 h-5 text-emerald-500" />
                  Importar Catálogo
                </h3>
                <button
                  onClick={() => {
                    setShowImportModal(false);
                    setImportError(null);
                  }}
                  className="p-1 rounded-lg text-slate-400 hover:bg-slate-500/10 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3">
                <p className={`text-xs leading-relaxed ${activeTheme.textSecondary}`}>
                  Puedes importar una lista de artículos y precios directamente de una hoja de cálculo de Google Sheets. El archivo debe ser público (<strong>"Cualquier persona con el enlace puede ver"</strong>).
                </p>

                <div className="p-3 bg-slate-500/5 rounded-xl text-[11px] leading-relaxed space-y-1">
                  <p className={`font-semibold ${activeTheme.textPrimary}`}>Requisitos de las columnas:</p>
                  <ul className="list-disc list-inside space-y-0.5 text-slate-500 dark:text-slate-400">
                    <li>Columna: <code className="font-mono bg-slate-500/10 px-1 py-0.5 rounded text-emerald-600 dark:text-emerald-400">Articulo</code></li>
                    <li>Columna: <code className="font-mono bg-slate-500/10 px-1 py-0.5 rounded text-emerald-600 dark:text-emerald-400">Precio</code></li>
                  </ul>
                </div>

                <div className="space-y-1.5">
                  <label className={`block text-xs font-bold ${activeTheme.textPrimary}`}>
                    Enlace de Google Sheets:
                  </label>
                  <input
                    type="url"
                    placeholder="https://docs.google.com/spreadsheets/d/.../edit"
                    value={sheetUrl}
                    onChange={(e) => setSheetUrl(e.target.value)}
                    className={`w-full px-3 py-2 text-xs border rounded-lg focus:outline-none focus:ring-1 focus:border-transparent ${activeTheme.inputBg}`}
                  />
                </div>

                {importError && (
                  <div className="p-3 rounded-lg bg-red-500/10 text-red-500 text-xs flex items-start gap-2 border border-red-500/20">
                    <Info className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{importError}</span>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  onClick={() => {
                    setShowImportModal(false);
                    setImportError(null);
                  }}
                  className="px-3 py-2 rounded-lg text-slate-500 hover:bg-slate-500/5 font-semibold text-xs border border-slate-300 dark:border-slate-700 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleImportSheet}
                  disabled={isImporting || !sheetUrl.trim()}
                  className={`px-4 py-2 rounded-lg font-semibold text-xs flex items-center gap-1.5 transition-all cursor-pointer ${
                    isImporting || !sheetUrl.trim()
                      ? 'bg-slate-300 dark:bg-slate-800 text-slate-500 cursor-not-allowed opacity-50'
                      : `${activeTheme.accentBg} ${activeTheme.accentText} ${activeTheme.accentHover}`
                  }`}
                >
                  {isImporting ? (
                    <>
                      <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Importando...</span>
                    </>
                  ) : (
                    <span>Importar Datos</span>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};
