import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SearchCheck, AlertTriangle, ArrowRight } from 'lucide-react';
import { API_BASE } from '../types';
import { Session } from '../authSession';

interface Props {
  onLogin: (session: Session) => void;
}

export default function AuditorLoginPage({ onLogin }: Props) {
  const navigate = useNavigate();
  const [username, setUsername] = useState('auditor-01');
  const [accessCode, setAccessCode] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await fetch(`${API_BASE}/auth/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        voter_id: username.trim(),
        role: 'auditor',
        access_code: accessCode.trim(),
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
      role: 'Auditor',
    });
    navigate('/auditor/panel');
  };

  return (
    <div className="max-w-md mx-auto py-8">
      <div className="bg-white border border-rule rounded-md p-6 sm:p-8 space-y-6">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase text-navy">
            <SearchCheck className="w-3.5 h-3.5" />
            Fiscalización Externa
          </div>
          <h1 className="font-serif text-2xl font-bold text-ink">
            Acceso de Auditoría
          </h1>
          <p className="text-xs text-slate-600">
            Ingresa tus credenciales de observador acreditado para inspeccionar el registro criptográfico completo.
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
            <label className="block text-xs font-medium text-ink mb-1">Usuario Auditor</label>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 bg-paper border border-rule rounded text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink mb-1">Clave de Acreditación</label>
            <input
              type="password"
              value={accessCode}
              onChange={(e) => setAccessCode(e.target.value)}
              placeholder="Clave de auditor"
              required
              className="w-full px-3.5 py-2.5 bg-paper border border-rule rounded text-sm font-mono"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 bg-navy hover:bg-slate-800 text-white text-sm font-medium rounded flex items-center justify-center gap-2"
          >
            Acceder al Panel de Auditoría
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
