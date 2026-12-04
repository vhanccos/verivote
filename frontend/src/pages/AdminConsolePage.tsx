import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import {
  Plus,
  UserPlus,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  AlertTriangle,
  X,
} from 'lucide-react';
import { API_BASE, ElectionSummary, VoterRollEntry, formatPhase } from '../types';
import { Session } from '../authSession';

interface Props {
  elections: ElectionSummary[];
  session: Session | null;
  onRefresh: () => void;
}

const PHASES = ['Draft', 'Registration', 'Voting', 'Tallied', 'Audited'];

export default function AdminConsolePage({ elections, session, onRefresh }: Props) {
  const [selectedId, setSelectedId] = useState<string>('');
  const [voters, setVoters] = useState<VoterRollEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [cand1, setCand1] = useState('');
  const [cand2, setCand2] = useState('');

  const [voterIdInput, setVoterIdInput] = useState('');
  const [voterNameInput, setVoterNameInput] = useState('');

  useEffect(() => {
    if (!selectedId && elections.length > 0) {
      setSelectedId(elections[0].id);
    }
  }, [elections, selectedId]);

  const activeElection = elections.find((e) => e.id === selectedId) ?? null;

  const fetchVoters = async (eid: string) => {
    if (!session) return;
    const res = await fetch(`${API_BASE}/elections/${eid}/voters`, {
      headers: { Authorization: `Bearer ${session.token}` },
    });
    if (res.ok) setVoters(await res.json());
  };

  useEffect(() => {
    if (selectedId && session?.role === 'Admin') {
      fetchVoters(selectedId);
    }
  }, [selectedId, elections, session]);

  if (!session || session.role !== 'Admin') {
    return <Navigate to="/admin/login" replace />;
  }

  const canRegisterVoters =
    activeElection?.phase === 'Draft' || activeElection?.phase === 'Registration';
  const canAdvancePhase = activeElection && activeElection.phase !== 'Audited';

  const handleAdvancePhase = async () => {
    if (!activeElection || !canAdvancePhase) return;
    setError(null);
    setNotice(null);
    const res = await fetch(`${API_BASE}/elections/${activeElection.id}/phase`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${session.token}` },
    });
    if (!res.ok) {
      setError(await res.text());
      return;
    }
    const phase = await res.json();
    setNotice(`Fase electoral actualizada a: ${formatPhase(phase)}`);
    onRefresh();
  };

  const handleRegisterVoter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeElection) return;
    setError(null);
    const res = await fetch(`${API_BASE}/elections/${activeElection.id}/voters`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.token}`,
      },
      body: JSON.stringify({
        voter_id: voterIdInput.trim(),
        full_name: voterNameInput.trim(),
      }),
    });
    if (!res.ok) {
      setError(await res.text());
      return;
    }
    setVoterIdInput('');
    setVoterNameInput('');
    setNotice('Ciudadano empadronado correctamente.');
    fetchVoters(activeElection.id);
    onRefresh();
  };

  const handleCreateElection = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await fetch(`${API_BASE}/elections`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.token}`,
      },
      body: JSON.stringify({
        title: newTitle,
        description: newDesc || 'Proceso electoral institucional.',
        candidates: [
          { name: cand1 || 'Opción A', party: 'Lista 1' },
          { name: cand2 || 'Opción B', party: 'Lista 2' },
        ],
      }),
    });
    if (!res.ok) {
      setError(await res.text());
      return;
    }
    const created = await res.json();
    setNewTitle('');
    setNewDesc('');
    setCand1('');
    setCand2('');
    setSelectedId(created.id);
    setShowCreateModal(false);
    setNotice(`Proceso "${created.title}" creado en estado Borrador.`);
    onRefresh();
  };

  return (
    <div className="space-y-6">
      {/* Header with Action Button */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-rule pb-4">
        <div>
          <span className="text-xs font-mono uppercase tracking-wider text-navy">
            Gestión Institucional (/admin/consola)
          </span>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-ink mt-1">
            Consola de Autoridad Electoral
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-verified border border-emerald-200 rounded text-xs font-mono">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {session.sub}
          </span>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-navy hover:bg-slate-800 text-white text-xs font-medium rounded transition-colors"
          >
            <Plus className="w-4 h-4" />
            Nuevo Proceso
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="p-4 bg-red-50 border border-red-300 text-red-800 rounded flex items-center gap-3 text-sm">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div className="p-4 bg-emerald-50 border border-emerald-300 text-emerald-900 rounded flex items-center gap-3 text-sm">
          <CheckCircle2 className="w-5 h-5 shrink-0 text-verified" />
          <span>{notice}</span>
        </div>
      )}

      {/* Selector + Phase Stepper */}
      <section className="bg-white border border-rule rounded-md p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="w-full sm:w-[420px]">
            <label className="block text-xs font-mono text-slate-500 mb-1">Proceso administrado</label>
            <select
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              className="w-full px-3 py-2 bg-paper border border-rule rounded text-sm"
            >
              {elections.map((el) => (
                <option key={el.id} value={el.id}>
                  {el.title} ({formatPhase(el.phase)})
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            disabled={!canAdvancePhase}
            onClick={handleAdvancePhase}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-civic hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed text-white text-sm font-medium rounded transition-colors"
          >
            {canAdvancePhase ? (
              <>
                Avanzar a Siguiente Fase
                <ArrowRight className="w-4 h-4" />
              </>
            ) : (
              'Proceso Finalizado (Auditada)'
            )}
          </button>
        </div>

        {activeElection && (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {PHASES.map((p) => (
              <div
                key={p}
                className={`p-3 rounded border text-center text-xs font-mono font-semibold ${
                  activeElection.phase === p
                    ? 'bg-navy text-white border-navy'
                    : 'bg-paper text-slate-500 border-rule'
                }`}
              >
                {formatPhase(p)}
              </div>
            ))}
          </div>
        )}
      </section>

      {activeElection && (
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Live Tally */}
          <section className="bg-white border border-rule rounded-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-lg font-bold text-ink flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-navy" />
                Escrutinio en Tiempo Real
              </h2>
              <span className="text-xs font-mono text-slate-500">Total: {activeElection.total_ballots}</span>
            </div>
            <div className="space-y-3">
              {activeElection.candidates.map((c) => {
                const pct =
                  activeElection.total_ballots > 0
                    ? Math.round((c.votes / activeElection.total_ballots) * 100)
                    : 0;
                return (
                  <div key={c.id} className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="font-medium text-ink">{c.name}</span>
                      <span className="font-mono text-xs text-slate-600">{c.votes} ({pct}%)</span>
                    </div>
                    <div className="h-3 bg-mutedbg rounded-sm overflow-hidden border border-rule/50">
                      <div className="h-full bg-civic transition-all duration-300" style={{ width: `${pct}%` }} />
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

          {/* Voter Roll */}
          <section className="bg-white border border-rule rounded-md p-6 space-y-4">
            <h2 className="font-serif text-lg font-bold text-ink flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-navy" />
              Padrón Electoral ({voters.length})
            </h2>
            {canRegisterVoters ? (
              <form onSubmit={handleRegisterVoter} className="grid sm:grid-cols-[0.8fr_1.2fr_auto] gap-2">
                <input
                  value={voterIdInput}
                  onChange={(e) => setVoterIdInput(e.target.value)}
                  placeholder="DNI / ID (ej. 20260026)"
                  required
                  className="px-3 py-2 bg-paper border border-rule rounded text-xs font-mono"
                />
                <input
                  value={voterNameInput}
                  onChange={(e) => setVoterNameInput(e.target.value)}
                  placeholder="Nombre completo"
                  required
                  className="px-3 py-2 bg-paper border border-rule rounded text-xs"
                />
                <button type="submit" className="px-3.5 py-2 bg-navy text-white text-xs font-medium rounded hover:bg-slate-800">
                  Empadronar
                </button>
              </form>
            ) : (
              <p className="text-xs text-slate-500 bg-paper border border-rule rounded px-3 py-2">
                El empadronamiento está cerrado en fase <strong>{formatPhase(activeElection.phase)}</strong>.
              </p>
            )}
            <div className="max-h-72 overflow-y-auto border border-rule rounded">
              <table className="w-full text-left text-xs">
                <thead className="bg-mutedbg text-navy font-mono sticky top-0">
                  <tr>
                    <th className="p-2.5">ID</th>
                    <th className="p-2.5">Ciudadano</th>
                    <th className="p-2.5">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-rule">
                  {voters.map((v) => (
                    <tr key={v.voter_id}>
                      <td className="p-2.5 font-mono">{v.voter_id}</td>
                      <td className="p-2.5">{v.full_name}</td>
                      <td className="p-2.5">
                        <span
                          className={`px-2 py-0.5 rounded font-mono text-[11px] ${
                            v.has_voted ? 'bg-emerald-50 text-verified border border-emerald-200' : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {v.has_voted ? 'VOTÓ' : 'PENDIENTE'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* Modal: Convocar Nuevo Proceso Electoral */}
      {showCreateModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-election-title"
          className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-[1px] flex items-center justify-center p-4"
        >
          <div className="bg-white border border-rule rounded-md max-w-lg w-full p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-rule pb-3">
              <h2 id="create-election-title" className="font-serif text-lg font-bold text-ink">
                Convocar Nuevo Proceso Electoral
              </h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                aria-label="Cerrar modal"
                className="p-1 text-slate-500 hover:text-ink rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateElection} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-ink mb-1">Título oficial</label>
                <input
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Ej: Elección Representantes 2026"
                  required
                  className="w-full px-3 py-2 bg-paper border border-rule rounded text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink mb-1">Descripción</label>
                <input
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Breve descripción del proceso"
                  className="w-full px-3 py-2 bg-paper border border-rule rounded text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-ink mb-1">Opción / Lista 1</label>
                  <input
                    value={cand1}
                    onChange={(e) => setCand1(e.target.value)}
                    placeholder="Nombre candidato 1"
                    required
                    className="w-full px-3 py-2 bg-paper border border-rule rounded text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink mb-1">Opción / Lista 2</label>
                  <input
                    value={cand2}
                    onChange={(e) => setCand2(e.target.value)}
                    placeholder="Nombre candidato 2"
                    required
                    className="w-full px-3 py-2 bg-paper border border-rule rounded text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-rule">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 border border-rule rounded hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-navy hover:bg-slate-800 text-white text-xs font-medium rounded"
                >
                  Crear en Borrador
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
