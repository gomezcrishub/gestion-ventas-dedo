/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Tarea, ThemeConfig } from '../types';
import { 
  Plus, 
  Trash2, 
  Edit2, 
  Check, 
  X, 
  CheckSquare, 
  Square,
  ClipboardList,
  Calendar,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface TareasSectionProps {
  tareas: Tarea[];
  onAddTask: (texto: string) => void;
  onEditTask: (id: string, nuevoTexto: string) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  activeTheme: ThemeConfig;
}

export const TareasSection: React.FC<TareasSectionProps> = ({
  tareas,
  onAddTask,
  onEditTask,
  onToggleTask,
  onDeleteTask,
  activeTheme
}) => {
  const [newTexto, setNewTexto] = useState('');
  
  // Tracking which task ID is currently being edited, and its temporary input text
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');

  // Filtering state
  const [filterMode, setFilterMode] = useState<'all' | 'pending' | 'completed'>('all');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTexto.trim()) return;
    onAddTask(newTexto.trim());
    setNewTexto('');
  };

  const startEditing = (tarea: Tarea) => {
    setEditingId(tarea.id);
    setEditingText(tarea.texto);
  };

  const handleSaveEdit = (id: string) => {
    if (!editingText.trim()) return;
    onEditTask(id, editingText.trim());
    setEditingId(null);
    setEditingText('');
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditingText('');
  };

  // Stats calculation
  const totalCount = tareas.length;
  const completedCount = tareas.filter(t => t.completada).length;
  const pendingCount = totalCount - completedCount;

  // Filtered list
  const filteredTareas = tareas.filter(tarea => {
    if (filterMode === 'pending') return !tarea.completada;
    if (filterMode === 'completed') return tarea.completada;
    return true;
  }).sort((a, b) => {
    if (a.completada === b.completada) return 0;
    return a.completada ? 1 : -1;
  });

  // Format creation dates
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
      
      {/* Section Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className={`text-2xl font-bold tracking-tight ${activeTheme.textPrimary} flex items-center gap-2`}>
            <span>Lista de Tareas</span>
            <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${activeTheme.badgeClass}`}>
              {pendingCount} pendientes
            </span>
          </h1>
          <p className={`text-sm ${activeTheme.textSecondary}`}>
            Carga anotaciones rápidas, realiza seguimiento de pendientes y tacha los objetivos cumplidos.
          </p>
        </div>

        {/* Filter Toolbar */}
        <div className={`flex rounded-lg p-1 ${activeTheme.id === 'cyber' ? 'bg-neutral-900 border border-neutral-700' : 'bg-slate-100 border border-slate-200'}`}>
          {(['all', 'pending', 'completed'] as const).map((mode) => (
            <button
              key={mode}
              onClick={() => setFilterMode(mode)}
              className={`px-3 py-1 text-xs font-medium rounded-md capitalize transition-all cursor-pointer ${
                filterMode === mode
                  ? `${activeTheme.accentBg} ${activeTheme.accentText} shadow-xs`
                  : `text-slate-600 hover:text-slate-900 dark:text-slate-300`
              }`}
            >
              {mode === 'all' ? 'Todas' : mode === 'pending' ? 'Pendientes' : 'Completas'}
            </button>
          ))}
        </div>
      </div>

      {/* Task input form */}
      <form onSubmit={handleSubmit} className={`p-4 rounded-xl ${activeTheme.bgCard} border ${activeTheme.borderClass} shadow-xs`}>
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Escribe una nueva nota o tarea de seguimiento administrativo..."
            value={newTexto}
            onChange={(e) => setNewTexto(e.target.value)}
            className={`flex-grow px-4 py-3 text-sm border rounded-xl focus:outline-none focus:ring-1 focus:border-transparent ${activeTheme.inputBg}`}
          />
          <button
            type="submit"
            disabled={!newTexto.trim()}
            className={`px-5 py-3 rounded-xl font-semibold text-xs flex items-center gap-1.5 transition-all cursor-pointer ${
              newTexto.trim()
                ? `${activeTheme.accentBg} ${activeTheme.accentText} ${activeTheme.accentHover}`
                : 'bg-slate-200 text-slate-400 cursor-not-allowed dark:bg-zinc-800 dark:text-zinc-600'
            }`}
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Agregar</span>
          </button>
        </div>
      </form>

      {/* Stats Cards Row */}
      <div className="grid grid-cols-3 gap-3 md:gap-4">
        <div className={`p-3 md:p-4 rounded-xl border text-center ${activeTheme.bgCard} ${activeTheme.borderClass}`}>
          <p className="text-xl font-bold font-mono text-slate-500">{totalCount}</p>
          <p className={`text-[10px] md:text-xs uppercase tracking-wider ${activeTheme.textSecondary}`}>Creadas</p>
        </div>
        <div className={`p-3 md:p-4 rounded-xl border text-center ${activeTheme.bgCard} ${activeTheme.borderClass}`}>
          <p className="text-xl font-bold font-mono text-amber-500">{pendingCount}</p>
          <p className={`text-[10px] md:text-xs uppercase tracking-wider ${activeTheme.textSecondary}`}>Pendientes</p>
        </div>
        <div className={`p-3 md:p-4 rounded-xl border text-center ${activeTheme.bgCard} ${activeTheme.borderClass}`}>
          <p className="text-xl font-bold font-mono text-emerald-500">{completedCount}</p>
          <p className={`text-[10px] md:text-xs uppercase tracking-wider ${activeTheme.textSecondary}`}>Tachadas</p>
        </div>
      </div>

      {/* Tasks listing container */}
      <div className="space-y-3">
        {filteredTareas.length === 0 ? (
          <div className={`p-10 text-center rounded-2xl border ${activeTheme.borderClass} ${activeTheme.bgCard}`}>
            <ClipboardList className="w-10 h-10 mx-auto text-slate-300 mb-2" />
            <p className={`text-sm font-semibold ${activeTheme.textPrimary}`}>Sin anotaciones en esta pestaña</p>
            <p className={`text-xs ${activeTheme.textSecondary} mt-1`}>
              Agrega una nota para recordar trámites u otras tareas pendientes de Cheques Dinámica.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <AnimatePresence mode="popLayout">
              {filteredTareas.map((tarea) => {
                const isEditing = editingId === tarea.id;
                
                return (
                  <motion.div
                    key={tarea.id}
                    layoutId={tarea.id}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ duration: 0.2 }}
                    className={`p-4 rounded-xl ${activeTheme.bgCard} border ${
                      tarea.completada 
                        ? 'border-emerald-500/30 bg-emerald-50/5 dark:bg-emerald-950/5' 
                        : isEditing 
                          ? 'border-violet-500 bg-neutral-900/10'
                          : activeTheme.borderClass
                    } relative shadow-xs flex flex-col justify-between`}
                  >
                    
                    {/* Header: toggle cross-out & delete */}
                    <div className="flex items-start gap-3">
                      {/* Checkbox toggle state trigger */}
                      <button
                        onClick={() => onToggleTask(tarea.id)}
                        className={`mt-1 rounded-md transition-all text-slate-400 hover:text-emerald-500 cursor-pointer`}
                        title={tarea.completada ? 'Desmarcar tarea' : 'Tachar tarea'}
                        id={`toggle-task-${tarea.id}`}
                      >
                        {tarea.completada ? (
                          <CheckSquare className="w-5 h-5 text-emerald-500 fill-emerald-500/10" />
                        ) : (
                          <Square className="w-5 h-5 text-slate-400 hover:scale-105" />
                        )}
                      </button>

                      <div className="flex-grow min-w-0 pr-1">
                        {isEditing ? (
                          /* Inline Editing Editor Input */
                          <div className="space-y-2">
                            <textarea
                              value={editingText}
                              onChange={(e) => setEditingText(e.target.value)}
                              className={`w-full p-2.5 text-sm border rounded-lg focus:outline-none focus:ring-1 focus:border-transparent ${activeTheme.inputBg}`}
                              rows={2}
                              autoFocus
                            />
                            <div className="flex gap-1.5 justify-end">
                              <button
                                type="button"
                                onClick={handleCancelEdit}
                                className={`p-1.5 rounded-lg border text-xs flex items-center justify-center gap-1 ${
                                  activeTheme.id === 'cyber' ? 'border-neutral-700 bg-neutral-800' : 'bg-slate-100 hover:bg-slate-200'
                                } ${activeTheme.textPrimary}`}
                                title="Cancelar edición"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSaveEdit(tarea.id)}
                                className={`p-1.5 rounded-lg text-xs flex items-center justify-center gap-1 ${activeTheme.accentBg} ${activeTheme.accentText} ${activeTheme.accentHover}`}
                                title="Guardar cambios"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ) : (
                          /* Standard Note Note Display */
                          <div className="space-y-1">
                            <p className={`text-sm break-words leading-relaxed ${activeTheme.textPrimary} ${
                              tarea.completada 
                                ? 'line-through opacity-55 text-slate-400' 
                                : ''
                            }`}>
                              {tarea.texto}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Footer bar of note: Date details and edit/delete actions */}
                    {!isEditing && (
                      <div className={`mt-4 pt-2.5 border-t ${activeTheme.divider} flex items-center justify-between text-[11px] ${activeTheme.textSecondary}`}>
                        <div className="flex items-center gap-1 text-[10px] opacity-75">
                          <Calendar className="w-3 h-3" />
                          <span>{formatDate(tarea.fechaCreacion)}</span>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => startEditing(tarea)}
                            className="p-1 px-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                            title="Editar Nota"
                            id={`edit-task-btn-${tarea.id}`}
                          >
                            <Edit2 className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => onDeleteTask(tarea.id)}
                            className="p-1 px-1.5 rounded-md hover:bg-red-50 text-red-400 hover:text-red-500 dark:hover:bg-red-950/10 transition-colors cursor-pointer"
                            title="Eliminar Nota"
                            id={`del-task-btn-${tarea.id}`}
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    )}

                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>

    </div>
  );
};
