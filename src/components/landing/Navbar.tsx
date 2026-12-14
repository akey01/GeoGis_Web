'use client';

import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import GeoGisLogo from '@/src/components/ui/GeoGisLogo';
import { getDesktopAuthUrl } from '@/src/config/env';

const NAV_LINKS = [
  { href: '#el-problema', label: 'El Problema' },
  { href: '#la-solucion', label: 'La Solución' },
  { href: '#calculadora-roi', label: 'Calcula tu Ahorro' },
  { href: '#precios', label: 'Precios' },
  { href: '#a-medida', label: 'A Medida' },
];

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-[#0B131E]/95 backdrop-blur-md border-b border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <a href="#top" className="shrink-0 flex items-center" aria-label="Inicio GeoCerm6 by PCRM C.A.">
          <span className="hidden sm:inline-flex">
            <GeoGisLogo variant="horizontal" />
          </span>
          <span className="inline-flex sm:hidden">
            <GeoGisLogo variant="icon" />
          </span>
        </a>

        <nav className="hidden lg:flex items-center gap-7">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-[13px] font-medium text-slate-300 hover:text-emerald-400 transition-colors"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden sm:flex items-center gap-2.5 shrink-0">
          <a
            href={getDesktopAuthUrl('login')}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-2 rounded-lg border border-slate-700 hover:border-slate-500 text-slate-200 hover:text-white text-[13px] font-semibold transition-colors"
          >
            Iniciar Sesión
          </a>
          <a
            href={getDesktopAuthUrl('trial')}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 rounded-lg bg-[#10B981] hover:bg-emerald-400 text-[#061017] text-[13px] font-extrabold transition-colors shadow-sm shadow-emerald-500/20"
          >
            Probar gratis 14 días
          </a>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Cerrar menú' : 'Abrir menú'}
          className="lg:hidden p-2 rounded-lg border border-slate-700 text-slate-200 hover:text-white"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-800 bg-[#0B131E] px-4 py-4 space-y-3">
          <div className="flex flex-col space-y-2">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="py-1.5 text-sm font-medium text-slate-200 hover:text-emerald-400"
              >
                {item.label}
              </a>
            ))}
          </div>
          <div className="pt-2 border-t border-slate-800 flex flex-col gap-2">
            <a
              href={getDesktopAuthUrl('login')}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full text-center py-2.5 rounded-lg border border-slate-700 text-sm font-semibold text-white"
            >
              Iniciar Sesión
            </a>
            <a
              href={getDesktopAuthUrl('trial')}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileOpen(false)}
              className="w-full text-center py-2.5 rounded-lg bg-[#10B981] text-[#061017] text-sm font-extrabold"
            >
              Probar gratis 14 días
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
