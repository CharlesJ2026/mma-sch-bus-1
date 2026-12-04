import React, { useEffect, useState } from 'react';
import { Shield, Smartphone, UserCheck, Lock, Bus, ChevronDown, ChevronUp } from 'lucide-react';
import { AuthSession } from '../types';
import { apiRequest } from '../api';
import { SmartOptionSelect } from './SmartOptionSelect';

interface LoginOptionDriver {
  id: number;
  name: string;
  role: string;
}

interface LoginOptionParent {
  id: number;
  name: string;
  phone: string;
}

interface LoginScreenProps {
  onLoginSuccess: (session: AuthSession) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLoginSuccess }) => {
  // Option Method: Login portal starts unselected ('') so user explicitly selects their side
  const [selectedPortal, setSelectedPortal] = useState<'' | 'admin' | 'driver' | 'parent'>('');

  const [drivers, setDrivers] = useState<LoginOptionDriver[]>([]);
  const [parents, setParents] = useState<LoginOptionParent[]>([]);

  // Admin Login fields
  const [adminUser, setAdminUser] = useState('');
  const [adminPass, setAdminPass] = useState('');

  // Driver Login fields
  const [driverId, setDriverId] = useState('');
  const [driverPin, setDriverPin] = useState('');

  // Parent Login fields
  const [parentId, setParentId] = useState('');
  const [parentPin, setParentPin] = useState('');

  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showDemoHelp, setShowDemoHelp] = useState(false);

  useEffect(() => {
    fetch('/api/auth/login-options')
      .then((r) => r.json())
      .then((d) => {
        setDrivers(d.drivers || []);
        setParents(d.parents || []);
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!selectedPortal) {
      setErrorMsg('Please select your Login Portal first.');
      return;
    }

    setSubmitting(true);
    try {
      if (selectedPortal === 'admin') {
        const res = await apiRequest('/api/auth/login', 'POST', {
          role: 'admin',
          username: adminUser,
          password: adminPass,
        });
        if (res.session) onLoginSuccess(res.session);
      } else if (selectedPortal === 'driver') {
        const res = await apiRequest('/api/auth/login', 'POST', {
          role: 'driver',
          staff_id: driverId,
          pin: driverPin,
        });
        if (res.session) onLoginSuccess(res.session);
      } else if (selectedPortal === 'parent') {
        const res = await apiRequest('/api/auth/login', 'POST', {
          role: 'parent',
          parent_id: parentId,
          pin: parentPin,
        });
        if (res.session) onLoginSuccess(res.session);
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Login failed. Check credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-900 to-emerald-950 flex flex-col justify-center px-4 py-8">
      <div className="w-full max-w-md mx-auto space-y-5">
        {/* App Branding */}
        <div className="text-center space-y-2">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-500 text-slate-950 flex items-center justify-center shadow-lg shadow-emerald-500/25">
            <Bus className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">MMA Sch.Bus 1</h1>
          <p className="text-xs text-emerald-300 font-medium">
            Murtala Muhammed Airport Schools • Secure Role Portal
          </p>
        </div>

        {/* Main Login Card */}
        <div className="bg-white rounded-3xl p-5 shadow-2xl border border-slate-200 space-y-4">
          <div>
            <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">
              1. Choose Your Portal to Sign In
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedPortal('admin');
                  setErrorMsg('');
                }}
                className={`p-3 rounded-2xl border text-center transition-all flex flex-col items-center gap-1 ${
                  selectedPortal === 'admin'
                    ? 'bg-slate-900 text-white border-slate-900 shadow-md'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-400'
                }`}
              >
                <Shield className="w-5 h-5" />
                <span className="text-xs font-extrabold">Admin</span>
                <span className="text-[10px] opacity-75">Command</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedPortal('driver');
                  setErrorMsg('');
                }}
                className={`p-3 rounded-2xl border text-center transition-all flex flex-col items-center gap-1 ${
                  selectedPortal === 'driver'
                    ? 'bg-blue-600 text-white border-blue-600 shadow-md'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-blue-300'
                }`}
              >
                <Smartphone className="w-5 h-5" />
                <span className="text-xs font-extrabold">Driver</span>
                <span className="text-[10px] opacity-75">Crew App</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedPortal('parent');
                  setErrorMsg('');
                }}
                className={`p-3 rounded-2xl border text-center transition-all flex flex-col items-center gap-1 ${
                  selectedPortal === 'parent'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-md'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-emerald-300'
                }`}
              >
                <UserCheck className="w-5 h-5" />
                <span className="text-xs font-extrabold">Parent</span>
                <span className="text-[10px] opacity-75">Family</span>
              </button>
            </div>
          </div>

          {!selectedPortal ? (
            <div className="bg-slate-50 border border-dashed border-slate-300 rounded-2xl p-5 text-center space-y-1">
              <Lock className="w-5 h-5 text-slate-400 mx-auto" />
              <div className="text-xs font-bold text-slate-700">
                Select Admin, Driver, or Parent above
              </div>
              <p className="text-[11px] text-slate-500">
                Each portal requires dedicated role credentials and keeps permissions strictly separated.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5 pt-1">
              {selectedPortal === 'admin' && (
                <div className="space-y-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
                  <div className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                    <Shield className="w-4 h-4 text-emerald-600" />
                    Admin Operations & Finance Login
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Admin Username *
                    </label>
                    <input
                      type="text"
                      autoComplete="username"
                      placeholder="Enter Admin username"
                      value={adminUser}
                      onChange={(e) => setAdminUser(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Admin Password *
                    </label>
                    <input
                      type="password"
                      autoComplete="current-password"
                      placeholder="Enter Admin password"
                      value={adminPass}
                      onChange={(e) => setAdminPass(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
                    />
                  </div>
                </div>
              )}

              {selectedPortal === 'driver' && (
                <div className="space-y-3 bg-blue-50/60 p-3.5 rounded-2xl border border-blue-200">
                  <div className="text-xs font-extrabold text-blue-950 flex items-center gap-1.5">
                    <Smartphone className="w-4 h-4 text-blue-600" />
                    Driver & Crew Trip Login
                  </div>
                  <SmartOptionSelect
                    required
                    label="Select Driver / Crew Name"
                    placeholder="-- Choose Your Name --"
                    value={driverId}
                    onChange={setDriverId}
                    options={drivers.map((d) => ({
                      value: String(d.id),
                      label: d.name,
                      sublabel: d.role,
                    }))}
                  />
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      4-Digit Driver Staff PIN *
                    </label>
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="Enter your Staff PIN"
                      value={driverPin}
                      onChange={(e) => setDriverPin(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-blue-300 bg-white font-mono text-center tracking-widest text-base font-extrabold"
                    />
                  </div>
                </div>
              )}

              {selectedPortal === 'parent' && (
                <div className="space-y-3 bg-emerald-50/60 p-3.5 rounded-2xl border border-emerald-200">
                  <div className="text-xs font-extrabold text-emerald-950 flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4 text-emerald-600" />
                    Parent & Guardian Family Login
                  </div>
                  <SmartOptionSelect
                    required
                    label="Select Family Account"
                    placeholder="-- Choose Parent / Guardian --"
                    value={parentId}
                    onChange={setParentId}
                    options={parents.map((p) => ({
                      value: String(p.id),
                      label: p.name,
                      sublabel: p.phone,
                    }))}
                  />
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      4-Digit Family Portal PIN *
                    </label>
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="Enter Family Portal PIN"
                      value={parentPin}
                      onChange={(e) => setParentPin(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-emerald-300 bg-white font-mono text-center tracking-widest text-base font-extrabold"
                    />
                  </div>
                </div>
              )}

              {errorMsg && (
                <div className="bg-rose-50 border border-rose-300 text-rose-800 rounded-xl px-3.5 py-2.5 text-xs font-bold">
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className={`w-full py-3.5 rounded-xl font-extrabold text-sm text-white shadow-md transition-all ${
                  selectedPortal === 'admin'
                    ? 'bg-slate-900 hover:bg-slate-800'
                    : selectedPortal === 'driver'
                    ? 'bg-blue-600 hover:bg-blue-700'
                    : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {submitting
                  ? 'Signing In...'
                  : selectedPortal === 'admin'
                  ? 'Sign In to Admin Command'
                  : selectedPortal === 'driver'
                  ? 'Sign In to Driver Portal'
                  : 'Sign In to Parent Portal'}
              </button>
            </form>
          )}

          {/* Tester / Demo Credentials Helper for External Testing & Feedback */}
          <div className="pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowDemoHelp(!showDemoHelp)}
              className="w-full flex items-center justify-between text-[11px] font-bold text-slate-500 hover:text-slate-800 py-1"
            >
              <span>Testing & Feedback Sample Credentials</span>
              {showDemoHelp ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            {showDemoHelp && (
              <div className="mt-2 bg-slate-50 rounded-xl p-3 text-[11px] text-slate-700 space-y-1.5 border border-slate-200">
                <div>
                  <strong className="text-slate-900">Admin Login:</strong> Username{' '}
                  <code className="bg-white px-1.5 py-0.5 rounded border font-mono font-bold">admin</code>{' '}
                  • Password{' '}
                  <code className="bg-white px-1.5 py-0.5 rounded border font-mono font-bold">mma2026</code>
                </div>
                <div>
                  <strong className="text-blue-800">Driver Login:</strong>{' '}
                  <span>Mr. Emeka Okafor</span> → PIN{' '}
                  <code className="bg-white px-1.5 py-0.5 rounded border font-mono font-bold">1001</code>{' '}
                  (Mr. Ebuka Nwosu → <code className="font-mono font-bold">1002</code>)
                </div>
                <div>
                  <strong className="text-emerald-800">Parent Login:</strong>{' '}
                  <span>Mrs. Ngozi Eze-Obi</span> → PIN{' '}
                  <code className="bg-white px-1.5 py-0.5 rounded border font-mono font-bold">4821</code>{' '}
                  (Capt. Kunle Balogun → <code className="font-mono font-bold">7734</code>)
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
