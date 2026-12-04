import React, { useState } from 'react';
import {
  Navigation,
  Users,
  ClipboardCheck,
  Fuel,
  AlertOctagon,
  Lock,
  LocateFixed,
  ShieldCheck,
} from 'lucide-react';
import { AppData, AuthSession } from '../types';
import { apiRequest } from '../api';
import { SmartOptionSelect } from '../components/SmartOptionSelect';

interface DriverPortalProps {
  session: AuthSession;
  data: AppData;
  onRefresh: (newData: AppData) => void;
  notify: (msg: string, type?: 'success' | 'error') => void;
}

export const DriverPortal: React.FC<DriverPortalProps> = ({ session, data, onRefresh, notify }) => {
  // Option Method: Corridor starts unselected ('') so logged-in Driver explicitly picks assigned corridor
  const [selectedRouteId, setSelectedRouteId] = useState<string>('');
  const [tab, setTab] = useState<'trip' | 'manifest' | 'inspect' | 'log' | 'sos'>('trip');

  const [pinEntryMap, setPinEntryMap] = useState<Record<number, string>>({});
  const [showPinPadFor, setShowPinPadFor] = useState<number | null>(null);

  const [sessionPick, setSessionPick] = useState<string>('');
  const [failedItemIds, setFailedItemIds] = useState<Record<number, boolean>>({});
  const [defectNotes, setDefectNotes] = useState('');

  const [fuelForm, setFuelForm] = useState({
    energy_type: '',
    station: '',
    quantity: '',
    cost_ngn: '',
    km_covered: '',
  });

  const [sosForm, setSosForm] = useState({
    incident_type: '',
    severity: '',
    description: '',
  });

  const activeDriver = data.staff.find((s) => s.id === session.id);
  const activeRoute = data.routes.find((r) => String(r.id) === selectedRouteId);

  const routeStudents = activeRoute
    ? data.students.filter((s) => s.route_id === activeRoute.id)
    : [];

  const currentStop = activeRoute
    ? activeRoute.stops.find((st) => st.stop_order === Math.max(1, activeRoute.current_stop_order)) ||
      activeRoute.stops[0]
    : undefined;

  const hasTodayInspection = activeRoute?.bus_id
    ? data.inspections.some((ins) => ins.bus_id === activeRoute.bus_id && ins.overall_passed === 1)
    : false;

  return (
    <div className="pb-24 space-y-4">
      {/* Authenticated Driver Badge + Corridor Selector (Zero Add/Edit/Delete Buttons!) */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
              Authenticated Driver / Crew Session
            </span>
            <h2 className="font-extrabold text-base text-slate-900">
              {activeDriver?.name || session.name}
            </h2>
            <p className="text-xs text-slate-500">
              {activeDriver?.role || 'Driver'} • {activeDriver?.lasdri_status || 'Verified'} • Safety Score:{' '}
              <strong>{activeDriver?.safety_score ?? 95}%</strong>
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-blue-100 text-blue-800 text-xs font-bold flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5" /> Signed In
          </span>
        </div>

        <SmartOptionSelect
          required
          compact
          label="Select Assigned Corridor & Vehicle"
          placeholder="-- Choose Corridor / Bus --"
          value={selectedRouteId}
          onChange={setSelectedRouteId}
          options={data.routes.map((r) => ({
            value: String(r.id),
            label: `${r.code} (${r.bus_code || 'No Vehicle'})`,
            sublabel: `${r.name} • ${r.student_count} Pupils`,
          }))}
        />
      </div>

      {!activeRoute ? (
        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-6 text-center space-y-2">
          <div className="text-3xl">🚌</div>
          <h3 className="font-extrabold text-slate-900 text-base">
            Select Your Assigned Corridor Above to Begin
          </h3>
          <p className="text-xs text-slate-600 max-w-sm mx-auto">
            Welcome, <strong>{activeDriver?.name || session.name}</strong>. Choose your MMA bus corridor above to open your trip sheet, student manifest, and First-Aid pre-trip checklist.
          </p>
        </div>
      ) : (
        <>
          {tab !== 'sos' && (
            <button
              type="button"
              onClick={() => setTab('sos')}
              className="w-full py-2.5 px-4 rounded-xl bg-rose-600 text-white font-extrabold text-xs flex items-center justify-between shadow-sm active:scale-[0.99]"
            >
              <span className="flex items-center gap-2">
                <AlertOctagon className="w-4 h-4" />
                EMERGENCY / BREAKDOWN SOS BUTTON
              </span>
              <span className="bg-white/20 px-2 py-0.5 rounded text-[11px]">Tap to Report →</span>
            </button>
          )}

          {/* TAB 1: ACTIVE TRIP */}
          {tab === 'trip' && (
            <div className="space-y-4">
              <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white rounded-2xl p-4 space-y-3 shadow-md">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-xs text-emerald-400 font-bold">
                      {activeRoute.bus_code || 'No Vehicle'} • {activeRoute.bus_energy || ''}
                    </span>
                    <h3 className="font-extrabold text-lg">{activeRoute.name}</h3>
                    <p className="text-xs text-slate-300">
                      Driver: {activeDriver?.name || session.name} • Matron: {activeRoute.matron_name || 'N/A'}
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-extrabold">
                    {activeRoute.trip_status}
                  </span>
                </div>

                {!hasTodayInspection && !activeRoute.trip_status.includes('Active') && (
                  <div className="bg-amber-500/20 border border-amber-400/40 rounded-xl p-3 text-xs text-amber-200 flex items-center justify-between">
                    <span>⚠️ Complete Pre-Trip & First-Aid Check before starting!</span>
                    <button
                      type="button"
                      onClick={() => setTab('inspect')}
                      className="px-2.5 py-1.5 rounded-lg bg-amber-400 text-slate-950 font-extrabold shrink-0 ml-2"
                    >
                      Inspect Now
                    </button>
                  </div>
                )}

                {!activeRoute.trip_status.includes('Active') ? (
                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={async () => {
                        if (!hasTodayInspection && data.safetyItems.length > 0) {
                          notify('Please complete your Pre-Trip & First-Aid Safety Check first!', 'error');
                          setTab('inspect');
                          return;
                        }
                        const res = await apiRequest(`/api/routes/${activeRoute.id}/trip-action`, 'POST', {
                          action: 'start_am',
                        });
                        onRefresh(res.data);
                        notify('Morning Pickup Run Started!', 'success');
                      }}
                      className="py-4 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-extrabold text-sm shadow-md"
                    >
                      ▶ Start AM Pickup
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!hasTodayInspection && data.safetyItems.length > 0) {
                          notify('Please complete your Pre-Trip & First-Aid Safety Check first!', 'error');
                          setTab('inspect');
                          return;
                        }
                        const res = await apiRequest(`/api/routes/${activeRoute.id}/trip-action`, 'POST', {
                          action: 'start_pm',
                        });
                        onRefresh(res.data);
                        notify('Afternoon Drop-off Run Started!', 'success');
                      }}
                      className="py-4 rounded-xl bg-blue-500 hover:bg-blue-600 text-white font-extrabold text-sm shadow-md"
                    >
                      ▶ Start PM Drop-off
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3 pt-1">
                    {currentStop && (
                      <div className="bg-white/10 rounded-xl p-3.5 border border-white/15">
                        <div className="text-[11px] uppercase tracking-wider text-emerald-300 font-bold">
                          Current / Next Stop ({currentStop.stop_order} of {activeRoute.stops.length})
                        </div>
                        <div className="font-extrabold text-base mt-0.5">{currentStop.name}</div>
                        <div className="text-xs text-slate-300">{currentStop.landmark}</div>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await apiRequest(`/api/routes/${activeRoute.id}/trip-action`, 'POST', {
                            action: 'next_stop',
                          });
                          onRefresh(res.data);
                          notify('Arrived at next stop!', 'success');
                        }}
                        className="py-4 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-sm"
                      >
                        Arrived Next Stop →
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await apiRequest(`/api/routes/${activeRoute.id}/trip-action`, 'POST', {
                            action: 'complete_trip',
                          });
                          onRefresh(res.data);
                          notify('Trip completed safely!', 'success');
                        }}
                        className="py-4 rounded-xl bg-white/15 text-white font-extrabold text-sm border border-white/20"
                      >
                        ✓ Complete Run
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (!navigator.geolocation) {
                            notify('Browser GPS unavailable; using corridor stop telemetry.', 'error');
                            return;
                          }
                          navigator.geolocation.getCurrentPosition(
                            async (pos) => {
                              const res = await apiRequest(`/api/routes/${activeRoute.id}/trip-action`, 'POST', {
                                action: 'update_gps',
                                lat: pos.coords.latitude,
                                lng: pos.coords.longitude,
                              });
                              onRefresh(res.data);
                              notify('Live smartphone GPS ping broadcast!', 'success');
                            },
                            () => notify('GPS permission denied — use Next Stop button.', 'error')
                          );
                        }}
                        className="py-2.5 px-3 rounded-xl bg-slate-700 text-xs font-bold flex items-center justify-center gap-1.5"
                      >
                        <LocateFixed className="w-3.5 h-3.5" /> Broadcast Phone GPS
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await apiRequest(`/api/routes/${activeRoute.id}/trip-action`, 'POST', {
                            action: 'add_delay',
                            delay_mins: activeRoute.active_delay_mins + 10,
                          });
                          onRefresh(res.data);
                          notify('Reported +10m Airport Rd traffic delay.', 'success');
                        }}
                        className="py-2.5 px-3 rounded-xl bg-amber-500/25 text-amber-200 text-xs font-bold"
                      >
                        +10m Traffic Delay
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Stop Sheet (Read-Only in Driver View) */}
              <div className="bg-white rounded-2xl p-4 border border-slate-200 space-y-2.5">
                <h4 className="font-bold text-sm text-slate-900">Corridor Stop Sheet</h4>
                {activeRoute.stops.map((st) => {
                  const pupilsHere = routeStudents.filter((p) => p.stop_id === st.id);
                  const isCurrent =
                    activeRoute.trip_status.includes('Active') &&
                    st.stop_order === activeRoute.current_stop_order;
                  return (
                    <div
                      key={st.id}
                      className={`p-3 rounded-xl border ${
                        isCurrent ? 'border-emerald-500 bg-emerald-50/50' : 'border-slate-200'
                      }`}
                    >
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-sm text-slate-900">
                          {st.stop_order}. {st.name}
                        </span>
                        <span className="text-xs font-semibold text-slate-500">{st.am_time}</span>
                      </div>
                      <div className="text-xs text-slate-500">{st.landmark}</div>
                      <div className="text-xs font-bold text-emerald-700 mt-1">
                        {pupilsHere.length} {pupilsHere.length === 1 ? 'Student' : 'Students'} assigned
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: STUDENT MANIFEST (Check-in & PIN Verification ONLY) */}
          {tab === 'manifest' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-base text-slate-900">
                  Student Boarding Manifest ({routeStudents.length})
                </h3>
                <span className="text-xs font-bold text-emerald-700">{activeRoute.code}</span>
              </div>

              {routeStudents.map((st) => (
                <div key={st.id} className="bg-white rounded-2xl p-4 border border-slate-200 space-y-3 shadow-xs">
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-extrabold text-base text-slate-900">{st.name}</h4>
                      <p className="text-xs text-slate-500">
                        {st.class_grade} • Stop: <strong>{st.stop_name || 'Main Corridor'}</strong>
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800">
                      {st.boarding_status}
                    </span>
                  </div>

                  {st.medical_notes && st.medical_notes !== 'None' && (
                    <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-3 py-2 text-xs font-bold">
                      ⚕️ FIRST-AID / MEDICAL: {st.medical_notes}
                    </div>
                  )}

                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await apiRequest(`/api/students/${st.id}/status`, 'PATCH', {
                          boarding_status: 'Boarded',
                        });
                        onRefresh(res.data);
                        notify(`${st.name} marked Boarded!`, 'success');
                      }}
                      className="py-3 rounded-xl bg-emerald-600 text-white font-bold text-xs"
                    >
                      ✓ Boarded
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowPinPadFor(showPinPadFor === st.id ? null : st.id)}
                      className="py-3 rounded-xl bg-blue-600 text-white font-bold text-xs flex items-center justify-center gap-1"
                    >
                      <Lock className="w-3.5 h-3.5" /> Drop Home
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await apiRequest(`/api/students/${st.id}/status`, 'PATCH', {
                          boarding_status: 'Absent Today',
                        });
                        onRefresh(res.data);
                        notify(`${st.name} marked Absent.`, 'success');
                      }}
                      className="py-3 rounded-xl bg-slate-200 text-slate-700 font-bold text-xs"
                    >
                      Absent
                    </button>
                  </div>

                  {showPinPadFor === st.id && (
                    <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 space-y-2">
                      <div className="text-xs font-bold text-blue-900">
                        Ask Guardian for 4-Digit Pickup PIN for {st.name}
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          maxLength={4}
                          placeholder="Enter 4-digit PIN"
                          value={pinEntryMap[st.id] || ''}
                          onChange={(e) => setPinEntryMap((p) => ({ ...p, [st.id]: e.target.value }))}
                          className="flex-1 px-3 py-2.5 rounded-xl border border-blue-300 bg-white font-mono text-center text-base font-extrabold tracking-widest"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              const res = await apiRequest(`/api/students/${st.id}/status`, 'PATCH', {
                                boarding_status: 'Dropped Off',
                                entered_pin: pinEntryMap[st.id] || '',
                              });
                              onRefresh(res.data);
                              setShowPinPadFor(null);
                              setPinEntryMap((p) => ({ ...p, [st.id]: '' }));
                              notify(`PIN Verified! ${st.name} dropped off.`, 'success');
                            } catch (err: unknown) {
                              notify(err instanceof Error ? err.message : 'Wrong PIN', 'error');
                            }
                          }}
                          className="px-4 py-2.5 rounded-xl bg-blue-600 text-white font-bold text-xs"
                        >
                          Verify
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* TAB 3: FIRST-AID & PRE-TRIP SAFETY CHECKLIST (No Add/Delete here!) */}
          {tab === 'inspect' && (
            <div className="bg-white rounded-2xl p-4 border border-slate-200 space-y-4">
              <div>
                <h3 className="font-extrabold text-base text-slate-900">
                  First-Aid, CCTV & Mechanical Walkaround ({data.safetyItems.length} Items)
                </h3>
                <p className="text-xs text-slate-500">
                  Tap any item to toggle PASS / DEFECT before starting your run.
                </p>
              </div>

              <SmartOptionSelect
                required
                label="Trip Session"
                placeholder="-- Choose AM or PM Session --"
                value={sessionPick}
                onChange={setSessionPick}
                options={[
                  { value: 'AM Pickup', label: 'Morning Pickup Run (AM)' },
                  { value: 'PM Drop-off', label: 'Afternoon Drop-off Run (PM)' },
                ]}
              />

              <div className="space-y-2">
                {data.safetyItems.map((item) => {
                  const isFailed = Boolean(failedItemIds[item.id]);
                  const isOk = !isFailed;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        setFailedItemIds((p) => ({ ...p, [item.id]: !p[item.id] }))
                      }
                      className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl border text-left transition-all ${
                        isOk
                          ? 'bg-emerald-50/70 border-emerald-400 text-emerald-950'
                          : 'bg-rose-50 border-rose-400 text-rose-950'
                      }`}
                    >
                      <div className="pr-2">
                        <span className="block text-[10px] font-bold uppercase opacity-70">
                          {item.category}
                        </span>
                        <span className="text-xs font-bold">{item.label}</span>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold shrink-0 ${
                          isOk ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
                        }`}
                      >
                        {isOk ? 'PASS ✓' : 'DEFECT ✕'}
                      </span>
                    </button>
                  );
                })}
              </div>

              <input
                type="text"
                placeholder="Notes or defect details (if any)..."
                value={defectNotes}
                onChange={(e) => setDefectNotes(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />

              <button
                type="button"
                onClick={async () => {
                  if (!sessionPick) {
                    notify('Please choose Trip Session (AM or PM) first.', 'error');
                    return;
                  }
                  if (!activeRoute.bus_id) {
                    notify('No vehicle assigned to this route yet.', 'error');
                    return;
                  }
                  const failedLabels = data.safetyItems
                    .filter((si) => failedItemIds[si.id])
                    .map((si) => si.label);
                  const cctvOk = !data.safetyItems.some(
                    (si) => si.category.toLowerCase().includes('cctv') && failedItemIds[si.id]
                  );
                  const firstAidOk = !data.safetyItems.some(
                    (si) => si.category.toLowerCase().includes('first-aid') && failedItemIds[si.id]
                  );
                  const res = await apiRequest('/api/inspections', 'POST', {
                    bus_id: activeRoute.bus_id,
                    driver_id: session.id,
                    session: sessionPick,
                    overall_passed: failedLabels.length === 0,
                    cctv_ok: cctvOk,
                    first_aid_ok: firstAidOk,
                    failed_labels: failedLabels,
                    defect_notes: defectNotes,
                  });
                  onRefresh(res.data);
                  notify(
                    res.passed
                      ? 'All First-Aid & Safety Checks Passed! Ready to start trip.'
                      : 'Defect logged & sent to Workshop HQ!',
                    res.passed ? 'success' : 'error'
                  );
                  if (res.passed) setTab('trip');
                }}
                className="w-full py-3.5 rounded-xl bg-emerald-600 text-white font-extrabold text-sm"
              >
                Submit Pre-Trip & First-Aid Check
              </button>
            </div>
          )}

          {/* TAB 4: LOG CNG / EV / FUEL REFILL (Strict Selection Only — No Add/Delete Options!) */}
          {tab === 'log' && (
            <div className="bg-white rounded-2xl p-4 border border-slate-200 space-y-3">
              <h3 className="font-extrabold text-base text-slate-900">
                Log CNG / EV / Fuel Refill ({activeRoute.bus_code})
              </h3>
              <SmartOptionSelect
                required
                label="Energy Type"
                placeholder="-- Choose Energy Type --"
                value={fuelForm.energy_type}
                onChange={(val) => setFuelForm((p) => ({ ...p, energy_type: val }))}
                options={(data.options.energy_type || []).map((e) => ({ value: e, label: e }))}
              />
              <SmartOptionSelect
                required
                label="Approved Station / Depot"
                placeholder="-- Choose Station / Depot --"
                value={fuelForm.station}
                onChange={(val) => setFuelForm((p) => ({ ...p, station: val }))}
                options={(data.options.station || []).map((s) => ({ value: s, label: s }))}
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  placeholder="Qty"
                  value={fuelForm.quantity}
                  onChange={(e) => setFuelForm((p) => ({ ...p, quantity: e.target.value }))}
                  className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  type="number"
                  placeholder="Cost (₦)"
                  value={fuelForm.cost_ngn}
                  onChange={(e) => setFuelForm((p) => ({ ...p, cost_ngn: e.target.value }))}
                  className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  type="number"
                  placeholder="Km"
                  value={fuelForm.km_covered}
                  onChange={(e) => setFuelForm((p) => ({ ...p, km_covered: e.target.value }))}
                  className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <button
                type="button"
                onClick={async () => {
                  if (!activeRoute.bus_id || !fuelForm.energy_type || !fuelForm.station || !fuelForm.quantity || !fuelForm.cost_ngn) {
                    notify('Please choose Energy Type, Station, Quantity, and Cost.', 'error');
                    return;
                  }
                  const res = await apiRequest('/api/energy-logs', 'POST', {
                    bus_id: activeRoute.bus_id,
                    ...fuelForm,
                  });
                  onRefresh(res.data);
                  setFuelForm({ energy_type: '', station: '', quantity: '', cost_ngn: '', km_covered: '' });
                  notify('Energy refill receipt submitted!', 'success');
                }}
                className="w-full py-3.5 rounded-xl bg-emerald-600 text-white font-extrabold text-sm"
              >
                Submit Refill Receipt
              </button>
            </div>
          )}

          {/* TAB 5: SOS EMERGENCY (No Add/Delete Options!) */}
          {tab === 'sos' && (
            <div className="bg-rose-50 border-2 border-rose-500 rounded-2xl p-4 space-y-3">
              <div className="flex items-center gap-2 text-rose-800">
                <AlertOctagon className="w-6 h-6" />
                <div>
                  <h3 className="font-extrabold text-base">Trigger Dispatch Emergency SOS</h3>
                  <p className="text-xs text-rose-700">
                    Alerts Operations Admin immediately & requests Standby Rescue Vehicle.
                  </p>
                </div>
              </div>

              <SmartOptionSelect
                required
                label="Emergency / Incident Type"
                placeholder="-- Choose Incident Type --"
                value={sosForm.incident_type}
                onChange={(val) => setSosForm((p) => ({ ...p, incident_type: val }))}
                options={(data.options.incident_type || []).map((i) => ({ value: i, label: i }))}
              />

              <SmartOptionSelect
                required
                label="Urgency / Severity"
                placeholder="-- Choose Severity Level --"
                value={sosForm.severity}
                onChange={(val) => setSosForm((p) => ({ ...p, severity: val }))}
                options={[
                  { value: 'Critical SOS', label: 'Critical SOS — Need Standby Rescue Immediately' },
                  { value: 'Moderate', label: 'Moderate — Mechanical / Gridlock Assistance' },
                  { value: 'Minor', label: 'Minor — Advisory Log Only' },
                ]}
              />

              <textarea
                rows={2}
                placeholder="Landmark / details..."
                value={sosForm.description}
                onChange={(e) => setSosForm((p) => ({ ...p, description: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-rose-300 bg-white text-sm"
              />

              <button
                type="button"
                onClick={async () => {
                  if (!sosForm.incident_type || !sosForm.severity) {
                    notify('Please choose Incident Type and Severity Level.', 'error');
                    return;
                  }
                  const res = await apiRequest('/api/incidents', 'POST', {
                    bus_id: activeRoute.bus_id,
                    route_id: activeRoute.id,
                    driver_id: session.id,
                    ...sosForm,
                    lat: activeRoute.live_lat,
                    lng: activeRoute.live_lng,
                  });
                  onRefresh(res.data);
                  setSosForm({ incident_type: '', severity: '', description: '' });
                  notify('SOS SENT! Operations Command alerted.', 'success');
                }}
                className="w-full py-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-sm shadow-lg"
              >
                🚨 TRANSMIT EMERGENCY SOS NOW
              </button>
            </div>
          )}
        </>
      )}

      {/* Driver Mobile Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-2 py-1.5">
        <div className="max-w-xl mx-auto grid grid-cols-5 gap-1">
          {[
            { id: 'trip', label: 'My Trip', icon: Navigation },
            { id: 'manifest', label: 'Manifest', icon: Users },
            { id: 'inspect', label: 'First-Aid', icon: ClipboardCheck },
            { id: 'log', label: 'Fuel/EV', icon: Fuel },
            { id: 'sos', label: 'SOS', icon: AlertOctagon },
          ].map((nav) => {
            const Icon = nav.icon;
            const active = tab === nav.id;
            const isSos = nav.id === 'sos';
            return (
              <button
                key={nav.id}
                type="button"
                onClick={() => setTab(nav.id as typeof tab)}
                className={`flex flex-col items-center justify-center py-1.5 rounded-xl ${
                  isSos && active
                    ? 'bg-rose-600 text-white font-extrabold'
                    : isSos
                    ? 'text-rose-600 font-bold'
                    : active
                    ? 'bg-blue-50 text-blue-700 font-bold'
                    : 'text-slate-500 font-medium'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] mt-0.5">{nav.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
