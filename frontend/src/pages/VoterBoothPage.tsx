import React, { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowRight, Check, Copy, ShieldCheck } from 'lucide-react';
import { API_BASE, ElectionSummary, MerkleProofStep, formatPhase } from '../types';
import { Session } from '../authSession';

interface Props {
  elections: ElectionSummary[];
  session: Session | null;
  onRefresh: () => void;
}

export default function VoterBoothPage({ elections, session, onRefresh }: Props) {
  const { id } = useParams();
  const targetId = id ?? session?.electionId ?? '';
  const activeElection = elections.find((e) => e.id === targetId) ?? null;

  const [selectedCandidate, setSelectedCandidate] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{
    receipt_hash: string;
    merkle_root: string;
    merkle_proof: MerkleProofStep[];
    block_index: number;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (activeElection && activeElection.candidates.length > 0 && selectedCandidate === null && !receipt) {
      setSelectedCandidate(activeElection.candidates[0].id);
    }
  }, [activeElection, selectedCandidate, receipt]);

  if (!session || session.role !== 'Voter') {
    return <Navigate to="/elector/login" replace />;
  }

  const handleCastVote = async () => {
    if (!activeElection) return;
    setError(null);
    const res = await fetch(`${API_BASE}/elections/${activeElection.id}/vote`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.token}`,
      },
      body: JSON.stringify({ candidate_id: selectedCandidate }),
    });
    if (!res.ok) {
      setError(await res.text());
      return;
    }
    const data = await res.json();
    setReceipt(data);
    onRefresh();
  };

  const copyReceipt = () => {
    if (!receipt) return;
    navigator.clipboard.writeText(receipt.receipt_hash);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-rule pb-4">
        <div>
          <span className="text-xs font-mono uppercase tracking-wider text-civic">
            Cabina de Votación Privada
          </span>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-ink mt-1">
            {activeElection?.title ?? 'Cargando cédula...'}
          </h1>
        </div>
        <span className="text-xs font-mono px-2.5 py-1 bg-mutedbg text-navy border border-rule rounded">
          Elector: {session.sub}
        </span>
      </div>

      {error && (
        <div role="alert" className="p-4 bg-red-50 border border-red-300 text-red-800 rounded flex items-center gap-3 text-sm">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {activeElection && activeElection.phase !== 'Voting' && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded text-sm text-amber-900">
          La votación para este proceso no está abierta actualmente (estado actual:{' '}
          <strong>{formatPhase(activeElection.phase)}</strong>).
        </div>
      )}

      <section className="bg-white border border-rule rounded-md p-6 space-y-6">
        <h2 className="font-serif text-lg font-bold text-ink">
          Selecciona tu opción en la cédula electoral
        </h2>

        <div className="grid sm:grid-cols-2 gap-3">
          {activeElection?.candidates.map((c) => {
            const selected = selectedCandidate === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCandidate(c.id)}
                className={`p-4 rounded border text-left transition-colors ${
                  selected
                    ? 'bg-blue-50/70 border-civic ring-1 ring-civic'
                    : 'bg-paper border-rule hover:border-slate-400'
                }`}
              >
                <div className="font-semibold text-ink">{c.name}</div>
                <div className="text-xs text-slate-600 mt-1">{c.party}</div>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setSelectedCandidate(null)}
            className={`p-4 rounded border text-left transition-colors ${
              selectedCandidate === null
                ? 'bg-blue-50/70 border-civic ring-1 ring-civic'
                : 'bg-paper border-rule hover:border-slate-400'
            }`}
          >
            <div className="font-semibold text-ink">Voto en Blanco</div>
            <div className="text-xs text-slate-600 mt-1">No seleccionar ninguna lista</div>
          </button>
        </div>

        <button
          type="button"
          disabled={activeElection?.phase !== 'Voting'}
          onClick={handleCastVote}
          className="w-full py-3 bg-verified hover:bg-green-700 disabled:bg-slate-200 disabled:text-slate-500 text-white font-semibold text-sm rounded transition-colors flex items-center justify-center gap-2"
        >
          <ShieldCheck className="w-4 h-4" />
          Confirmar y Emitir Voto Único
          <ArrowRight className="w-4 h-4" />
        </button>

        {receipt && (
          <div className="p-5 bg-emerald-50/60 border border-emerald-300 rounded space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold uppercase text-verified">
                Comprobante Oficial de Sufragio (Bloque #{receipt.block_index})
              </span>
              <button
                type="button"
                onClick={copyReceipt}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-white border border-rule rounded hover:bg-slate-50"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-verified" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copiado' : 'Copiar'}
              </button>
            </div>
            <div className="p-2.5 bg-white border border-rule rounded font-mono text-xs break-all text-ink">
              {receipt.receipt_hash}
            </div>
            <div className="flex justify-end">
              <Link
                to={`/transparencia?election=${activeElection?.id}&receipt=${receipt.receipt_hash}`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-civic hover:underline"
              >
                Comprobar mi voto en Transparencia
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
