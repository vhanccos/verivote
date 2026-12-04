import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Lock, AlertTriangle, ArrowRight } from 'lucide-react';
import { API_BASE, ElectionSummary, formatPhase } from '../types';
import { Session } from '../authSession';

interface Props {
  elections: ElectionSummary[];
  onLogin: (session: Session) => void;
}

export default function VoterLoginPage({ elections, onLogin }: Props) {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [electionId, setElectionId] = useState(searchParams.get('election') ?? '');
  const [voterId, setVoterId] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!electionId && elections.length > 0) {
      const active = elections.find((e) => e.phase === 'Voting') ?? elections[0];
      setElectionId(active.id);
    }
  }, [elections, electionId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await fetch(`${API_BASE}/auth/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        voter_id: voterId.trim(),
        election_id: electionId,
        role: 'voter',
      }),
    });
    if (!res.ok) {
      setError(await res.text());
      return;
    }
    const data = await res.json();
    onLogin({
      token: data.token,
      sub: data.sub,
      role: 'Voter',
      electionId,
    });
    navigate(`/elector/cabina/${electionId}`);
  };

  return (
    <div className="max-w-md mx-auto py-8">
      <div className="bg-white border border-rule rounded-md p-6 sm:p-8 space-y-6">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase text-civic">
            <Lock className="w-3.5 h-3.5" />
            Portal del Elector
          </div>
          <h1 className="font-serif text-2xl font-bold text-ink">
            Identificación Ciudadana
          </h1>
          <p className="text-xs text-slate-600">
            Ingresa tu código de elector para acceder a la cabina de votación y al portal de transparencia.
          </p>
        </div>

        {error && (
          <div role="alert" className="p-3 bg-red-50 border border-red-300 text-red-800 rounded flex items-center gap-2 text-xs">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-ink mb-1">Proceso Electoral</label>
            <select
              value={electionId}
              onChange={(e) => setElectionId(e.target.value)}
              className="w-full px-3 py-2.5 bg-paper border border-rule rounded text-sm"
            >
              {elections.map((el) => (
                <option key={el.id} value={el.id}>
                  {el.title} ({formatPhase(el.phase)})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="dni-input" className="block text-xs font-medium text-ink mb-1">
              Código / DNI de Elector
            </label>
            <input
              id="dni-input"
              value={voterId}
              onChange={(e) => setVoterId(e.target.value)}
              placeholder="Ej: 20260004"
              required
              className="w-full px-3.5 py-2.5 bg-paper border border-rule rounded text-sm font-mono focus:outline-2 focus:outline-civic"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 bg-navy hover:bg-slate-800 text-white text-sm font-medium rounded flex items-center justify-center gap-2"
          >
            Ingresar a Cabina
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
