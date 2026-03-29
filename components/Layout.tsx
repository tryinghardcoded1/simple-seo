
import React from 'react';
import { ToolMode } from '../types';

interface LayoutProps {
  children: React.ReactNode;
  activeMode: ToolMode;
  onModeChange: (mode: ToolMode) => void;
}

export const Layout: React.FC<LayoutProps> = ({ children, activeMode, onModeChange }) => {
  const menuItems = [
    { id: ToolMode.AUDIT, icon: 'fa-magnifying-glass-chart', label: 'Site Audit' },
    { id: ToolMode.TRACKER, icon: 'fa-chart-line', label: 'Rank Tracker' },
    { id: ToolMode.KEYWORD, icon: 'fa-key', label: 'Keyword Research' },
    { id: ToolMode.DIFFICULTY, icon: 'fa-gauge-high', label: 'Keyword Difficulty' },
    { id: ToolMode.COMPETITION, icon: 'fa-shield-halved', label: 'Competitor Analysis' },
    { id: ToolMode.BACKLINKS, icon: 'fa-link', label: 'Backlink Analysis' },
    { id: ToolMode.CONSULTANT, icon: 'fa-robot', label: 'AI SEO Consultant' },
    { id: ToolMode.SETTINGS, icon: 'fa-gears', label: 'API Settings' },
  ];

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      <aside className="w-64 bg-slate-900 text-white flex flex-col hidden md:flex shrink-0">
        <div className="p-6 flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center">
            <i className="fa-solid fa-bolt text-xl"></i>
          </div>
          <h1 className="text-xl font-bold tracking-tight">Simple SEO</h1>
        </div>
        
        <nav className="flex-1 px-4 py-6 space-y-2 overflow-y-auto">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => onModeChange(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                activeMode === item.id 
                  ? 'bg-indigo-600 text-white shadow-lg' 
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <i className={`fa-solid ${item.icon} w-5 text-center`}></i>
              <span className="font-medium text-sm">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="p-6 border-t border-slate-800">
          <div className="flex items-center gap-3 text-sm text-slate-400">
            <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center">
              <i className="fa-solid fa-user text-xs"></i>
            </div>
            <span>Pro Tier</span>
          </div>
        </div>
      </aside>

      <main className="flex-1 overflow-auto flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 px-8 flex items-center justify-between sticky top-0 z-10 shrink-0">
          <h2 className="text-lg font-bold text-slate-800 capitalize flex items-center gap-2">
            <i className={`fa-solid ${menuItems.find(m => m.id === activeMode)?.icon} text-indigo-500`}></i>
            {activeMode.replace('_', ' ').toLowerCase()}
          </h2>
          <div className="flex items-center gap-4">
            <div className="text-[10px] font-black bg-indigo-50 text-indigo-600 px-2 py-1 rounded-md uppercase tracking-tighter">Live v3.0</div>
            <div className="h-8 w-px bg-slate-200"></div>
            <button 
              onClick={() => onModeChange(ToolMode.SETTINGS)}
              className={`text-slate-500 hover:text-indigo-600 transition-colors ${activeMode === ToolMode.SETTINGS ? 'text-indigo-600' : ''}`}
            >
              <i className="fa-solid fa-gear"></i>
            </button>
          </div>
        </header>

        <div className="p-8 max-w-7xl mx-auto w-full">
          {children}
        </div>
      </main>
    </div>
  );
};
