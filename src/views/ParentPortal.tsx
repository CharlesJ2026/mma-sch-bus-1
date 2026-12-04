import React, { useState } from 'react';
import {
  MapPin,
  Users,
  Receipt,
  MessageCircle,
  ShieldCheck,
  Printer,
  Star,
  Bell,
  X,
} from 'lucide-react';
import { AppData, AuthSession, InvoiceItem } from '../types';
import { apiRequest, formatNaira } from '../api';
import { SmartOptionSelect } from '../components/SmartOptionSelect';
import { CorridorMap } from '../components/CorridorMap';

interface ParentPortalProps {
  session: AuthSession;
  data: AppData;
  onRefresh: (newData: AppData) => void;
  notify: (msg: string, type?: 'success' | 'error') => void;
}

export const ParentPortal: React.FC<ParentPortalProps> = ({ session, data, onRefresh, notify }) => {
  const [tab, setTab] = useState<'track' | 'children' | 'fees' | 'support'>('track');

  const [payingInvId, setPayingInvId] = useState<number | null>(null);
  const [payForm, setPayForm] = useState({
    pay_amount_ngn: '',
    payment_method: '',
    payment_ref: '',
  });
  const [viewingReceipt, setViewingReceipt] = useState<InvoiceItem | null>(null);

  const [ticketForm, setTicketForm] = useState({
    student_id: '',
    category: '',
    subject: '',
    message: '',
  });
  const [parentReplyMap, setParentReplyMap] = useState<Record<number, string>>({});

  const activeParent = data.parents.find((p) => p.id === session.id);
  const myChildren = data.students.filter((s) => s.parent_id === session.id);
  const myRouteIds = Array.from(
    new Set(myChildren.map((c) => c.route_id).filter((id): id is number => id !== null))
  );
  const myRoutes = data.routes.filter((r) => myRouteIds.includes(r.id));
  const myInvoices = data.invoices.filter((i) => i.parent_id === session.id);
  const myTickets = data.tickets.filter((t) => t.parent_id === session.id);
  const myBroadcasts = data.broadcasts.filter(
    (b) => b.route_id === null || myRouteIds.includes(b.route_id)
  );

  const totalDue = myInvoices.reduce((s, i) => s + Math.max(0, i.amount_ngn - i.paid_ngn), 0);

  return (
    <div className="pb-24 space-y-4">
      {/* Authenticated Family Header (Zero Administrative Add/Edit/Delete Buttons!) */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex items-center justify-between">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
            Authenticated Family Account
          </span>
          <h2 className="font-extrabold text-base text-slate-900">
            {activeParent?.name || session.name}
          </h2>
          <p className="text-xs text-slate-500">
            {activeParent?.phone || ''} • {myChildren.length}{' '}
            {myChildren.length === 1 ? 'Enrolled Child' : 'Enrolled Children'}
          </p>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center gap-1">
          <ShieldCheck className="w-3.5 h-3.5" /> Verified
        </span>
      </div>

      {/* TAB 1: LIVE BUS TRACKING & ALERTS */}
      {tab === 'track' && (
        <div className="space-y-4">
          {myBroadcasts.slice(0, 2).map((br) => (
            <div
              key={br.id}
              className={`rounded-2xl p-3.5 border flex items-start gap-2.5 ${
                br.urgency === 'Emergency'
                  ? 'bg-rose-50 border-rose-300 text-rose-900'
                  : br.urgency === 'Delay'
                  ? 'bg-amber-50 border-amber-300 text-amber-900'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-950'
              }`}
            >
              <Bell className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="text-xs">
                <div className="font-bold">
                  {br.sender} • <span className="font-normal opacity-80">{br.created_at}</span>
                </div>
                <p className="mt-0.5">{br.message}</p>
              </div>
            </div>
          ))}

          {myChildren.length === 0 && (
            <div className="bg-white rounded-2xl p-6 text-center text-sm text-slate-500 border border-slate-200">
              No enrolled child linked to your account yet. Contact MMA School Bus Admin.
            </div>
          )}

          {myChildren.map((child) => {
            const route = data.routes.find((r) => r.id === child.route_id);
            const childStop = route?.stops.find((st) => st.id === child.stop_id);
            const stopsAway =
              route && childStop && route.trip_status.includes('Active')
                ? Math.max(0, childStop.stop_order - route.current_stop_order)
                : null;

            return (
              <div key={child.id} className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-2.5">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-extrabold text-base text-slate-900">{child.name}</h3>
                    <p className="text-xs text-slate-500">
                      {child.class_grade} • {child.campus}
                    </p>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-extrabold ${
                      child.boarding_status === 'Boarded' || child.boarding_status === 'At School'
                        ? 'bg-emerald-100 text-emerald-800'
                        : child.boarding_status === 'Dropped Off'
                        ? 'bg-blue-100 text-blue-800'
                        : child.boarding_status === 'Absent Today'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {child.boarding_status}
                  </span>
                </div>

                <div className="bg-slate-50 rounded-xl p-3 text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Assigned Bus & Driver:</span>
                    <span className="font-bold text-slate-900">
                      {route?.bus_code || 'Unassigned'} ({route?.driver_name || 'TBA'})
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Bus Stop:</span>
                    <span className="font-semibold text-slate-800">{child.stop_name || 'N/A'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Last Check-in Update:</span>
                    <span className="font-bold text-emerald-700">{child.last_status_time}</span>
                  </div>
                  {stopsAway !== null && (
                    <div className="pt-1 text-emerald-800 font-extrabold">
                      🚌 Live ETA:{' '}
                      {stopsAway === 0
                        ? 'Bus at your stop / passed!'
                        : `${stopsAway} stop(s) away (~${stopsAway * 6 + (route?.active_delay_mins || 0)} mins)`}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {myRoutes.length > 0 && (
            <div className="bg-white rounded-2xl p-4 border border-slate-200 space-y-3">
              <h4 className="font-bold text-sm text-slate-900">Live Corridor Map & Stop Tracker</h4>
              <CorridorMap routes={myRoutes} heightClass="h-60" />

              {myRoutes.map((route) => (
                <div key={route.id} className="space-y-2 pt-2">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                    <span>{route.code}: {route.name}</span>
                    <span className="text-emerald-700">{route.trip_status}</span>
                  </div>
                  {route.stops.map((st) => {
                    const isCurrent =
                      route.trip_status.includes('Active') && st.stop_order === route.current_stop_order;
                    const isPassed =
                      route.trip_status.includes('Active') && st.stop_order < route.current_stop_order;
                    return (
                      <div key={st.id} className="flex items-center gap-2.5 text-xs">
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center font-bold text-[11px] ${
                            isCurrent
                              ? 'bg-amber-500 text-white'
                              : isPassed
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {st.stop_order}
                        </span>
                        <span className="flex-1 font-medium text-slate-800">{st.name}</span>
                        <span className="text-slate-400">{st.am_time}</span>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: MY CHILDREN & DAILY ATTENDANCE TOGGLE (Read-Only Profile — Admin Manages Edits) */}
      {tab === 'children' && (
        <div className="space-y-3">
          <h3 className="font-extrabold text-base text-slate-900">Child Safety Profiles & Daily Attendance</h3>
          {myChildren.map((child) => {
            const isAbsent = child.boarding_status === 'Absent Today';
            return (
              <div key={child.id} className="bg-white rounded-2xl p-4 border border-slate-200 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-extrabold text-base text-slate-900">{child.name}</h4>
                    <p className="text-xs text-slate-500">{child.class_grade} • {child.campus}</p>
                  </div>
                  <div className="bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl text-center">
                    <div className="text-[10px] font-bold text-emerald-700 uppercase">Pickup PIN</div>
                    <div className="font-mono font-extrabold text-sm text-emerald-950 tracking-widest">
                      {child.pickup_pin}
                    </div>
                  </div>
                </div>

                <div className="text-xs text-slate-600 space-y-1 bg-slate-50 p-3 rounded-xl">
                  <div><strong>Ride Plan:</strong> {child.ride_plan}</div>
                  <div><strong>First-Aid / Medical on File:</strong> {child.medical_notes || 'None'}</div>
                  <div><strong>Authorized Receiver:</strong> {child.authorized_guardian || activeParent?.name}</div>
                  <div className="text-[11px] text-slate-400 pt-1">
                    Need to update Pickup PIN, Stop, or Medical info? Request via Helpdesk tab for Admin verification.
                  </div>
                </div>

                <button
                  type="button"
                  onClick={async () => {
                    const nextStatus = isAbsent ? 'Waiting' : 'Absent Today';
                    const res = await apiRequest(`/api/students/${child.id}/status`, 'PATCH', {
                      boarding_status: nextStatus,
                    });
                    onRefresh(res.data);
                    notify(
                      isAbsent
                        ? `${child.name} re-added to today's pickup manifest!`
                        : `Driver notified: ${child.name} not riding today.`,
                      'success'
                    );
                  }}
                  className={`w-full py-2.5 px-3 rounded-xl font-bold text-xs ${
                    isAbsent
                      ? 'bg-emerald-600 text-white'
                      : 'bg-rose-50 text-rose-700 border border-rose-200'
                  }`}
                >
                  {isAbsent ? '✓ Riding Bus Today (Undo Absence)' : 'Notify Driver: Child Absent Today'}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 3: FEES & NAIRA DIGITAL RECEIPTS (Zero Add/Delete Buttons!) */}
      {tab === 'fees' && (
        <div className="space-y-4">
          <div className="bg-gradient-to-r from-emerald-900 to-teal-900 text-white rounded-2xl p-4 flex items-center justify-between">
            <div>
              <div className="text-xs text-emerald-200">Family Outstanding Balance</div>
              <div className="text-2xl font-extrabold mt-0.5">{formatNaira(totalDue)}</div>
            </div>
            <ShieldCheck className="w-8 h-8 text-emerald-300 opacity-80" />
          </div>

          {myInvoices.map((inv) => {
            const bal = Math.max(0, inv.amount_ngn - inv.paid_ngn);
            return (
              <div key={inv.id} className="bg-white rounded-2xl p-4 border border-slate-200 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[11px] font-mono font-bold text-slate-400">{inv.invoice_no}</span>
                    <h4 className="font-bold text-sm text-slate-900">{inv.student_name}</h4>
                    <p className="text-xs text-slate-500">
                      {inv.term_label} • {inv.ride_plan}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                      inv.status === 'Paid'
                        ? 'bg-emerald-100 text-emerald-800'
                        : inv.status === 'Part-Paid'
                        ? 'bg-blue-100 text-blue-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {inv.status}
                  </span>
                </div>

                <div className="bg-slate-50 rounded-xl p-3 text-xs flex justify-between">
                  <div>
                    Total Fee: <strong>{formatNaira(inv.amount_ngn)}</strong>
                    <br />
                    Paid: <strong className="text-emerald-700">{formatNaira(inv.paid_ngn)}</strong>
                  </div>
                  <div className="text-right">
                    Balance: <strong className="text-rose-700">{formatNaira(bal)}</strong>
                    <br />
                    Due: {inv.due_date}
                  </div>
                </div>

                <div className="flex gap-2">
                  {bal > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setPayingInvId(payingInvId === inv.id ? null : inv.id);
                        setPayForm({ pay_amount_ngn: String(bal), payment_method: '', payment_ref: '' });
                      }}
                      className="flex-1 py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-xs"
                    >
                      Pay / Submit Transfer
                    </button>
                  )}
                  {inv.paid_ngn > 0 && (
                    <button
                      type="button"
                      onClick={() => setViewingReceipt(inv)}
                      className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-800 font-bold text-xs flex items-center justify-center gap-1.5"
                    >
                      <Printer className="w-3.5 h-3.5" /> Official Receipt
                    </button>
                  )}
                </div>

                {payingInvId === inv.id && (
                  <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3 space-y-2.5">
                    <SmartOptionSelect
                      compact
                      required
                      label="Select Payment Option"
                      placeholder="-- Choose Approved Payment Method --"
                      value={payForm.payment_method}
                      onChange={(val) => setPayForm((p) => ({ ...p, payment_method: val }))}
                      options={(data.options.payment_method || []).map((pm) => ({ value: pm, label: pm }))}
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="number"
                        placeholder="Amount (₦)"
                        value={payForm.pay_amount_ngn}
                        onChange={(e) => setPayForm((p) => ({ ...p, pay_amount_ngn: e.target.value }))}
                        className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                      />
                      <input
                        type="text"
                        placeholder="Transfer Ref (optional)"
                        value={payForm.payment_ref}
                        onChange={(e) => setPayForm((p) => ({ ...p, payment_ref: e.target.value }))}
                        className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!payForm.payment_method || !payForm.pay_amount_ngn) {
                          notify('Please select a Payment Option and enter amount.', 'error');
                          return;
                        }
                        const res = await apiRequest(`/api/invoices/${inv.id}/pay`, 'POST', payForm);
                        onRefresh(res.data);
                        setPayingInvId(null);
                        notify('Payment submitted! Official Digital Receipt updated.', 'success');
                      }}
                      className="w-full py-2.5 rounded-lg bg-emerald-600 text-white font-bold text-xs"
                    >
                      Submit Payment ({formatNaira(Number(payForm.pay_amount_ngn))})
                    </button>
                  </div>
                )}
              </div>
            );
          })}

          {viewingReceipt && (
            <div
              className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
              onClick={() => setViewingReceipt(null)}
            >
              <div
                className="bg-white w-full max-w-sm rounded-2xl p-5 shadow-2xl space-y-4 border-t-8 border-emerald-600"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
                      Official Bus Service Receipt
                    </div>
                    <h4 className="font-extrabold text-base text-slate-900">
                      MMA Sch.Bus 1
                    </h4>
                    <p className="text-[11px] text-slate-500">Murtala Muhammed Airport Schools, Ikeja</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setViewingReceipt(null)}
                    className="p-1.5 rounded-full bg-slate-100"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="border-y border-dashed border-slate-200 py-3 space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Receipt / Invoice:</span>
                    <span className="font-mono font-bold">{viewingReceipt.invoice_no}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Student:</span>
                    <span className="font-bold">{viewingReceipt.student_name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Parent:</span>
                    <span>{activeParent?.name || session.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Term & Plan:</span>
                    <span>{viewingReceipt.term_label}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Channel & Ref:</span>
                    <span>{viewingReceipt.payment_method} ({viewingReceipt.payment_ref})</span>
                  </div>
                  <div className="flex justify-between pt-2 text-sm">
                    <span className="font-extrabold text-slate-900">Amount Paid:</span>
                    <span className="font-extrabold text-emerald-700">
                      {formatNaira(viewingReceipt.paid_ngn)}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="w-full py-2.5 rounded-xl bg-slate-900 text-white font-bold text-xs"
                >
                  Print / Save PDF Receipt
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: CUSTOMER CARE HELPDESK (Zero Add/Delete Buttons!) */}
      {tab === 'support' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl p-4 border border-slate-200 space-y-3">
            <h3 className="font-extrabold text-sm text-slate-900">Message MMA Bus Customer Care</h3>
            <SmartOptionSelect
              compact
              label="Related Child (Optional)"
              placeholder="-- Choose Child --"
              value={ticketForm.student_id}
              onChange={(val) => setTicketForm((p) => ({ ...p, student_id: val }))}
              options={myChildren.map((c) => ({
                value: String(c.id),
                label: c.name,
                sublabel: c.class_grade,
              }))}
            />
            <SmartOptionSelect
              compact
              required
              label="Inquiry Category"
              placeholder="-- Choose Support Category --"
              value={ticketForm.category}
              onChange={(val) => setTicketForm((p) => ({ ...p, category: val }))}
              options={(data.options.support_category || []).map((c) => ({ value: c, label: c }))}
            />
            <input
              type="text"
              placeholder="Short Subject e.g. Stop or PIN update request"
              value={ticketForm.subject}
              onChange={(e) => setTicketForm((p) => ({ ...p, subject: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <textarea
              rows={2}
              placeholder="Write your message to Dispatch / Customer Care..."
              value={ticketForm.message}
              onChange={(e) => setTicketForm((p) => ({ ...p, message: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <button
              type="button"
              onClick={async () => {
                if (!ticketForm.category || !ticketForm.subject || !ticketForm.message) {
                  notify('Please choose Inquiry Category, Subject, and Message.', 'error');
                  return;
                }
                const res = await apiRequest('/api/tickets', 'POST', {
                  parent_id: session.id,
                  ...ticketForm,
                });
                onRefresh(res.data);
                setTicketForm({ student_id: '', category: '', subject: '', message: '' });
                notify('Ticket sent to MMA Customer Service!', 'success');
              }}
              className="w-full py-3 rounded-xl bg-emerald-600 text-white font-bold text-sm"
            >
              Send Support Request
            </button>
          </div>

          {myTickets.map((tk) => (
            <div key={tk.id} className="bg-white rounded-2xl p-4 border border-slate-200 space-y-2.5">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-[11px] font-bold text-emerald-700">{tk.category}</span>
                  <h4 className="font-bold text-sm text-slate-900">{tk.subject}</h4>
                </div>
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                  {tk.status}
                </span>
              </div>

              <div className="space-y-2 bg-slate-50 p-3 rounded-xl">
                {tk.replies.map((rep) => (
                  <div
                    key={rep.id}
                    className={`text-xs p-2.5 rounded-xl ${
                      rep.sender_role === 'Parent'
                        ? 'bg-emerald-600 text-white ml-4'
                        : 'bg-white text-slate-800 mr-4 border border-slate-200'
                    }`}
                  >
                    <div className="font-bold text-[10px] opacity-80 mb-0.5">
                      {rep.sender_name} • {rep.created_at}
                    </div>
                    <div>{rep.message}</div>
                  </div>
                ))}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Write follow-up..."
                  value={parentReplyMap[tk.id] || ''}
                  onChange={(e) => setParentReplyMap((p) => ({ ...p, [tk.id]: e.target.value }))}
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
                <button
                  type="button"
                  onClick={async () => {
                    const msg = parentReplyMap[tk.id];
                    if (!msg?.trim()) return;
                    const res = await apiRequest(`/api/tickets/${tk.id}/reply`, 'POST', {
                      sender_role: 'Parent',
                      sender_name: activeParent?.name || session.name,
                      message: msg,
                    });
                    onRefresh(res.data);
                    setParentReplyMap((p) => ({ ...p, [tk.id]: '' }));
                    notify('Follow-up sent!', 'success');
                  }}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white font-bold text-xs"
                >
                  Send
                </button>
              </div>

              <div className="flex items-center justify-between pt-1 text-xs text-slate-500">
                <span>Rate service response:</span>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={async () => {
                        const res = await apiRequest(`/api/tickets/${tk.id}/reply`, 'POST', { rating: star });
                        onRefresh(res.data);
                        notify(`Thank you for your ${star}-star feedback!`, 'success');
                      }}
                      className={tk.rating >= star ? 'text-amber-400' : 'text-slate-300'}
                    >
                      <Star className="w-4 h-4 fill-current" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Parent Mobile 4-Tab Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-2 py-1.5">
        <div className="max-w-xl mx-auto grid grid-cols-4 gap-1">
          {[
            { id: 'track', label: 'Track Bus', icon: MapPin },
            { id: 'children', label: 'My Children', icon: Users },
            { id: 'fees', label: 'Fees (₦)', icon: Receipt },
            { id: 'support', label: 'Helpdesk', icon: MessageCircle },
          ].map((nav) => {
            const Icon = nav.icon;
            const active = tab === nav.id;
            return (
              <button
                key={nav.id}
                type="button"
                onClick={() => setTab(nav.id as typeof tab)}
                className={`flex flex-col items-center justify-center py-1.5 rounded-xl ${
                  active ? 'bg-emerald-50 text-emerald-700 font-bold' : 'text-slate-500 font-medium'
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
