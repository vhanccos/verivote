import React, { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import ElectionsPortalPage from './pages/ElectionsPortalPage';
import TransparencyPage from './pages/TransparencyPage';
import VoterLoginPage from './pages/VoterLoginPage';
import VoterBoothPage from './pages/VoterBoothPage';
import AuditorLoginPage from './pages/AuditorLoginPage';
import AuditCenterPage from './pages/AuditCenterPage';
import AdminLoginPage from './pages/AdminLoginPage';
import AdminConsolePage from './pages/AdminConsolePage';
import { API_BASE, ElectionSummary } from './types';
import { Session } from './authSession';

export default function App() {
  const [elections, setElections] = useState<ElectionSummary[]>([]);
  const [liveConnected, setLiveConnected] = useState(false);
  const [session, setSession] = useState<Session | null>(null);

  const fetchElections = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/elections`);
      if (res.ok) {
        setElections(await res.json());
      }
    } catch {
      // Backend offline
    }
  }, []);

  useEffect(() => {
    fetchElections();
    const sse = new EventSource(`${API_BASE}/events`);
    sse.onopen = () => setLiveConnected(true);
    sse.onmessage = () => fetchElections();
    sse.onerror = () => setLiveConnected(false);
    return () => sse.close();
  }, [fetchElections]);

  return (
    <BrowserRouter>
      <Layout
        liveConnected={liveConnected}
        session={session}
        onLogout={() => setSession(null)}
      >
        <Routes>
          {/* Vista General Pública */}
          <Route path="/" element={<ElectionsPortalPage elections={elections} />} />
          <Route path="/transparencia" element={<TransparencyPage elections={elections} />} />

          {/* Portal del Elector */}
          <Route
            path="/elector/login"
            element={<VoterLoginPage elections={elections} onLogin={setSession} />}
          />
          <Route
            path="/elector/cabina"
            element={<VoterBoothPage elections={elections} session={session} onRefresh={fetchElections} />}
          />
          <Route
            path="/elector/cabina/:id"
            element={<VoterBoothPage elections={elections} session={session} onRefresh={fetchElections} />}
          />

          {/* Portal de Auditoría */}
          <Route
            path="/auditor/login"
            element={<AuditorLoginPage onLogin={setSession} />}
          />
          <Route
            path="/auditor/panel"
            element={<AuditCenterPage elections={elections} session={session} />}
          />

          {/* Portal de Autoridad Electoral (Admin) */}
          <Route
            path="/admin/login"
            element={<AdminLoginPage onLogin={setSession} />}
          />
          <Route
            path="/admin/consola"
            element={<AdminConsolePage elections={elections} session={session} onRefresh={fetchElections} />}
          />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}
