import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Lock, Eye, ShieldCheck, Users, CheckCircle2 } from 'lucide-react';
import { ElectionSummary } from '../types';

interface Props {
  elections: ElectionSummary[];
}

const phaseLabel: Record<string, string> = {
  Draft: 'En Preparación',
  Registration: 'Empadronamiento',
  Voting: 'Votación Abierta',
  Tallied: 'Escrutinio Cerrado',
  Audited: 'Auditada Oficialmente',
};

const phaseBadge: Record<string, string> = {
  Draft: 'bg-slate-100 text-slate-700 border-slate-300',
  Registration: 'bg-amber-50 text-amber-800 border-amber-300',
  Voting: 'bg-emerald-50 text-verified border-emerald-300',
  Tallied: 'bg-blue-50 text-civic border-blue-300',
  Audited: 'bg-indigo-50 text-navy border-indigo-300',
};

export default function ElectionsPortalPage({ elections }: Props) {
  const activeCount = elections.filter((e) => e.phase === 'Voting').length;
  const totalBallots = elections.reduce((acc, e) => acc + e.total_ballots, 0);

  return (
    <div className="space-y-8">
      {/* Institutional Hero */}
      <section className="grid lg:grid-cols-[1.35fr_0.65fr] gap-6 bg-white border border-rule rounded-md p-6 sm:p-8">
        <div className="space-y-4">
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-navy bg-mutedbg px-2.5 py-1 rounded border border-rule">
            <ShieldCheck className="w-3.5 h-3.5 text-verified" />
            Sistema Electoral Institucional
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-ink leading-tight">
            Votación Electrónica Segura, Secreta y Auditable
          </h1>
          <p className="text-slate-600 text-sm sm:text-base max-w-2xl leading-relaxed">
            Consulta los procesos electorales vigentes, revisa resultados oficiales certificados o
            ingresa con tu documento de elector para emitir tu sufragio con recibo criptográfico
            verificable.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              to="/elector/login"
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-navy hover:bg-slate-800 text-white text-sm font-medium rounded transition-colors"
            >
              Ingresar a Votar
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/transparencia"
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-slate-50 text-navy border border-rule text-sm font-medium rounded transition-colors"
            >
              <Eye className="w-4 h-4" />
              Transparencia y Resultados
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 border-t lg:border-t-0 lg:border-l border-rule pt-5 lg:pt-0 lg:pl-6">
          <div className="p-4 bg-paper border border-rule rounded">
            <div className="text-xs font-mono uppercase text-slate-500">Estado de Plataforma</div>
            <div className="mt-1 flex items-center gap-2 text-base font-bold text-verified">
              <CheckCircle2 className="w-5 h-5" />
              Operativa &bull; Urnas Íntegras
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="p-4 bg-paper border border-rule rounded">
              <div className="text-xs font-mono uppercase text-slate-500">En Votación</div>
              <div className="mt-1 text-2xl font-bold text-navy">{activeCount}</div>
            </div>
            <div className="p-4 bg-paper border border-rule rounded">
              <div className="text-xs font-mono uppercase text-slate-500">Sufragios</div>
              <div className="mt-1 text-2xl font-bold text-navy">{totalBallots}</div>
            </div>
          </div>
        </div>
      </section>

      {/* Elections Directory */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-xl font-bold text-ink">
            Procesos Electorales
          </h2>
          <span className="text-xs text-slate-500">
            Histórico y procesos activos
          </span>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {elections.map((el) => {
            const pct =
              el.registered_count > 0
                ? Math.round((el.voted_count / el.registered_count) * 100)
                : 0;
            return (
              <article
                key={el.id}
                className="bg-white border border-rule rounded-md p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <span
                    className={`inline-block text-[11px] font-mono font-semibold px-2.5 py-0.5 rounded border ${
                      phaseBadge[el.phase] ?? 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {phaseLabel[el.phase] ?? el.phase}
                  </span>

                  <div>
                    <h3 className="font-serif text-lg font-bold text-ink">{el.title}</h3>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">{el.description}</p>
                  </div>

                  <div className="space-y-1.5 pt-1">
                    <div className="flex justify-between text-xs text-slate-600">
                      <span className="flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" />
                        Participación: {el.voted_count} / {el.registered_count}
                      </span>
                      <span className="font-mono font-semibold">{pct}%</span>
                    </div>
                    <div className="h-2 bg-mutedbg rounded-sm overflow-hidden border border-rule/60">
                      <div className="h-full bg-navy" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 pt-3 border-t border-rule">
                  {el.phase === 'Voting' ? (
                    <Link
                      to={`/elector/login?election=${el.id}`}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-civic hover:bg-blue-700 text-white text-xs font-medium rounded transition-colors"
                    >
                      Ir a Votar
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  ) : (
                    <span className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-100 text-slate-500 text-xs font-medium rounded border border-rule">
                      <Lock className="w-3 h-3" />
                      {el.phase === 'Audited' ? 'Finalizada' : 'No abierta'}
                    </span>
                  )}
                  <Link
                    to={`/transparencia?election=${el.id}`}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-50 text-navy border border-rule text-xs font-medium rounded transition-colors"
                  >
                    Resultados
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
