import React, { useEffect, useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { SearchCheck, CheckCircle2, XCircle, GitBranch, Hash } from 'lucide-react';
import { API_BASE, AuditResponse, ElectionSummary, VerifyReceiptResponse, formatPhase } from '../types';
import { Session } from '../authSession';

interface Props {
  elections: ElectionSummary[];
  session: Session | null;
}

export default function AuditCenterPage({ elections, session }: Props) {
  const [searchParams] = useSearchParams();
  const [electionId, setElectionId] = useState<string>(searchParams.get('election') ?? '');
  const [receiptInput, setReceiptInput] = useState<string>(searchParams.get('receipt') ?? '');
  const [audit, setAudit] = useState<AuditResponse | null>(null);
  const [verification, setVerification] = useState<VerifyReceiptResponse | null>(null);

  useEffect(() => {
    if (!electionId && elections.length > 0) {
      setElectionId(elections[0].id);
    }
  }, [elections, electionId]);

  useEffect(() => {
    if (!electionId) return;
    fetch(`${API_BASE}/elections/${electionId}/audit`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => setAudit(data))
      .catch(() => {});
  }, [electionId, elections]);

  if (!session || session.role !== 'Auditor') {
    return <Navigate to="/auditor/login" replace />;
  }

  const handleVerify = async (hashToVerify?: string) => {
    const target = (hashToVerify ?? receiptInput).trim();
    if (!electionId || !target) return;
    setReceiptInput(target);
    const res = await fetch(`${API_BASE}/elections/${electionId}/audit/verify/${target}`);
    if (res.ok) {
      setVerification(await res.json());
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-rule pb-4">
        <div>
          <span className="text-xs font-mono uppercase tracking-wider text-civic">
            Fiscalización Criptográfica (/auditor/panel)
          </span>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-ink mt-1">
            Panel de Auditoría Externa
          </h1>
        </div>
        <div className="w-full sm:w-80">
          <label className="block text-xs font-mono text-slate-500 mb-1">Proceso auditado</label>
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

      {/* Receipt & Merkle Proof Verifier */}
      <section className="bg-white border border-rule rounded-md p-6 space-y-4">
        <div className="flex items-center gap-2">
          <SearchCheck className="w-5 h-5 text-navy" />
          <h2 className="font-serif text-lg font-bold text-ink">
            Verificación de Recibo e Inclusión Merkle
          </h2>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            value={receiptInput}
            onChange={(e) => setReceiptInput(e.target.value)}
            placeholder="Pegar SHA-256 receipt hash o seleccionar un bloque abajo..."
            className="flex-1 px-3.5 py-2.5 bg-paper border border-rule rounded text-sm font-mono"
          />
          <button
            type="button"
            onClick={() => handleVerify()}
            className="px-5 py-2.5 bg-navy hover:bg-slate-800 text-white text-sm font-medium rounded"
          >
            Verificar Prueba Merkle
          </button>
        </div>

        {verification && (
          <div className="p-4 bg-paper border border-rule rounded space-y-4">
            <div className="grid sm:grid-cols-3 gap-3 text-sm">
              <div className="p-3 bg-white border border-rule rounded flex items-center gap-2">
                {verification.found ? <CheckCircle2 className="w-4 h-4 text-verified" /> : <XCircle className="w-4 h-4 text-red-600" />}
                <span>En Registro: <strong>{verification.found ? 'SÍ' : 'NO'}</strong></span>
              </div>
              <div className="p-3 bg-white border border-rule rounded flex items-center gap-2">
                {verification.chain_valid ? <CheckCircle2 className="w-4 h-4 text-verified" /> : <XCircle className="w-4 h-4 text-red-600" />}
                <span>Hash-Chain: <strong>{verification.chain_valid ? 'ÍNTEGRA' : 'ROTA'}</strong></span>
              </div>
              <div className="p-3 bg-white border border-rule rounded flex items-center gap-2">
                {verification.merkle_valid ? <CheckCircle2 className="w-4 h-4 text-verified" /> : <XCircle className="w-4 h-4 text-red-600" />}
                <span>Merkle Proof: <strong>{verification.merkle_valid ? 'VÁLIDA' : 'INVÁLIDA'}</strong></span>
              </div>
            </div>

            {verification.proof.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-mono uppercase text-slate-500 flex items-center gap-1.5">
                  <GitBranch className="w-3.5 h-3.5" />
                  Ruta de Hermanos Merkle ({verification.proof.length} niveles hasta Root)
                </div>
                <div className="space-y-1.5">
                  {verification.proof.map((step, i) => (
                    <div key={i} className="p-2 bg-white border border-rule rounded text-xs font-mono flex items-center justify-between gap-3">
                      <span className="px-2 py-0.5 bg-mutedbg text-navy rounded">
                        Nivel {i + 1} ({step.is_left ? 'L' : 'R'})
                      </span>
                      <span className="truncate text-slate-700">{step.sibling_hash}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Immutable Hash-Chain Ledger */}
      <section className="bg-white border border-rule rounded-md p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Hash className="w-5 h-5 text-navy" />
            <h2 className="font-serif text-lg font-bold text-ink">
              Libro de Auditoría Inmutable ({audit?.total_entries ?? 0} bloques)
            </h2>
          </div>
          <span className="text-xs font-mono px-2.5 py-1 bg-emerald-50 text-verified border border-emerald-200 rounded">
            Cadena: {audit?.chain_valid ? 'ÍNTEGRA' : 'ALTERADA'}
          </span>
        </div>

        <div className="p-3 bg-paper border border-rule rounded text-xs font-mono text-navy break-all">
          <strong>Merkle Root Actual:</strong> {audit?.merkle_root ?? '...'}
        </div>

        <div className="overflow-x-auto border border-rule rounded">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-mutedbg text-navy font-mono uppercase">
              <tr>
                <th className="p-3 border-b border-rule">Bloque</th>
                <th className="p-3 border-b border-rule">Timestamp</th>
                <th className="p-3 border-b border-rule">Receipt Hash</th>
                <th className="p-3 border-b border-rule">Previous Hash</th>
                <th className="p-3 border-b border-rule">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule font-mono">
              {audit?.entries.map((entry) => (
                <tr key={entry.index} className="hover:bg-paper">
                  <td className="p-3 font-semibold text-navy">#{entry.index}</td>
                  <td className="p-3 text-slate-600">{entry.timestamp.slice(0, 19)}</td>
                  <td className="p-3 text-verified max-w-[200px] truncate">{entry.receipt_hash}</td>
                  <td className="p-3 text-slate-500 max-w-[160px] truncate">{entry.prev_hash}</td>
                  <td className="p-3">
                    <button
                      type="button"
                      onClick={() => handleVerify(entry.receipt_hash)}
                      className="text-civic hover:underline font-sans font-medium"
                    >
                      Inspeccionar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
