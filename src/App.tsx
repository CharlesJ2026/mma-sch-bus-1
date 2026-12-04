import React, { useEffect, useState } from 'react';
import { RefreshCw, LogOut, Bus } from 'lucide-react';
import { AppData, AuthSession } from './types';
import { fetchBootstrap } from './api';
import { AdminPortal } from './views/AdminPortal';
import { DriverPortal } from './views/DriverPortal';
import { ParentPortal } from './views/ParentPortal';
import { LoginScreen } from './components/LoginScreen';

const SESSION_KEY = 'mma_sch_bus_1_session';

export const App: React.FC = () => {
  const [session, setSession] = useState<AuthSession | null>(() => {
    try {
      const saved = sessionStorage.getItem(SESSION_KEY);
      return saved ? (JSON.parse(saved) as AuthSession) : null;
    } catch {
      return null;
    }
  });

  const [data, setData] = useState<AppData | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const notify = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => {
      setToast((curr) => (curr?.msg === msg ? null : curr));
    }, 3400);
  };

  const loadData = async () => {
    try {
      const res = await fetchBootstrap();
      setData(res);
    } catch {
      notify('Unable to reach server. Retrying...', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!session) return;
    setLoading(true);
    loadData();
    const timer = setInterval(() => {
      fetchBootstrap()
        .then((res) => setData(res))
        .catch(() => {});
    }, 10000);
    return () => clearInterval(timer);
  }, [session]);

  const handleLoginSuccess = (newSession: AuthSession) => {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(newSession));
    setSession(newSession);
    notify(`Signed in as ${newSession.name}`, 'success');
  };

  const handleSignOut = () => {
    sessionStorage.removeItem(SESSION_KEY);
    setSession(null);
    setData(null);
  };

  // Gate 1: Require authenticated role login (Admin Login, Driver Login, or Parent Login)
  if (!session) {
    return <LoginScreen onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Sticky Mobile-First Top App Bar — Branded MMA Sch.Bus 1 + Sign Out */}
      <header className="sticky top-0 z-40 bg-slate-900 text-white shadow-md">
        <div className="max-w-xl mx-auto px-3.5 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs flex items-center justify-center shrink-0">
              <Bus className="w-4 h-4" />
            </div>
            <div className="truncate">
              <h1 className="font-extrabold text-sm leading-tight truncate">
                MMA Sch.Bus 1
              </h1>
              <p className="text-[10px] text-emerald-300 truncate">
                {session.role === 'admin'
                  ? 'Admin Command Console'
                  : session.role === 'driver'
                  ? `Driver Portal • ${session.name}`
                  : `Parent Portal • ${session.name}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={loadData}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200"
              title="Sync Live Data"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="px-2.5 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/30 text-rose-200 text-xs font-extrabold flex items-center gap-1"
              title="Sign Out"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* Toast Notification Banner */}
      {toast && (
        <div className="fixed top-16 left-0 right-0 z-50 px-4 pointer-events-none">
          <div
            className={`max-w-md mx-auto px-4 py-3 rounded-2xl shadow-xl text-xs font-extrabold text-white flex items-center justify-between ${
              toast.type === 'error' ? 'bg-rose-600' : 'bg-emerald-700'
            }`}
          >
            <span>{toast.msg}</span>
          </div>
        </div>
      )}

      {/* Main Mobile-Centered Viewport */}
      <main className="max-w-xl mx-auto px-3.5 pt-4">
        {loading || !data ? (
          <div className="py-20 text-center space-y-3">
            <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-sm font-bold text-slate-600">
              Loading MMA Sch.Bus 1...
            </p>
          </div>
        ) : (
          <>
            {session.role === 'admin' && (
              <AdminPortal data={data} onRefresh={setData} notify={notify} />
            )}
            {session.role === 'driver' && (
              <DriverPortal session={session} data={data} onRefresh={setData} notify={notify} />
            )}
            {session.role === 'parent' && (
              <ParentPortal session={session} data={data} onRefresh={setData} notify={notify} />
            )}
          </>
        )}
      </main>
    </div>
  );
};

export default App;
