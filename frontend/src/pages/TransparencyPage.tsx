import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Eye, CheckCircle2, XCircle, SearchCheck, BarChart3 } from 'lucide-react';
import { API_BASE, ElectionSummary, VerifyReceiptResponse, formatPhase } from '../types';

interface Props {
  elections: ElectionSummary[];
}

export default function TransparencyPage({ elections }: Props) {
  const [searchParams] = useSearchParams();
  const [electionId, setElectionId] = useState(searchParams.get('election') ?? '');
  const [receiptInput, setReceiptInput] = useState(searchParams.get('receipt') ?? '');
  const [verification, setVerification] = useState<VerifyReceiptResponse | null>(null);

  useEffect(() => {
    if (!electionId && elections.length > 0) {
      setElectionId(elections[0].id);
    }
  }, [elections, electionId]);

  const activeElection = elections.find((e) => e.id === electionId) ?? null;

  const handleVerify = async (hash?: string) => {
    const target = (hash ?? receiptInput).trim();
    if (!electionId || !target) return;
    setReceiptInput(target);
    const res = await fetch(`${API_BASE}/elections/${electionId}/audit/verify/${target}`);
    if (res.ok) setVerification(await res.json());
  };

  useEffect(() => {
    if (searchParams.get('receipt') && electionId) {
      handleVerify(searchParams.get('receipt')!);
    }
  }, [electionId]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-rule pb-4">
        <div>
          <span className="text-xs font-mono uppercase tracking-wider text-civic flex items-center gap-1.5">
            <Eye className="w-3.5 h-3.5" />
            Portal Ciudadano de Transparencia
          </span>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-ink mt-1">
            Resultados Oficiales y Verificación de Voto
          </h1>
        </div>
        <div className="w-full sm:w-80">
          <label className="block text-xs font-mono text-slate-500 mb-1">Proceso electoral</label>
          <select
            value={electionId}
            onChange={(e) => {
              setElectionId(e.target.value);
              setVerification(null);
            }}
            className="w-full px-3 py-2 bg-white border border-rule rounded text-sm"
          >
            {elections.map((el) => (
              <option key={el.id} value={el.id}>
                {el.title} ({formatPhase(el.phase)})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Receipt Verification */}
      <section className="bg-white border border-rule rounded-md p-6 space-y-4">
        <div className="flex items-center gap-2">
          <SearchCheck className="w-5 h-5 text-navy" />
          <h2 className="font-serif text-lg font-bold text-ink">
            Comprobar mi Comprobante de Votación
          </h2>
        </div>
        <p className="text-xs text-slate-600">
          Ingresa el código SHA-256 recibido al finalizar tu voto para confirmar que fue incluido en la urna digital sin revelar tu preferencia.
        </p>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            value={receiptInput}
            onChange={(e) => setReceiptInput(e.target.value)}
            placeholder="Código de comprobante SHA-256..."
            className="flex-1 px-3.5 py-2.5 bg-paper border border-rule rounded text-sm font-mono"
          />
          <button
            type="button"
            onClick={() => handleVerify()}
            className="px-5 py-2.5 bg-navy hover:bg-slate-800 text-white text-sm font-medium rounded"
          >
            Verificar Inclusión
          </button>
        </div>

        {verification && (
          <div className="p-4 bg-paper border border-rule rounded flex flex-wrap items-center gap-4 text-sm">
            {verification.found && verification.merkle_valid ? (
              <div className="flex items-center gap-2 text-verified font-medium">
                <CheckCircle2 className="w-5 h-5" />
                Sufragio confirmado en el registro oficial (Bloque #{verification.entry?.index}).
              </div>
            ) : (
              <div className="flex items-center gap-2 text-red-700 font-medium">
                <XCircle className="w-5 h-5" />
                Comprobante no encontrado en este proceso electoral.
              </div>
            )}
          </div>
        )}
      </section>

      {/* Public Results */}
      {activeElection && (
        <section className="bg-white border border-rule rounded-md p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-serif text-lg font-bold text-ink flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-navy" />
              Escrutinio Consolidado — {activeElection.title}
            </h2>
            <span className="text-xs font-mono px-2.5 py-1 bg-mutedbg text-navy border border-rule rounded">
              Estado: {formatPhase(activeElection.phase)} &bull; {activeElection.total_ballots} votos
            </span>
          </div>

          <div className="space-y-3 pt-2">
            {activeElection.candidates.map((c) => {
              const pct =
                activeElection.total_ballots > 0
                  ? Math.round((c.votes / activeElection.total_ballots) * 100)
                  : 0;
              return (
                <div key={c.id} className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <div>
                      <span className="font-semibold text-ink">{c.name}</span>
                      <span className="text-xs text-slate-500 ml-2">({c.party})</span>
                    </div>
                    <span className="font-mono text-xs text-slate-700">
                      {c.votes} votos ({pct}%)
                    </span>
                  </div>
                  <div className="h-3 bg-mutedbg rounded-sm overflow-hidden border border-rule/50">
                    <div
                      className="h-full bg-navy transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
            <div className="pt-2 border-t border-rule text-xs font-mono text-slate-600 flex justify-between">
              <span>Votos en blanco:</span>
              <span>{activeElection.blank_votes}</span>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
