import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Landmark,
  Vote,
  SearchCheck,
  Settings2,
  Eye,
  LogOut,
  Radio,
  UserCheck,
} from 'lucide-react';
import { Session } from '../authSession';

interface LayoutProps {
  liveConnected: boolean;
  session: Session | null;
  onLogout: () => void;
  children: React.ReactNode;
}

export default function Layout({
  liveConnected,
  session,
  onLogout,
  children,
}: LayoutProps) {
  const navigate = useNavigate();

  const handleLogout = () => {
    onLogout();
    navigate('/');
  };

  return (
    <div className="min-h-screen flex flex-col bg-paper text-ink">
      {/* Top Institutional Bar */}
      <header className="bg-white border-b border-rule sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-9 h-9 bg-navy text-white flex items-center justify-center rounded-md">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <span className="font-serif text-lg font-bold tracking-tight text-navy block leading-none">
                VeriVote
              </span>
              <p className="text-[11px] text-slate-500 mt-0.5 hidden sm:block">
                Plataforma Oficial de Votación Electrónica
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <span
              className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono border rounded ${
                liveConnected
                  ? 'bg-emerald-50 text-verified border-emerald-200'
                  : 'bg-amber-50 text-amber-700 border-amber-200'
              }`}
            >
              <Radio className="w-3 h-3" />
              {liveConnected ? 'EN LÍNEA' : 'RECONECTANDO'}
            </span>

            {session ? (
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-mutedbg text-navy border border-rule rounded text-xs font-medium">
                  <UserCheck className="w-3.5 h-3.5 text-verified" />
                  {session.role === 'Voter' && `Elector: ${session.sub}`}
                  {session.role === 'Auditor' && `Auditor: ${session.sub}`}
                  {session.role === 'Admin' && `Autoridad: ${session.sub}`}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-red-700 border border-rule rounded hover:bg-red-50 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Salir
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/elector/login"
                  className="px-3 py-1.5 bg-navy hover:bg-slate-800 text-white text-xs font-medium rounded transition-colors"
                >
                  Ingreso Elector
                </Link>
                <Link
                  to="/auditor/login"
                  className="hidden sm:inline-block px-2.5 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-rule text-xs font-medium rounded transition-colors"
                >
                  Auditoría
                </Link>
                <Link
                  to="/admin/login"
                  className="hidden sm:inline-block px-2.5 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-rule text-xs font-medium rounded transition-colors"
                >
                  Autoridad
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Role-Scoped Navigation */}
        <nav aria-label="Navegación principal" className="border-t border-rule/70 bg-slate-50/70">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center gap-1 overflow-x-auto">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `flex items-center gap-2 px-3.5 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
                  isActive
                    ? 'border-navy text-navy bg-white'
                    : 'border-transparent text-slate-600 hover:text-navy hover:bg-white/60'
                }`
              }
            >
              <Landmark className="w-4 h-4" />
              Inicio
            </NavLink>

            <NavLink
              to="/transparencia"
              className={({ isActive }) =>
                `flex items-center gap-2 px-3.5 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
                  isActive
                    ? 'border-navy text-navy bg-white'
                    : 'border-transparent text-slate-600 hover:text-navy hover:bg-white/60'
                }`
              }
            >
              <Eye className="w-4 h-4" />
              Transparencia y Resultados
            </NavLink>

            {session?.role === 'Voter' && (
              <NavLink
                to={`/elector/cabina/${session.electionId ?? ''}`}
                className={({ isActive }) =>
                  `flex items-center gap-2 px-3.5 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
                    isActive
                      ? 'border-navy text-navy bg-white'
                      : 'border-transparent text-slate-600 hover:text-navy hover:bg-white/60'
                  }`
                }
              >
                <Vote className="w-4 h-4" />
                Cabina de Votación
              </NavLink>
            )}

            {session?.role === 'Auditor' && (
              <NavLink
                to="/auditor/panel"
                className={({ isActive }) =>
                  `flex items-center gap-2 px-3.5 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
                    isActive
                      ? 'border-navy text-navy bg-white'
                      : 'border-transparent text-slate-600 hover:text-navy hover:bg-white/60'
                  }`
                }
              >
                <SearchCheck className="w-4 h-4" />
                Panel de Auditoría
              </NavLink>
            )}

            {session?.role === 'Admin' && (
              <NavLink
                to="/admin/consola"
                className={({ isActive }) =>
                  `flex items-center gap-2 px-3.5 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
                    isActive
                      ? 'border-navy text-navy bg-white'
                      : 'border-transparent text-slate-600 hover:text-navy hover:bg-white/60'
                  }`
                }
              >
                <Settings2 className="w-4 h-4" />
                Consola Electoral
              </NavLink>
            )}
          </div>
        </nav>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
        {children}
      </main>

      <footer className="border-t border-rule bg-white py-4 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-2">
          <span>
            VeriVote &copy; 2026 &bull; Plataforma Oficial de Votación Electrónica
          </span>
          <span className="font-mono">
            Registro Inmutable SHA-256 &bull; Voto Secreto y Verificable
          </span>
        </div>
      </footer>
    </div>
  );
}
