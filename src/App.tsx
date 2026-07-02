/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useMemo } from 'react';
import { Cheque, Tarea, Venta, ThemeId, ThemeConfig } from './types';
import { initialCheques, initialTareas, initialVentas } from './data/initialData';
import { THEMES } from './data/themes';
import { ThemeSelector } from './components/ThemeSelector';
import { ChequesSection } from './components/ChequesSection';
import { TareasSection } from './components/TareasSection';
import { VentasSection } from './components/VentasSection';
import { PedidosSection } from './components/PedidosSection';
import { ResumenSection } from './components/ResumenSection';
import { 
  Briefcase, 
  Coins, 
  ClipboardCheck, 
  ShoppingBag, 
  Sparkles,
  User,
  Shield,
  Activity,
  Truck,
  FileText,
  Lock
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  // Lock state & secrets
  const [isLocked, setIsLocked] = useState(true);
  const [passwordInput, setPasswordInput] = useState('');
  const [passwordError, setPasswordError] = useState(false);

  // 1. Core States with secure lazy localStorage initialization
  const [cheques, setCheques] = useState<Cheque[]>(() => {
    const cached = localStorage.getItem('cheques_dinamica_cheques');
    return cached ? JSON.parse(cached) : initialCheques;
  });

  const [tareas, setTareas] = useState<Tarea[]>(() => {
    const cached = localStorage.getItem('cheques_dinamica_tareas');
    return cached ? JSON.parse(cached) : initialTareas;
  });

  const [ventas, setVentas] = useState<Venta[]>(() => {
    const cached = localStorage.getItem('cheques_dinamica_ventas');
    return cached ? JSON.parse(cached) : initialVentas;
  });

  const [themeId, setThemeId] = useState<ThemeId>(() => {
    const cached = localStorage.getItem('cheques_dinamica_theme');
    return (cached as ThemeId) || 'esmeralda';
  });

  const [activeTab, setActiveTab ] = useState<'cheques' | 'tareas' | 'ventas' | 'pedidos' | 'resumen'>('ventas');

  // Find active theme configuration
  const activeTheme = useMemo(() => {
    return THEMES.find(t => t.id === themeId) || THEMES[0];
  }, [themeId]);

  // 2. Synchronization Effects
  useEffect(() => {
    localStorage.setItem('cheques_dinamica_cheques', JSON.stringify(cheques));
  }, [cheques]);

  useEffect(() => {
    localStorage.setItem('cheques_dinamica_tareas', JSON.stringify(tareas));
  }, [tareas]);

  useEffect(() => {
    localStorage.setItem('cheques_dinamica_ventas', JSON.stringify(ventas));
  }, [ventas]);

  useEffect(() => {
    localStorage.setItem('cheques_dinamica_theme', themeId);
  }, [themeId]);

  // 3. State Handler Functions

  // --- Checks ---
  const handleAddCheque = (newCh: Omit<Cheque, 'id'>) => {
    const cheque: Cheque = {
      ...newCh,
      id: `ch-${Date.now()}`
    };
    setCheques(prev => [cheque, ...prev]);
  };

  const handleDeleteCheque = (id: string) => {
    setCheques(prev => prev.filter(c => c.id !== id));
  };

  const handleUpdateChequeStatus = (id: string, nuevoEstado: Cheque['estado']) => {
    setCheques(prev => prev.map(c => c.id === id ? { ...c, estado: nuevoEstado } : c));
  };

  // --- Tasks ---
  const handleAddTask = (texto: string) => {
    const tarea: Tarea = {
      id: `t-${Date.now()}`,
      texto,
      completada: false,
      fechaCreacion: new Date().toISOString().split('T')[0]
    };
    setTareas(prev => [tarea, ...prev]);
  };

  const handleEditTask = (id: string, nuevoTexto: string) => {
    setTareas(prev => prev.map(t => t.id === id ? { ...t, texto: nuevoTexto } : t));
  };

  const handleToggleTask = (id: string) => {
    setTareas(prev => prev.map(t => t.id === id ? { ...t, completada: !t.completada } : t));
  };

  const handleDeleteTask = (id: string) => {
    setTareas(prev => prev.filter(t => t.id !== id));
  };

  // --- Sales ---
  const handleAddVenta = (newV: Omit<Venta, 'id'>) => {
    const venta: Venta = {
      ...newV,
      id: `v-${Date.now()}`
    };
    setVentas(prev => [venta, ...prev]);
  };

  const handleDeleteVenta = (id: string) => {
    setVentas(prev => prev.filter(v => v.id !== id));
  };

  const handleDeleteVentasRealizadas = () => {
    setVentas(prev => prev.filter(v => !v.realizada));
  };

  const handleToggleVentaRealizada = (id: string) => {
    setVentas(prev => prev.map(v => v.id === id ? { ...v, realizada: !v.realizada } : v));
  };

  const handleEditVenta = (updatedV: Venta) => {
    setVentas(prev => prev.map(v => v.id === updatedV.id ? updatedV : v));
  };

  // Metrics for Editorial Header
  const totalChequesPendientesMonto = useMemo(() => {
    return cheques.filter(c => c.estado === 'pendiente').reduce((acc, ch) => acc + ch.monto, 0);
  }, [cheques]);

  const formattedTotalPendientes = useMemo(() => {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS',
      minimumFractionDigits: 0
    }).format(totalChequesPendientesMonto);
  }, [totalChequesPendientesMonto]);

  const countChequesPendientes = useMemo(() => {
    return cheques.filter(c => c.estado === 'pendiente').length;
  }, [cheques]);

  return (
    <div className={`min-h-screen font-sans ${activeTheme.bgMain} pb-16`}>
      
      {/* Secret lock screen overlay */}
      <AnimatePresence>
        {isLocked && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 z-[99999] flex items-center justify-center bg-slate-950/90 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ delay: 0.1 }}
              className="relative w-full max-w-md p-8 bg-white text-slate-900 rounded-3xl shadow-2xl border border-slate-200/50 text-center space-y-6 mx-4"
            >
              {/* Secret invisible button in the upper-left corner of the white card */}
              <button
                id="secret-unlock-btn"
                onDoubleClick={() => setIsLocked(false)}
                className="absolute top-2 left-2 w-14 h-14 opacity-0 cursor-default select-none focus:outline-none"
                title="Acceso Secreto"
                type="button"
              />

              <div className="space-y-3">
                <div className="mx-auto w-12 h-12 bg-slate-50 border border-slate-100 rounded-2xl flex items-center justify-center text-slate-700 shadow-2xs">
                  <Lock className="w-5 h-5 text-emerald-600" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-3xl font-serif italic font-extrabold tracking-tight text-slate-950">
                    Gestión de Ventas
                  </h2>
                  <p className="text-[10px] uppercase tracking-[0.2em] text-slate-500 font-bold">
                    Sistema de Gestión y Control v2.4
                  </p>
                </div>
              </div>

              <div className="h-[1px] bg-slate-100" />

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setPasswordError(true);
                }}
                className="space-y-4"
              >
                {passwordError && (
                  <p className="text-xs text-red-500 font-semibold animate-pulse">
                    Acceso denegado: El ingreso directo está bloqueado.
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs rounded-xl tracking-widest uppercase transition-all shadow-md hover:shadow-lg active:scale-[0.98] cursor-pointer"
                >
                  Entrar al Sistema
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 1. TOP EDITORIAL-GRADE HEADER NAV */}
      <header className={`w-full ${activeTheme.headerBg} transition-all duration-300`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-black/10 dark:border-white/10">
          
          {/* Logo brand / Title */}
          <div>
            <h1 className="text-4xl sm:text-5xl font-serif italic tracking-tighter leading-none">
              Gestion de Ventas
            </h1>
            <p className="text-[10px] uppercase tracking-[0.22em] mt-3 font-semibold opacity-60">
              Sistema de Gestión Operativa v2.4 • cristian.gomezmartin@gmail.com
            </p>
          </div>

        </div>
      </header>

      {/* 2. CORE CONTENT SPA AREA */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        
        {/* Color Theme Selector Panel */}
        <ThemeSelector
          currentThemeId={themeId}
          onThemeChange={setThemeId}
          activeTheme={activeTheme}
        />

        {/* 3. SECTION SELECTOR NAVIGATION TABS BAR */}
        <div className={`p-1.5 rounded-2xl mb-6 flex flex-col sm:flex-row gap-1.5 ${activeTheme.bgCard} border ${activeTheme.borderClass} shadow-xs`}>
          
          <button
            id="tab-btn-ventas"
            onClick={() => setActiveTab('ventas')}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl text-sm font-semibold tracking-wide transition-all cursor-pointer ${
              activeTab === 'ventas'
                ? `${activeTheme.accentBg} ${activeTheme.accentText} shadow-xs scale-[1.01]`
                : `text-slate-600 dark:text-slate-300 hover:bg-slate-500/5`
            }`}
          >
            <ShoppingBag className="w-4.5 h-4.5" />
            <span>Ventas</span>
            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
              activeTab === 'ventas' ? 'bg-white/20 text-white' : 'bg-slate-500/10 text-slate-500'
            }`}>
              {ventas.length}
            </span>
          </button>

          <button
            id="tab-btn-pedidos"
            onClick={() => setActiveTab('pedidos')}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl text-sm font-semibold tracking-wide transition-all cursor-pointer ${
              activeTab === 'pedidos'
                ? `${activeTheme.accentBg} ${activeTheme.accentText} shadow-xs scale-[1.01]`
                : `text-slate-600 dark:text-slate-300 hover:bg-slate-500/5`
            }`}
          >
            <Truck className="w-4.5 h-4.5" />
            <span>Pedidos</span>
            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
              activeTab === 'pedidos' ? 'bg-white/20 text-white' : 'bg-slate-500/10 text-slate-500'
            }`}>
              {ventas.filter(v => !v.realizada).length}
            </span>
          </button>

          <button
            id="tab-btn-resumen"
            onClick={() => setActiveTab('resumen')}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl text-sm font-semibold tracking-wide transition-all cursor-pointer ${
              activeTab === 'resumen'
                ? `${activeTheme.accentBg} ${activeTheme.accentText} shadow-xs scale-[1.01]`
                : `text-slate-600 dark:text-slate-300 hover:bg-slate-500/5`
            }`}
          >
            <FileText className="w-4.5 h-4.5" />
            <span>Resumen</span>
            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
              activeTab === 'resumen' ? 'bg-white/20 text-white' : 'bg-slate-500/10 text-slate-500'
            }`}>
              {ventas.filter(v => v.realizada).length}
            </span>
          </button>

          <button
            id="tab-btn-tareas"
            onClick={() => setActiveTab('tareas')}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl text-sm font-semibold tracking-wide transition-all cursor-pointer ${
              activeTab === 'tareas'
                ? `${activeTheme.accentBg} ${activeTheme.accentText} shadow-xs scale-[1.01]`
                : `text-slate-600 dark:text-slate-300 hover:bg-slate-500/5`
            }`}
          >
            <ClipboardCheck className="w-4.5 h-4.5" />
            <span>Tareas</span>
            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
              activeTab === 'tareas' ? 'bg-white/20 text-white' : 'bg-slate-500/10 text-slate-500'
            }`}>
              {tareas.filter(t => !t.completada).length}
            </span>
          </button>

          <button
            id="tab-btn-cheques"
            onClick={() => setActiveTab('cheques')}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl text-sm font-semibold tracking-wide transition-all cursor-pointer ${
              activeTab === 'cheques'
                ? `${activeTheme.accentBg} ${activeTheme.accentText} shadow-xs scale-[1.01]`
                : `text-slate-600 dark:text-slate-300 hover:bg-slate-500/5`
            }`}
          >
            <Coins className="w-4.5 h-4.5" />
            <span>Cheques</span>
            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
              activeTab === 'cheques' ? 'bg-white/20 text-white' : 'bg-slate-500/10 text-slate-500'
            }`}>
              {cheques.length}
            </span>
          </button>

        </div>

        {/* 4. ACTIVE TAB MAIN WINDOW */}
        <div className="relative">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
            >
              {activeTab === 'cheques' && (
                <ChequesSection
                  cheques={cheques}
                  onAddCheque={handleAddCheque}
                  onDeleteCheque={handleDeleteCheque}
                  onUpdateChequeStatus={handleUpdateChequeStatus}
                  activeTheme={activeTheme}
                />
              )}

              {activeTab === 'tareas' && (
                <TareasSection
                  tareas={tareas}
                  onAddTask={handleAddTask}
                  onEditTask={handleEditTask}
                  onToggleTask={handleToggleTask}
                  onDeleteTask={handleDeleteTask}
                  activeTheme={activeTheme}
                />
              )}

              {activeTab === 'ventas' && (
                <VentasSection
                  ventas={ventas}
                  onAddVenta={handleAddVenta}
                  onDeleteVenta={handleDeleteVenta}
                  onToggleVentaRealizada={handleToggleVentaRealizada}
                  onEditVenta={handleEditVenta}
                  activeTheme={activeTheme}
                />
              )}

              {activeTab === 'pedidos' && (
                <PedidosSection
                  ventas={ventas}
                  onToggleVentaRealizada={handleToggleVentaRealizada}
                  onDeleteVenta={handleDeleteVenta}
                  activeTheme={activeTheme}
                />
              )}

              {activeTab === 'resumen' && (
                <ResumenSection
                  ventas={ventas}
                  onDeleteVentasRealizadas={handleDeleteVentasRealizadas}
                  activeTheme={activeTheme}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>

      </main>

      {/* 5. FOOTER */}
      <footer className="mt-20 text-center max-w-7xl mx-auto px-4">
        <div className={`pt-6 border-t ${activeTheme.divider} flex flex-col sm:flex-row items-center justify-between gap-4 text-xs ${activeTheme.textSecondary}`}>
          <p className="font-medium">
            CHEQUERA PERSONAL &copy; 2026. Todos los derechos reservados.
          </p>
          <div className="flex items-center gap-1">
            <Activity className="w-3.5 h-3.5 text-emerald-500" />
            <span>Terminal operativo en Cloud Run</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
