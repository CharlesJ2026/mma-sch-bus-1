import React, { useState } from 'react';
import {
  LayoutDashboard,
  MapPin,
  Bus as BusIcon,
  Users,
  Wallet,
  AlertTriangle,
  Plus,
  Radio,
  Calculator,
  Navigation,
  Send,
  SlidersHorizontal,
  HeartPulse,
  Wrench,
} from 'lucide-react';
import { AppData } from '../types';
import { apiRequest, formatNaira } from '../api';
import { SmartOptionSelect } from '../components/SmartOptionSelect';
import { ConfirmDeleteButton } from '../components/ConfirmDeleteButton';
import { CorridorMap } from '../components/CorridorMap';

interface AdminPortalProps {
  data: AppData;
  onRefresh: (newData: AppData) => void;
  notify: (msg: string, type?: 'success' | 'error') => void;
}

export const AdminPortal: React.FC<AdminPortalProps> = ({ data, onRefresh, notify }) => {
  const [mainTab, setMainTab] = useState<'overview' | 'manage' | 'map' | 'fleet' | 'people' | 'finance'>('overview');
  const [manageSection, setManageSection] = useState<
    'vehicles' | 'workshops' | 'drivers' | 'firstaid' | 'students' | 'options'
  >('vehicles');
  const [fleetSub, setFleetSub] = useState<'buses' | 'energy' | 'maintenance' | 'safety'>('buses');
  const [peopleSub, setPeopleSub] = useState<'routes' | 'drivers' | 'students' | 'parents'>('routes');
  const [finSub, setFinSub] = useState<'billing' | 'pnl' | 'support'>('billing');

  // Option Method: All forms start UNSELECTED ('')
  const [showAddBus, setShowAddBus] = useState(false);
  const [busForm, setBusForm] = useState({
    code: '',
    plate_number: '',
    model: '',
    capacity: '',
    energy_type: '',
    status: '',
    odometer_km: '',
  });

  const [showAddEnergy, setShowAddEnergy] = useState(false);
  const [energyForm, setEnergyForm] = useState({
    bus_id: '',
    energy_type: '',
    station: '',
    quantity: '',
    cost_ngn: '',
    km_covered: '',
    odometer_km: '',
  });

  const [calcDailyKm, setCalcDailyKm] = useState(65);
  const [calcBusesCount, setCalcBusesCount] = useState(3);

  const [showAddWorkshop, setShowAddWorkshop] = useState(false);
  const [workshopForm, setWorkshopForm] = useState({
    name: '',
    specialty: '',
    contact_person: '',
    phone: '',
    location: '',
    sla_hours: '24',
  });

  const [showAddWorkOrder, setShowAddWorkOrder] = useState(false);
  const [woForm, setWoForm] = useState({
    bus_id: '',
    workshop_id: '',
    category: '',
    issue_title: '',
    parts_cost_ngn: '',
    labor_cost_ngn: '',
  });

  const [showAddSafetyItem, setShowAddSafetyItem] = useState(false);
  const [safetyItemForm, setSafetyItemForm] = useState({
    label: '',
    category: '',
  });

  const [showAddRoute, setShowAddRoute] = useState(false);
  const [routeForm, setRouteForm] = useState({
    code: '',
    name: '',
    campus: '',
    bus_id: '',
    driver_id: '',
    matron_id: '',
    am_start: '06:30 AM',
    pm_start: '02:45 PM',
    traffic_buffer_mins: '15',
    distance_km: '12',
    first_stop_name: '',
    first_stop_landmark: '',
  });

  const [addingStopRouteId, setAddingStopRouteId] = useState<number | null>(null);
  const [stopForm, setStopForm] = useState({
    name: '',
    landmark: '',
    am_time: '06:50 AM',
    pm_time: '03:10 PM',
  });

  const [showAddStaff, setShowAddStaff] = useState(false);
  const [staffForm, setStaffForm] = useState({
    name: '',
    role: '',
    phone: '',
    recruiting_agency: '',
    license_no: '',
    license_expiry: '2028-06-30',
    vetting_status: '',
    base_salary_ngn: '',
  });

  const [showAddParent, setShowAddParent] = useState(false);
  const [parentForm, setParentForm] = useState({
    name: '',
    phone: '',
    email: '',
    address: '',
  });

  const [showAddStudent, setShowAddStudent] = useState(false);
  const [editingStudentId, setEditingStudentId] = useState<number | null>(null);
  const [adminStudentEdit, setAdminStudentEdit] = useState({
    pickup_pin: '',
    medical_notes: '',
    authorized_guardian: '',
  });
  const [editingDriverPinId, setEditingDriverPinId] = useState<number | null>(null);
  const [driverPinVal, setDriverPinVal] = useState('');
  const [editingParentPinId, setEditingParentPinId] = useState<number | null>(null);
  const [parentPinVal, setParentPinVal] = useState('');
  const [studentForm, setStudentForm] = useState({
    name: '',
    campus: '',
    class_grade: '',
    parent_id: '',
    route_id: '',
    stop_id: '',
    ride_plan: '',
    medical_notes: '',
    pickup_pin: '',
    authorized_guardian: '',
  });

  const [showAddInvoice, setShowAddInvoice] = useState(false);
  const [invForm, setInvForm] = useState({
    student_id: '',
    term_label: '',
    fee_zone: '',
    ride_plan: '',
    amount_ngn: '',
    due_date: '2026-12-20',
  });

  const [payingInvoiceId, setPayingInvoiceId] = useState<number | null>(null);
  const [payForm, setPayForm] = useState({
    pay_amount_ngn: '',
    payment_method: '',
    payment_ref: '',
  });

  const [showAddExpense, setShowAddExpense] = useState(false);
  const [expForm, setExpForm] = useState({
    category: '',
    description: '',
    amount_ngn: '',
    route_id: '',
    bus_id: '',
  });

  const [broadcastForm, setBroadcastForm] = useState({
    route_id: '',
    urgency: '',
    message: '',
  });

  // Master Option List Editor state (for adding/subtracting Car Models, Energy Types, etc.)
  const [optionCatPick, setOptionCatPick] = useState<string>('');
  const [newOptionValue, setNewOptionValue] = useState<string>('');

  const [replyTextMap, setReplyTextMap] = useState<Record<number, string>>({});
  const [selectedMapRouteId, setSelectedMapRouteId] = useState<string>('');
  const [standbyPickMap, setStandbyPickMap] = useState<Record<number, string>>({});

  // =========================================================================
  // REUSABLE ADD & DELETE HELPERS
  // =========================================================================
  const createCustomOption = (category: string) => async (val: string) => {
    const res = await apiRequest('/api/options', 'POST', { category, value: val });
    onRefresh(res.data);
    notify(`Added "${val}"`, 'success');
    return val;
  };

  const deleteCustomOption = (category: string) => async (val: string) => {
    const res = await apiRequest('/api/options', 'DELETE', { category, value: val });
    onRefresh(res.data);
    notify(`Removed option "${val}"`, 'success');
  };

  const quickCreateStaff = (defaultRole: string) => async (staffName: string) => {
    const res = await apiRequest('/api/staff', 'POST', {
      name: staffName,
      role: defaultRole,
      recruiting_agency: 'Direct Vetted Referral',
      vetting_status: 'Verified',
    });
    onRefresh(res.data);
    notify(`Added ${defaultRole}: ${staffName}`, 'success');
    return String(res.id);
  };

  const deleteStaffById = async (id: number | string, label?: string) => {
    const res = await apiRequest(`/api/staff/${id}`, 'DELETE');
    onRefresh(res.data);
    notify(`Removed ${label || 'staff member'}`, 'success');
  };

  const quickCreateParent = async (parentName: string) => {
    const res = await apiRequest('/api/parents', 'POST', { name: parentName });
    onRefresh(res.data);
    notify(`Added Parent: ${parentName}`, 'success');
    return String(res.id);
  };

  const deleteParentById = async (id: number | string, label?: string) => {
    const res = await apiRequest(`/api/parents/${id}`, 'DELETE');
    onRefresh(res.data);
    notify(`Removed ${label || 'parent'}`, 'success');
  };

  const quickCreateWorkshop = async (shopName: string) => {
    const res = await apiRequest('/api/workshops', 'POST', {
      name: shopName,
      specialty: 'General Bus & Car Mechanical',
    });
    onRefresh(res.data);
    notify(`Added Workshop/Mechanic: ${shopName}`, 'success');
    return String(res.id);
  };

  const deleteWorkshopById = async (id: number | string, label?: string) => {
    const res = await apiRequest(`/api/workshops/${id}`, 'DELETE');
    onRefresh(res.data);
    notify(`Removed ${label || 'workshop'}`, 'success');
  };

  const deleteEntity = async (endpoint: string, label: string) => {
    const res = await apiRequest(endpoint, 'DELETE');
    onRefresh(res.data);
    notify(`Removed ${label}`, 'success');
  };

  // Computed Analytics
  const activeIncidents = data.incidents.filter((i) => i.status !== 'Resolved');
  const activeTrips = data.routes.filter((r) => r.trip_status.includes('Active'));
  const totalSeats = data.routes.reduce((acc, r) => acc + (r.bus_capacity || 28), 0);
  const assignedStudents = data.students.length;
  const seatUtilization = totalSeats > 0 ? Math.round((assignedStudents / totalSeats) * 100) : 0;

  const totalBilled = data.invoices.reduce((s, i) => s + i.amount_ngn, 0);
  const totalCollected = data.invoices.reduce((s, i) => s + i.paid_ngn, 0);
  const totalReceivables = Math.max(0, totalBilled - totalCollected);

  const totalEnergySpend = data.energyLogs.reduce((s, e) => s + e.cost_ngn, 0);
  const totalMaintSpend = data.workOrders.reduce((s, w) => s + w.parts_cost_ngn + w.labor_cost_ngn, 0);
  const totalManualExp = data.expenses.reduce((s, x) => s + x.amount_ngn, 0);
  const totalOperatingCost = totalEnergySpend + totalMaintSpend + totalManualExp;
  const netOperatingBalance = totalCollected - totalOperatingCost;

  const computeNgnPerKm = (keyword: string, fallback: number) => {
    const logs = data.energyLogs.filter((l) => l.energy_type.toLowerCase().includes(keyword));
    const cost = logs.reduce((s, l) => s + l.cost_ngn, 0);
    const km = logs.reduce((s, l) => s + (l.km_covered || 150), 0);
    return km > 0 ? Math.round(cost / km) : fallback;
  };

  const cngPerKm = computeNgnPerKm('cng', 84);
  const evPerKm = computeNgnPerKm('electric', 69);
  const petrolPerKm = computeNgnPerKm('petrol', 274);
  const dieselPerKm = computeNgnPerKm('diesel', 310);

  const driversList = data.staff.filter((s) => s.role.toLowerCase().includes('driver'));
  const matronsList = data.staff.filter((s) => s.role.toLowerCase().includes('matron'));

  const OPTION_CATEGORIES = [
    { value: 'vehicle_model', label: 'Bus & Car Models (Toyota Coaster, Sienna, Hiace...)' },
    { value: 'energy_type', label: 'Car / Bus Energy Types (CNG, EV, Fuel, Diesel...)' },
    { value: 'safety_category', label: 'First-Aid & Safety Categories' },
    { value: 'workshop_specialty', label: 'Workshop & Mechanic Specialties' },
    { value: 'recruiting_agency', label: 'Driver Recruiting Agencies' },
    { value: 'staff_role', label: 'Staff / Crew Roles' },
    { value: 'station', label: 'CNG / EV / Fuel Stations' },
    { value: 'campus', label: 'MMA School Campuses' },
    { value: 'class_grade', label: 'Student Classes / Grades' },
    { value: 'fee_zone', label: 'Bus Fee Zones & Rates' },
    { value: 'ride_plan', label: 'Student Ride Plans (Two-Way / One-Way)' },
    { value: 'payment_method', label: 'Fee Payment Channels' },
    { value: 'expense_category', label: 'Operating Expense Categories' },
    { value: 'incident_type', label: 'SOS / Emergency Incident Types' },
    { value: 'support_category', label: 'Parent Customer Care Topics' },
  ];

  // Shared Add Bus / Car Form Card
  const renderAddBusCard = () => (
    <div className="bg-white rounded-2xl p-4 border-2 border-emerald-500 shadow-md space-y-3">
      <h4 className="font-bold text-sm text-slate-900">Add Bus or Shuttle Car (Option Method)</h4>
      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Fleet Code *</label>
          <input
            type="text"
            placeholder="e.g. MMA-CAR-06"
            value={busForm.code}
            onChange={(e) => setBusForm((p) => ({ ...p, code: e.target.value }))}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Plate Number *</label>
          <input
            type="text"
            placeholder="e.g. IKJ-509-ZA"
            value={busForm.plate_number}
            onChange={(e) => setBusForm((p) => ({ ...p, plate_number: e.target.value }))}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
        </div>
      </div>

      <SmartOptionSelect
        required
        label="Bus or Car Model"
        placeholder="-- Choose Bus / Car Model --"
        value={busForm.model}
        onChange={(val) => setBusForm((p) => ({ ...p, model: val }))}
        allowAdd
        addButtonLabel="+ Add New Bus or Car Model"
        addInputPlaceholder="e.g. Toyota Sienna 7-Seater / Coaster"
        onAddOption={createCustomOption('vehicle_model')}
        onDeleteOption={deleteCustomOption('vehicle_model')}
        options={(data.options.vehicle_model || []).map((m) => ({ value: m, label: m }))}
      />

      <SmartOptionSelect
        required
        label="Energy Type"
        placeholder="-- Choose Energy Type (CNG, EV, Fuel...) --"
        value={busForm.energy_type}
        onChange={(val) => setBusForm((p) => ({ ...p, energy_type: val }))}
        allowAdd
        addButtonLabel="+ Add Energy Type"
        addInputPlaceholder="e.g. LPG Autogas or Solar-EV"
        onAddOption={createCustomOption('energy_type')}
        onDeleteOption={deleteCustomOption('energy_type')}
        options={(data.options.energy_type || []).map((e) => ({ value: e, label: e }))}
      />

      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Seat Capacity *</label>
          <input
            type="number"
            placeholder="e.g. 30 or 7"
            value={busForm.capacity}
            onChange={(e) => setBusForm((p) => ({ ...p, capacity: e.target.value }))}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <SmartOptionSelect
          required
          label="Initial Status"
          placeholder="-- Choose Status --"
          value={busForm.status}
          onChange={(val) => setBusForm((p) => ({ ...p, status: val }))}
          options={[
            { value: 'Active', label: 'Active' },
            { value: 'Standby Rescue', label: 'Standby Rescue' },
            { value: 'In Maintenance', label: 'In Maintenance' },
          ]}
        />
      </div>

      <div className="flex gap-2 pt-1">
        <button
          type="button"
          onClick={async () => {
            if (!busForm.code || !busForm.plate_number || !busForm.model || !busForm.energy_type || !busForm.status) {
              notify('Please fill code/plate and choose Model, Energy Type, and Status.', 'error');
              return;
            }
            const res = await apiRequest('/api/buses', 'POST', {
              ...busForm,
              capacity: Number(busForm.capacity) || 18,
            });
            onRefresh(res.data);
            setBusForm({
              code: '',
              plate_number: '',
              model: '',
              capacity: '',
              energy_type: '',
              status: '',
              odometer_km: '',
            });
            setShowAddBus(false);
            notify('Vehicle added to Fleet!', 'success');
          }}
          className="flex-1 py-3 rounded-xl bg-emerald-600 text-white font-bold text-sm"
        >
          + Save Bus / Car
        </button>
        {showAddBus && (
          <button
            type="button"
            onClick={() => setShowAddBus(false)}
            className="px-4 py-3 rounded-xl bg-slate-100 text-slate-700 font-semibold text-sm"
          >
            Close
          </button>
        )}
      </div>
    </div>
  );

  // Shared Add Workshop / Mechanic Form Card
  const renderAddWorkshopCard = () => (
    <div className="bg-white rounded-2xl p-4 border-2 border-emerald-500 shadow-md space-y-3">
      <h4 className="font-bold text-sm text-slate-900">Add Partner Workshop / Mechanic HQ</h4>
      <input
        type="text"
        placeholder="Workshop / Mechanic Name e.g. Oregun AutoGas HQ *"
        value={workshopForm.name}
        onChange={(e) => setWorkshopForm((p) => ({ ...p, name: e.target.value }))}
        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
      />
      <SmartOptionSelect
        required
        label="Mechanic / Workshop Specialty"
        placeholder="-- Choose Specialty --"
        value={workshopForm.specialty}
        onChange={(val) => setWorkshopForm((p) => ({ ...p, specialty: val }))}
        allowAdd
        addButtonLabel="+ Add Specialty"
        onAddOption={createCustomOption('workshop_specialty')}
        onDeleteOption={deleteCustomOption('workshop_specialty')}
        options={(data.options.workshop_specialty || []).map((s) => ({ value: s, label: s }))}
      />
      <div className="grid grid-cols-2 gap-2">
        <input
          type="text"
          placeholder="Contact Person"
          value={workshopForm.contact_person}
          onChange={(e) => setWorkshopForm((p) => ({ ...p, contact_person: e.target.value }))}
          className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
        />
        <input
          type="text"
          placeholder="Phone e.g. 0803..."
          value={workshopForm.phone}
          onChange={(e) => setWorkshopForm((p) => ({ ...p, phone: e.target.value }))}
          className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
        />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <input
          type="text"
          placeholder="Location e.g. Oba Akran, Ikeja"
          value={workshopForm.location}
          onChange={(e) => setWorkshopForm((p) => ({ ...p, location: e.target.value }))}
          className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
        />
        <input
          type="number"
          placeholder="SLA Hours (e.g. 24)"
          value={workshopForm.sla_hours}
          onChange={(e) => setWorkshopForm((p) => ({ ...p, sla_hours: e.target.value }))}
          className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
        />
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={async () => {
            if (!workshopForm.name || !workshopForm.specialty) {
              notify('Please enter Workshop/Mechanic name and choose Specialty.', 'error');
              return;
            }
            const res = await apiRequest('/api/workshops', 'POST', workshopForm);
            onRefresh(res.data);
            setWorkshopForm({
              name: '',
              specialty: '',
              contact_person: '',
              phone: '',
              location: '',
              sla_hours: '24',
            });
            setShowAddWorkshop(false);
            notify('Workshop / Mechanic added!', 'success');
          }}
          className="flex-1 py-3 rounded-xl bg-emerald-600 text-white font-bold text-sm"
        >
          + Save Workshop / Mechanic
        </button>
        {showAddWorkshop && (
          <button
            type="button"
            onClick={() => setShowAddWorkshop(false)}
            className="px-4 py-3 rounded-xl bg-slate-100 text-slate-700 font-semibold text-sm"
          >
            Close
          </button>
        )}
      </div>
    </div>
  );

  // Shared Add First-Aid & Safety Item Card
  const renderAddSafetyItemCard = () => (
    <div className="bg-white rounded-2xl p-4 border-2 border-emerald-500 shadow-md space-y-3">
      <h4 className="font-bold text-sm text-slate-900">Add First-Aid or Pre-Trip Safety Item</h4>
      <input
        type="text"
        placeholder="e.g. Digital Thermometer & Bandages in First-Aid Kit *"
        value={safetyItemForm.label}
        onChange={(e) => setSafetyItemForm((p) => ({ ...p, label: e.target.value }))}
        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
      />
      <SmartOptionSelect
        required
        label="Item Category"
        placeholder="-- Choose First-Aid / Safety Category --"
        value={safetyItemForm.category}
        onChange={(val) => setSafetyItemForm((p) => ({ ...p, category: val }))}
        allowAdd
        addButtonLabel="+ Add Safety Category"
        onAddOption={createCustomOption('safety_category')}
        onDeleteOption={deleteCustomOption('safety_category')}
        options={(data.options.safety_category || []).map((c) => ({ value: c, label: c }))}
      />
      <div className="flex gap-2">
        <button
          type="button"
          onClick={async () => {
            if (!safetyItemForm.label || !safetyItemForm.category) {
              notify('Please enter item description and choose a category.', 'error');
              return;
            }
            const res = await apiRequest('/api/safety-items', 'POST', safetyItemForm);
            onRefresh(res.data);
            setSafetyItemForm({ label: '', category: '' });
            setShowAddSafetyItem(false);
            notify('First-Aid / Safety item added!', 'success');
          }}
          className="flex-1 py-3 rounded-xl bg-emerald-600 text-white font-bold text-sm"
        >
          + Add Safety / First-Aid Item
        </button>
        {showAddSafetyItem && (
          <button
            type="button"
            onClick={() => setShowAddSafetyItem(false)}
            className="px-4 py-3 rounded-xl bg-slate-100 text-slate-700 font-semibold text-sm"
          >
            Close
          </button>
        )}
      </div>
    </div>
  );

  // Shared Add Driver / Staff Card
  const renderAddStaffCard = () => (
    <div className="bg-white rounded-2xl p-4 border-2 border-emerald-500 shadow-md space-y-3">
      <h4 className="font-bold text-sm text-slate-900">Add Driver or Bus Matron</h4>
      <input
        type="text"
        placeholder="Full Name e.g. Mr. Uche Eze *"
        value={staffForm.name}
        onChange={(e) => setStaffForm((p) => ({ ...p, name: e.target.value }))}
        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
      />
      <SmartOptionSelect
        required
        label="Staff Role"
        placeholder="-- Choose Role --"
        value={staffForm.role}
        onChange={(val) => setStaffForm((p) => ({ ...p, role: val }))}
        allowAdd
        addButtonLabel="+ Add Custom Role"
        onAddOption={createCustomOption('staff_role')}
        onDeleteOption={deleteCustomOption('staff_role')}
        options={(data.options.staff_role || []).map((r) => ({ value: r, label: r }))}
      />
      <SmartOptionSelect
        required
        label="Recruiting Agency Partner"
        placeholder="-- Choose Recruiting Firm --"
        value={staffForm.recruiting_agency}
        onChange={(val) => setStaffForm((p) => ({ ...p, recruiting_agency: val }))}
        allowAdd
        addButtonLabel="+ Add Recruiting Firm"
        onAddOption={createCustomOption('recruiting_agency')}
        onDeleteOption={deleteCustomOption('recruiting_agency')}
        options={(data.options.recruiting_agency || []).map((a) => ({ value: a, label: a }))}
      />
      <SmartOptionSelect
        required
        label="Background & Vetting Status"
        placeholder="-- Choose Vetting Status --"
        value={staffForm.vetting_status}
        onChange={(val) => setStaffForm((p) => ({ ...p, vetting_status: val }))}
        options={[
          { value: 'Verified', label: 'Verified (Police + Medical + Guarantor Cleared)' },
          { value: 'Pending Check', label: 'Pending Background Verification' },
          { value: 'Renewal Due', label: 'License / LASDRI Renewal Due' },
        ]}
      />
      <div className="grid grid-cols-2 gap-2">
        <input
          type="text"
          placeholder="Phone e.g. 0803..."
          value={staffForm.phone}
          onChange={(e) => setStaffForm((p) => ({ ...p, phone: e.target.value }))}
          className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
        />
        <input
          type="number"
          placeholder="Monthly Salary (₦)"
          value={staffForm.base_salary_ngn}
          onChange={(e) => setStaffForm((p) => ({ ...p, base_salary_ngn: e.target.value }))}
          className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
        />
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={async () => {
            if (!staffForm.name || !staffForm.role || !staffForm.recruiting_agency || !staffForm.vetting_status) {
              notify('Please enter name and choose Role, Recruiting Agency, and Vetting Status.', 'error');
              return;
            }
            const res = await apiRequest('/api/staff', 'POST', staffForm);
            onRefresh(res.data);
            setStaffForm({
              name: '',
              role: '',
              phone: '',
              recruiting_agency: '',
              license_no: '',
              license_expiry: '2028-06-30',
              vetting_status: '',
              base_salary_ngn: '',
            });
            setShowAddStaff(false);
            notify('Driver / Staff member added!', 'success');
          }}
          className="flex-1 py-3 rounded-xl bg-emerald-600 text-white font-bold text-sm"
        >
          + Save Driver / Staff
        </button>
        {showAddStaff && (
          <button
            type="button"
            onClick={() => setShowAddStaff(false)}
            className="px-4 py-3 rounded-xl bg-slate-100 text-slate-700 font-semibold text-sm"
          >
            Close
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="pb-24 space-y-4">
      {/* Sticky Emergency SOS Alert Banner */}
      {activeIncidents.length > 0 && (
        <div className="bg-rose-600 text-white rounded-2xl p-4 shadow-lg border-2 border-rose-300 space-y-3">
          {activeIncidents.map((inc) => (
            <div key={inc.id} className="space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 shrink-0 animate-bounce" />
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-rose-100">
                      {inc.status} • {inc.severity}
                    </div>
                    <div className="font-extrabold text-sm">
                      {inc.bus_code || 'Bus'} ({inc.route_code || 'Corridor'}): {inc.incident_type}
                    </div>
                  </div>
                </div>
                <ConfirmDeleteButton
                  compact
                  label="Delete"
                  onConfirm={() => deleteEntity(`/api/incidents/${inc.id}`, 'SOS incident')}
                />
              </div>
              <p className="text-xs text-rose-50">{inc.description}</p>

              {inc.status === 'Active SOS' && (
                <div className="bg-white/95 text-slate-900 rounded-xl p-3 space-y-2">
                  <SmartOptionSelect
                    compact
                    label="Select Standby Rescue Bus / Car"
                    placeholder="-- Tap to Choose Standby Vehicle --"
                    value={standbyPickMap[inc.id] || ''}
                    onChange={(val) => setStandbyPickMap((prev) => ({ ...prev, [inc.id]: val }))}
                    options={data.buses
                      .filter((b) => b.id !== inc.bus_id)
                      .map((b) => ({
                        value: String(b.id),
                        label: `${b.code} • ${b.plate_number}`,
                        sublabel: `${b.model} (${b.status}) — ${b.energy_type}`,
                      }))}
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        const chosen = standbyPickMap[inc.id];
                        if (!chosen) {
                          notify('Please select a Standby Rescue Bus/Car first.', 'error');
                          return;
                        }
                        const res = await apiRequest(`/api/incidents/${inc.id}/dispatch-standby`, 'POST', {
                          standby_bus_id: chosen,
                        });
                        onRefresh(res.data);
                        notify('Standby Rescue Vehicle dispatched & parents notified!', 'success');
                      }}
                      className="flex-1 py-2.5 px-3 rounded-xl bg-rose-600 text-white font-bold text-xs"
                    >
                      Dispatch Rescue Now
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await apiRequest(`/api/incidents/${inc.id}/resolve`, 'POST', {
                          resolution_notes: 'Cleared directly by Operations Control.',
                        });
                        onRefresh(res.data);
                        notify('SOS incident marked resolved.', 'success');
                      }}
                      className="py-2.5 px-3 rounded-xl bg-slate-200 text-slate-800 font-semibold text-xs"
                    >
                      Resolve
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Prominent Top Banner Button to Open Straightforward Add & Subtract (+/-) Console */}
      {mainTab !== 'manage' && (
        <button
          type="button"
          onClick={() => setMainTab('manage')}
          className="w-full bg-slate-900 text-white rounded-2xl p-3.5 flex items-center justify-between shadow-sm active:scale-[0.99]"
        >
          <div className="flex items-center gap-2.5 text-left">
            <div className="w-9 h-9 rounded-xl bg-emerald-500 text-slate-950 flex items-center justify-center font-extrabold shrink-0">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div>
              <div className="font-extrabold text-xs uppercase tracking-wider text-emerald-300">
                Command Console Quick Add & Subtract (+/-)
              </div>
              <div className="text-xs text-slate-300">
                Add or Delete Buses, Cars, Workshops, Drivers, First-Aid, Students & Options
              </div>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 font-extrabold text-xs shrink-0">
            Open +/-
          </span>
        </button>
      )}

      {/* =====================================================================
          STRAIGHTFORWARD QUICK ADD & SUBTRACT (+/-) CONSOLE
      ===================================================================== */}
      {mainTab === 'manage' && (
        <div className="space-y-4">
          <div className="bg-slate-900 text-white rounded-2xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                  Admin Command Console
                </span>
                <h2 className="font-extrabold text-base">Quick Addition (+) & Subtraction (🗑️)</h2>
              </div>
              <button
                type="button"
                onClick={() => setMainTab('overview')}
                className="px-3 py-1.5 rounded-xl bg-white/15 text-xs font-bold"
              >
                ← Overview
              </button>
            </div>
            <p className="text-xs text-slate-300">
              Every default or newly added item can be added or removed right here in 2 taps.
            </p>

            {/* Category Selector Pills */}
            <div className="grid grid-cols-3 gap-1.5 pt-2">
              {[
                { id: 'vehicles', label: `Buses & Cars (${data.buses.length})` },
                { id: 'workshops', label: `Workshops (${data.workshops.length})` },
                { id: 'drivers', label: `Drivers (${data.staff.length})` },
                { id: 'firstaid', label: `First-Aid (${data.safetyItems.length})` },
                { id: 'students', label: `Students (${data.students.length})` },
                { id: 'options', label: 'All Options (+/-)' },
              ].map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setManageSection(sec.id as typeof manageSection)}
                  className={`py-2 px-2 rounded-xl text-[11px] font-extrabold transition-all ${
                    manageSection === sec.id
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-white/10 text-slate-200 hover:bg-white/20'
                  }`}
                >
                  {sec.label}
                </button>
              ))}
            </div>
          </div>

          {/* 1. BUSES & CARS (+/-) */}
          {manageSection === 'vehicles' && (
            <div className="space-y-3">
              {renderAddBusCard()}
              <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-500 px-1">
                Active Buses & Cars ({data.buses.length}) — Tap Remove to Delete Any
              </h4>
              {data.buses.map((b) => (
                <div key={b.id} className="bg-white rounded-2xl p-3.5 border border-slate-200 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-extrabold text-sm text-slate-900">
                      {b.code} • <span className="font-mono text-xs text-slate-600">{b.plate_number}</span>
                    </div>
                    <div className="text-xs text-slate-600 truncate">{b.model} ({b.capacity} seats)</div>
                    <div className="text-xs font-semibold text-emerald-700">{b.energy_type} • {b.status}</div>
                  </div>
                  <ConfirmDeleteButton
                    onConfirm={() => deleteEntity(`/api/buses/${b.id}`, b.code)}
                  />
                </div>
              ))}
            </div>
          )}

          {/* 2. WORKSHOPS & MECHANICS (+/-) */}
          {manageSection === 'workshops' && (
            <div className="space-y-3">
              {renderAddWorkshopCard()}
              <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-500 px-1">
                Partner Workshops & Mechanics ({data.workshops.length})
              </h4>
              {data.workshops.map((w) => (
                <div key={w.id} className="bg-white rounded-2xl p-3.5 border border-slate-200 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-extrabold text-sm text-slate-900">{w.name}</div>
                    <div className="text-xs text-emerald-700 font-semibold">{w.specialty}</div>
                    <div className="text-xs text-slate-500">
                      {w.contact_person} ({w.phone}) • {w.location}
                    </div>
                  </div>
                  <ConfirmDeleteButton
                    onConfirm={() => deleteWorkshopById(w.id, w.name)}
                  />
                </div>
              ))}
            </div>
          )}

          {/* 3. DRIVERS & CREW (+/-) */}
          {manageSection === 'drivers' && (
            <div className="space-y-3">
              {renderAddStaffCard()}
              <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-500 px-1">
                Drivers & Bus Matrons ({data.staff.length})
              </h4>
              {data.staff.map((st) => (
                <div key={st.id} className="bg-white rounded-2xl p-3.5 border border-slate-200 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-extrabold text-sm text-slate-900">{st.name}</div>
                    <div className="text-xs text-slate-600">
                      {st.role} • {st.phone}
                    </div>
                    <div className="text-xs text-slate-500">{st.recruiting_agency}</div>
                  </div>
                  <ConfirmDeleteButton
                    onConfirm={() => deleteStaffById(st.id, st.name)}
                  />
                </div>
              ))}
            </div>
          )}

          {/* 4. FIRST-AID & SAFETY ITEMS (+/-) */}
          {manageSection === 'firstaid' && (
            <div className="space-y-3">
              {renderAddSafetyItemCard()}
              <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-500 px-1">
                First-Aid, CCTV & Pre-Trip Safety Items ({data.safetyItems.length})
              </h4>
              {data.safetyItems.map((si) => (
                <div key={si.id} className="bg-white rounded-2xl p-3.5 border border-slate-200 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 mb-0.5">
                      {si.category}
                    </span>
                    <div className="font-bold text-sm text-slate-900">{si.label}</div>
                  </div>
                  <ConfirmDeleteButton
                    onConfirm={() => deleteEntity(`/api/safety-items/${si.id}`, si.label)}
                  />
                </div>
              ))}
            </div>
          )}

          {/* 5. STUDENTS & PARENTS (+/-) */}
          {manageSection === 'students' && (
            <div className="space-y-3">
              <div className="bg-white rounded-2xl p-4 border-2 border-emerald-500 space-y-3">
                <h4 className="font-bold text-sm text-slate-900">Quick Enroll Student</h4>
                <input
                  type="text"
                  placeholder="Student Full Name *"
                  value={studentForm.name}
                  onChange={(e) => setStudentForm((p) => ({ ...p, name: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
                <SmartOptionSelect
                  required
                  label="Parent / Guardian"
                  placeholder="-- Choose or Add Parent --"
                  value={studentForm.parent_id}
                  onChange={(val) => setStudentForm((p) => ({ ...p, parent_id: val }))}
                  allowAdd
                  addButtonLabel="+ Add Parent / Guardian"
                  onAddOption={quickCreateParent}
                  onDeleteOption={(val, lbl) => deleteParentById(val, lbl)}
                  options={data.parents.map((p) => ({
                    value: String(p.id),
                    label: p.name,
                    sublabel: p.phone,
                  }))}
                />
                <div className="grid grid-cols-2 gap-2">
                  <SmartOptionSelect
                    required
                    compact
                    label="Campus"
                    placeholder="-- Campus --"
                    value={studentForm.campus}
                    onChange={(val) => setStudentForm((p) => ({ ...p, campus: val }))}
                    allowAdd
                    addButtonLabel="+ Add Campus"
                    onAddOption={createCustomOption('campus')}
                    onDeleteOption={deleteCustomOption('campus')}
                    options={(data.options.campus || []).map((c) => ({ value: c, label: c }))}
                  />
                  <SmartOptionSelect
                    required
                    compact
                    label="Class"
                    placeholder="-- Class --"
                    value={studentForm.class_grade}
                    onChange={(val) => setStudentForm((p) => ({ ...p, class_grade: val }))}
                    allowAdd
                    addButtonLabel="+ Add Class"
                    onAddOption={createCustomOption('class_grade')}
                    onDeleteOption={deleteCustomOption('class_grade')}
                    options={(data.options.class_grade || []).map((g) => ({ value: g, label: g }))}
                  />
                </div>
                <SmartOptionSelect
                  required
                  compact
                  label="Ride Plan"
                  placeholder="-- Choose Ride Plan --"
                  value={studentForm.ride_plan}
                  onChange={(val) => setStudentForm((p) => ({ ...p, ride_plan: val }))}
                  allowAdd
                  addButtonLabel="+ Add Ride Plan"
                  onAddOption={createCustomOption('ride_plan')}
                  onDeleteOption={deleteCustomOption('ride_plan')}
                  options={(data.options.ride_plan || []).map((rp) => ({ value: rp, label: rp }))}
                />
                <button
                  type="button"
                  onClick={async () => {
                    if (!studentForm.name || !studentForm.parent_id || !studentForm.campus || !studentForm.class_grade || !studentForm.ride_plan) {
                      notify('Please complete Name, Parent, Campus, Class, and Ride Plan.', 'error');
                      return;
                    }
                    const res = await apiRequest('/api/students', 'POST', studentForm);
                    onRefresh(res.data);
                    setStudentForm({
                      name: '',
                      campus: '',
                      class_grade: '',
                      parent_id: '',
                      route_id: '',
                      stop_id: '',
                      ride_plan: '',
                      medical_notes: '',
                      pickup_pin: '',
                      authorized_guardian: '',
                    });
                    notify('Student enrolled!', 'success');
                  }}
                  className="w-full py-3 rounded-xl bg-emerald-600 text-white font-bold text-sm"
                >
                  + Enroll Student
                </button>
              </div>

              <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-500 px-1">
                Students ({data.students.length})
              </h4>
              {data.students.map((s) => (
                <div key={s.id} className="bg-white rounded-2xl p-3.5 border border-slate-200 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-extrabold text-sm text-slate-900">{s.name}</div>
                    <div className="text-xs text-slate-600">{s.class_grade} • {s.campus}</div>
                    <div className="text-xs text-slate-500">Parent: {s.parent_name}</div>
                  </div>
                  <ConfirmDeleteButton
                    onConfirm={() => deleteEntity(`/api/students/${s.id}`, s.name)}
                  />
                </div>
              ))}

              <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-500 px-1 pt-2">
                Parents / Guardians ({data.parents.length})
              </h4>
              {data.parents.map((p) => (
                <div key={p.id} className="bg-white rounded-2xl p-3.5 border border-slate-200 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-extrabold text-sm text-slate-900">{p.name}</div>
                    <div className="text-xs text-slate-500">{p.phone} • {p.address}</div>
                  </div>
                  <ConfirmDeleteButton
                    onConfirm={() => deleteParentById(p.id, p.name)}
                  />
                </div>
              ))}
            </div>
          )}

          {/* 6. MASTER DROPDOWN OPTIONS EDITOR (+/-) */}
          {manageSection === 'options' && (
            <div className="space-y-3">
              <div className="bg-white rounded-2xl p-4 border-2 border-emerald-500 space-y-3">
                <h4 className="font-bold text-sm text-slate-900">
                  Add or Remove Dropdown Options (Cars, Energy, Stations, Zones...)
                </h4>
                <SmartOptionSelect
                  required
                  label="Select Option List to Manage"
                  placeholder="-- Tap to Choose Option Category --"
                  value={optionCatPick}
                  onChange={setOptionCatPick}
                  options={OPTION_CATEGORIES}
                />

                {optionCatPick && (
                  <>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Enter new option to add..."
                        value={newOptionValue}
                        onChange={(e) => setNewOptionValue(e.target.value)}
                        className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          if (!newOptionValue.trim()) return;
                          await createCustomOption(optionCatPick)(newOptionValue.trim());
                          setNewOptionValue('');
                        }}
                        className="px-4 py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-sm"
                      >
                        + Add
                      </button>
                    </div>

                    <div className="space-y-2 pt-2">
                      {(data.options[optionCatPick] || []).map((optVal) => (
                        <div
                          key={optVal}
                          className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200"
                        >
                          <span className="text-sm font-semibold text-slate-800">{optVal}</span>
                          <ConfirmDeleteButton
                            compact
                            onConfirm={() => deleteCustomOption(optionCatPick)(optVal)}
                          />
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          TAB 1: OVERVIEW
      ===================================================================== */}
      {mainTab === 'overview' && (
        <div className="space-y-4">
          <div className="bg-gradient-to-br from-emerald-900 via-emerald-800 to-teal-900 text-white rounded-2xl p-4 shadow-md">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-emerald-200 text-xs font-semibold uppercase tracking-wider">
                  Murtala Muhammed Airport Schools
                </p>
                <h2 className="text-lg font-extrabold mt-0.5">Operations & Finance Command</h2>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-emerald-500/30 border border-emerald-400/40 text-xs font-bold">
                {activeTrips.length} Live {activeTrips.length === 1 ? 'Bus' : 'Buses'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 mt-4">
              <div className="bg-white/10 rounded-xl p-3">
                <div className="text-[11px] text-emerald-200">Term Fees Collected</div>
                <div className="text-lg font-extrabold mt-0.5">{formatNaira(totalCollected)}</div>
                <div className="text-[11px] text-emerald-300 mt-0.5">
                  of {formatNaira(totalBilled)} billed
                </div>
              </div>
              <div className="bg-white/10 rounded-xl p-3">
                <div className="text-[11px] text-emerald-200">Net Operating Cash</div>
                <div className="text-lg font-extrabold mt-0.5">{formatNaira(netOperatingBalance)}</div>
                <div className="text-[11px] text-emerald-300 mt-0.5">
                  Costs: {formatNaira(totalOperatingCost)}
                </div>
              </div>
              <div className="bg-white/10 rounded-xl p-3">
                <div className="text-[11px] text-emerald-200">CNG / EV Cost Edge</div>
                <div className="text-lg font-extrabold mt-0.5">₦{cngPerKm}/km</div>
                <div className="text-[11px] text-emerald-300 mt-0.5">
                  vs ₦{petrolPerKm}/km Petrol
                </div>
              </div>
              <div className="bg-white/10 rounded-xl p-3">
                <div className="text-[11px] text-emerald-200">Fleet & Roster</div>
                <div className="text-lg font-extrabold mt-0.5">
                  {data.buses.length} Vehicles • {data.students.length} Pupils
                </div>
                <div className="text-[11px] text-emerald-300 mt-0.5">
                  {data.routes.length} Corridors • {seatUtilization}% Util.
                </div>
              </div>
            </div>
          </div>

          {/* Quick Parent Broadcast */}
          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-3">
            <div className="flex items-center gap-2">
              <Radio className="w-4 h-4 text-emerald-600" />
              <h3 className="font-bold text-sm text-slate-900">Quick Parent Broadcast Alert</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <SmartOptionSelect
                compact
                label="Target Corridor"
                placeholder="-- Choose Corridor or All Parents --"
                value={broadcastForm.route_id}
                onChange={(val) => setBroadcastForm((p) => ({ ...p, route_id: val }))}
                options={[
                  { value: 'ALL', label: 'All MMA School Bus Parents', sublabel: 'School-wide notice' },
                  ...data.routes.map((r) => ({
                    value: String(r.id),
                    label: `${r.code} — ${r.name}`,
                    sublabel: `Driver: ${r.driver_name || 'Unassigned'}`,
                  })),
                ]}
              />
              <SmartOptionSelect
                compact
                label="Alert Type"
                placeholder="-- Choose Alert Urgency --"
                value={broadcastForm.urgency}
                onChange={(val) => setBroadcastForm((p) => ({ ...p, urgency: val }))}
                options={[
                  { value: 'Info', label: 'Normal Trip Info' },
                  { value: 'Delay', label: 'Traffic / Weather Delay' },
                  { value: 'Emergency', label: 'Urgent Safety Notice' },
                ]}
              />
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={broadcastForm.message}
                onChange={(e) => setBroadcastForm((p) => ({ ...p, message: e.target.value }))}
                placeholder="Type update e.g. Heavy rain on Airport Rd (+10m ETA)..."
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
              <button
                type="button"
                onClick={async () => {
                  if (!broadcastForm.route_id || !broadcastForm.urgency || !broadcastForm.message.trim()) {
                    notify('Please choose Target Corridor, Alert Type, and enter a message.', 'error');
                    return;
                  }
                  const res = await apiRequest('/api/broadcasts', 'POST', {
                    route_id: broadcastForm.route_id === 'ALL' ? null : Number(broadcastForm.route_id),
                    urgency: broadcastForm.urgency,
                    message: broadcastForm.message,
                  });
                  onRefresh(res.data);
                  setBroadcastForm({ route_id: '', urgency: '', message: '' });
                  notify('Broadcast sent!', 'success');
                }}
                className="px-4 py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-sm flex items-center gap-1.5"
              >
                <Send className="w-4 h-4" /> Send
              </button>
            </div>

            {data.broadcasts.length > 0 && (
              <div className="space-y-1.5 pt-2 border-t border-slate-100">
                <div className="text-[11px] font-bold text-slate-400 uppercase">Sent Broadcasts</div>
                {data.broadcasts.slice(0, 3).map((br) => (
                  <div key={br.id} className="flex items-center justify-between gap-2 bg-slate-50 rounded-xl px-3 py-2 text-xs">
                    <span className="truncate text-slate-700">
                      <strong>{br.route_code || 'All'}:</strong> {br.message}
                    </span>
                    <ConfirmDeleteButton
                      compact
                      label=""
                      onConfirm={() => deleteEntity(`/api/broadcasts/${br.id}`, 'broadcast')}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 10-System Quick Jump Grid */}
          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs">
            <h3 className="font-bold text-sm text-slate-900 mb-3">All 10 Operational Systems</h3>
            <div className="grid grid-cols-2 gap-2 text-left">
              {[
                { num: '1', name: 'Route Optimization', go: () => { setMainTab('people'); setPeopleSub('routes'); } },
                { num: '2', name: 'Buses & Cars (CNG/EV)', go: () => { setMainTab('fleet'); setFleetSub('buses'); } },
                { num: '3', name: 'Driver Management', go: () => { setMainTab('people'); setPeopleSub('drivers'); } },
                { num: '4', name: 'Students & Parents', go: () => { setMainTab('people'); setPeopleSub('students'); } },
                { num: '5', name: 'Billing & Receipts (₦)', go: () => { setMainTab('finance'); setFinSub('billing'); } },
                { num: '6', name: 'First-Aid & Safety', go: () => { setMainTab('fleet'); setFleetSub('safety'); } },
                { num: '7', name: 'Workshop & Mechanics', go: () => { setMainTab('fleet'); setFleetSub('maintenance'); } },
                { num: '8', name: 'Live GPS Tracking', go: () => { setMainTab('map'); } },
                { num: '9', name: 'Customer Care Desk', go: () => { setMainTab('finance'); setFinSub('support'); } },
                { num: '10', name: 'Financial P&L & ROI', go: () => { setMainTab('finance'); setFinSub('pnl'); } },
              ].map((item) => (
                <button
                  key={item.num}
                  type="button"
                  onClick={item.go}
                  className="p-3 rounded-xl border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/40 text-left transition-all"
                >
                  <span className="inline-block text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                    SYS {item.num}
                  </span>
                  <div className="font-bold text-xs text-slate-900 mt-1">{item.name}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 2: LIVE MAP & DIGITAL TRACKING
      ===================================================================== */}
      {mainTab === 'map' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-3">
            <h2 className="font-extrabold text-base text-slate-900">Live Corridor GPS & Simulator</h2>
            <SmartOptionSelect
              compact
              label="Filter Map by Corridor"
              placeholder="-- Show All MMA Bus Corridors --"
              value={selectedMapRouteId}
              onChange={setSelectedMapRouteId}
              options={data.routes.map((r) => ({
                value: String(r.id),
                label: `${r.code}: ${r.name}`,
                sublabel: `${r.trip_status} • ${r.bus_code || 'Unassigned'} (${r.driver_name || 'No driver'})`,
              }))}
            />
            <CorridorMap
              routes={data.routes}
              selectedRouteId={selectedMapRouteId ? Number(selectedMapRouteId) : null}
              heightClass="h-72"
            />
          </div>

          {data.routes
            .filter((r) => (!selectedMapRouteId ? true : r.id === Number(selectedMapRouteId)))
            .map((route) => (
              <div key={route.id} className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-emerald-700">{route.code}</span>
                    <h3 className="font-bold text-sm text-slate-900">{route.name}</h3>
                    <p className="text-xs text-slate-500">
                      Vehicle: {route.bus_code || 'Unassigned'} • Driver: {route.driver_name || 'Unassigned'}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800">
                    {route.trip_status}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {!route.trip_status.includes('Active') ? (
                    <>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await apiRequest(`/api/routes/${route.id}/trip-action`, 'POST', { action: 'start_am' });
                          onRefresh(res.data);
                          notify(`Started AM Pickup on ${route.code}`, 'success');
                        }}
                        className="px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                      >
                        ▶ Start AM Run
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await apiRequest(`/api/routes/${route.id}/trip-action`, 'POST', { action: 'start_pm' });
                          onRefresh(res.data);
                          notify(`Started PM Drop-off on ${route.code}`, 'success');
                        }}
                        className="px-3 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold"
                      >
                        ▶ Start PM Run
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await apiRequest(`/api/routes/${route.id}/trip-action`, 'POST', { action: 'next_stop' });
                          onRefresh(res.data);
                          notify(`Moved to next stop on ${route.code}`, 'success');
                        }}
                        className="px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1"
                      >
                        <Navigation className="w-3.5 h-3.5" /> Move to Next Stop
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await apiRequest(`/api/routes/${route.id}/trip-action`, 'POST', { action: 'complete_trip' });
                          onRefresh(res.data);
                          notify(`Completed trip on ${route.code}`, 'success');
                        }}
                        className="px-3 py-2 rounded-xl bg-slate-800 text-white text-xs font-bold"
                      >
                        ✓ End Run
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
        </div>
      )}

      {/* =====================================================================
          TAB 3: FLEET (BUSES/CARS), ENERGY, WORKSHOPS & FIRST-AID/SAFETY
      ===================================================================== */}
      {mainTab === 'fleet' && (
        <div className="space-y-4">
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {[
              { id: 'buses', label: `Buses & Cars (${data.buses.length})` },
              { id: 'energy', label: 'Energy & ROI' },
              { id: 'maintenance', label: `Workshops (${data.workshops.length})` },
              { id: 'safety', label: `First-Aid & Safety (${data.safetyItems.length})` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setFleetSub(t.id as typeof fleetSub)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  fleetSub === t.id
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'bg-white text-slate-600 border border-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Buses & Cars */}
          {fleetSub === 'buses' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-base text-slate-900">Buses & Shuttle Cars</h3>
                <button
                  type="button"
                  onClick={() => setShowAddBus(!showAddBus)}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white font-bold text-xs flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" /> Add Bus / Car
                </button>
              </div>

              {showAddBus && renderAddBusCard()}

              {data.buses.map((bus) => (
                <div key={bus.id} className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-sm text-slate-900">{bus.code}</span>
                        <span className="text-xs px-2 py-0.5 rounded bg-slate-100 font-mono text-slate-700">
                          {bus.plate_number}
                        </span>
                      </div>
                      <div className="text-xs font-medium text-slate-600 mt-0.5">{bus.model}</div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                          bus.status === 'On Trip' || bus.status === 'Active'
                            ? 'bg-emerald-100 text-emerald-800'
                            : bus.status === 'Standby Rescue'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {bus.status}
                      </span>
                      <ConfirmDeleteButton
                        compact
                        onConfirm={() => deleteEntity(`/api/buses/${bus.id}`, bus.code)}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 rounded-xl p-2.5">
                    <div>
                      <span className="text-slate-400 block">Energy System</span>
                      <span className="font-bold text-emerald-800">{bus.energy_type}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Seats & Odometer</span>
                      <span className="font-semibold text-slate-800">
                        {bus.capacity} Seats • {bus.odometer_km.toLocaleString()} km
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Energy & ROI */}
          {fleetSub === 'energy' && (
            <div className="space-y-4">
              <div className="bg-gradient-to-br from-slate-900 to-emerald-950 text-white rounded-2xl p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <Calculator className="w-4 h-4 text-emerald-400" />
                  <h3 className="font-bold text-sm">CNG & Electric (EV) Fleet Savings Calculator</h3>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-white/10 p-2.5 rounded-xl">
                    <div className="text-emerald-300 font-semibold">Electric (EV)</div>
                    <div className="text-base font-extrabold">₦{evPerKm} / km</div>
                  </div>
                  <div className="bg-white/10 p-2.5 rounded-xl">
                    <div className="text-emerald-300 font-semibold">CNG Gas</div>
                    <div className="text-base font-extrabold">₦{cngPerKm} / km</div>
                  </div>
                  <div className="bg-white/10 p-2.5 rounded-xl">
                    <div className="text-amber-300 font-semibold">Petrol (PMS)</div>
                    <div className="text-base font-extrabold">₦{petrolPerKm} / km</div>
                  </div>
                  <div className="bg-white/10 p-2.5 rounded-xl">
                    <div className="text-rose-300 font-semibold">Diesel (AGO)</div>
                    <div className="text-base font-extrabold">₦{dieselPerKm} / km</div>
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-white/15 text-xs">
                  <div className="flex justify-between">
                    <span>Daily Distance: <strong>{calcDailyKm} km</strong></span>
                    <span>Vehicles: <strong>{calcBusesCount}</strong></span>
                  </div>
                  <input
                    type="range"
                    min={25}
                    max={150}
                    value={calcDailyKm}
                    onChange={(e) => setCalcDailyKm(Number(e.target.value))}
                    className="w-full accent-emerald-400"
                  />
                  <div className="flex gap-2">
                    {[1, 3, 5, 10].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setCalcBusesCount(n)}
                        className={`flex-1 py-1.5 rounded-lg font-bold ${
                          calcBusesCount === n ? 'bg-emerald-500 text-white' : 'bg-white/10 text-slate-200'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                  <div className="bg-emerald-500/20 border border-emerald-400/30 rounded-xl p-3 mt-1">
                    <div className="text-emerald-200">Est. Monthly Savings (CNG vs Petrol):</div>
                    <div className="text-xl font-extrabold text-emerald-300 mt-0.5">
                      {formatNaira(Math.max(0, petrolPerKm - cngPerKm) * calcDailyKm * 22 * calcBusesCount)} / mo
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm text-slate-900">Energy & Fuel Logs</h3>
                <button
                  type="button"
                  onClick={() => setShowAddEnergy(!showAddEnergy)}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white font-bold text-xs flex items-center gap-1"
                >
                  <Plus className="w-4 h-4" /> Log Refill / Charge
                </button>
              </div>

              {showAddEnergy && (
                <div className="bg-white rounded-2xl p-4 border-2 border-emerald-500 space-y-3">
                  <SmartOptionSelect
                    required
                    label="Select Bus / Car"
                    placeholder="-- Choose Vehicle --"
                    value={energyForm.bus_id}
                    onChange={(val) => setEnergyForm((p) => ({ ...p, bus_id: val }))}
                    options={data.buses.map((b) => ({
                      value: String(b.id),
                      label: `${b.code} (${b.plate_number})`,
                      sublabel: b.energy_type,
                    }))}
                  />
                  <SmartOptionSelect
                    required
                    label="Energy Type"
                    placeholder="-- Choose Energy Type --"
                    value={energyForm.energy_type}
                    onChange={(val) => setEnergyForm((p) => ({ ...p, energy_type: val }))}
                    allowAdd
                    addButtonLabel="+ Add Energy Type"
                    onAddOption={createCustomOption('energy_type')}
                    onDeleteOption={deleteCustomOption('energy_type')}
                    options={(data.options.energy_type || []).map((e) => ({ value: e, label: e }))}
                  />
                  <SmartOptionSelect
                    required
                    label="Station / Depot"
                    placeholder="-- Choose Station --"
                    value={energyForm.station}
                    onChange={(val) => setEnergyForm((p) => ({ ...p, station: val }))}
                    allowAdd
                    addButtonLabel="+ Add Station"
                    onAddOption={createCustomOption('station')}
                    onDeleteOption={deleteCustomOption('station')}
                    options={(data.options.station || []).map((s) => ({ value: s, label: s }))}
                  />
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="number"
                      placeholder="Qty"
                      value={energyForm.quantity}
                      onChange={(e) => setEnergyForm((p) => ({ ...p, quantity: e.target.value }))}
                      className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                    <input
                      type="number"
                      placeholder="Cost (₦)"
                      value={energyForm.cost_ngn}
                      onChange={(e) => setEnergyForm((p) => ({ ...p, cost_ngn: e.target.value }))}
                      className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                    <input
                      type="number"
                      placeholder="Km"
                      value={energyForm.km_covered}
                      onChange={(e) => setEnergyForm((p) => ({ ...p, km_covered: e.target.value }))}
                      className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!energyForm.bus_id || !energyForm.energy_type || !energyForm.station || !energyForm.quantity || !energyForm.cost_ngn) {
                        notify('Please select Vehicle, Energy Type, Station, Quantity, and Cost.', 'error');
                        return;
                      }
                      const res = await apiRequest('/api/energy-logs', 'POST', energyForm);
                      onRefresh(res.data);
                      setEnergyForm({
                        bus_id: '',
                        energy_type: '',
                        station: '',
                        quantity: '',
                        cost_ngn: '',
                        km_covered: '',
                        odometer_km: '',
                      });
                      setShowAddEnergy(false);
                      notify('Energy log saved!', 'success');
                    }}
                    className="w-full py-3 rounded-xl bg-emerald-600 text-white font-bold text-sm"
                  >
                    Save Refill / Charge Log
                  </button>
                </div>
              )}

              {data.energyLogs.map((log) => (
                <div key={log.id} className="bg-white rounded-2xl p-3.5 border border-slate-200 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-slate-900">
                      {log.bus_code} • {log.energy_type}
                    </div>
                    <div className="text-xs text-slate-500">{log.station} • {log.log_date}</div>
                    <div className="text-xs text-emerald-700 font-semibold">
                      {log.quantity} {log.unit_label} • {formatNaira(log.cost_ngn)}
                    </div>
                  </div>
                  <ConfirmDeleteButton
                    compact
                    onConfirm={() => deleteEntity(`/api/energy-logs/${log.id}`, 'energy log')}
                  />
                </div>
              ))}
            </div>
          )}

          {/* Workshops, Mechanics & Work Orders */}
          {fleetSub === 'maintenance' && (
            <div className="space-y-4">
              {/* Partner Workshops & Mechanics Header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Wrench className="w-4 h-4 text-emerald-700" />
                  <h3 className="font-extrabold text-sm text-slate-900">
                    Partner Workshops & Mechanics ({data.workshops.length})
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddWorkshop(!showAddWorkshop)}
                  className="px-3 py-2 rounded-xl bg-emerald-600 text-white font-bold text-xs flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Workshop
                </button>
              </div>

              {showAddWorkshop && renderAddWorkshopCard()}

              <div className="space-y-2">
                {data.workshops.map((w) => (
                  <div key={w.id} className="bg-white rounded-2xl p-3.5 border border-slate-200 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-slate-900">{w.name}</div>
                      <div className="text-xs font-semibold text-emerald-700">{w.specialty}</div>
                      <div className="text-xs text-slate-500">
                        {w.contact_person} ({w.phone}) • {w.location} • {w.sla_hours}h SLA
                      </div>
                    </div>
                    <ConfirmDeleteButton
                      compact
                      onConfirm={() => deleteWorkshopById(w.id, w.name)}
                    />
                  </div>
                ))}
              </div>

              {/* Work Orders */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                <h3 className="font-extrabold text-sm text-slate-900">Repair Work Orders</h3>
                <button
                  type="button"
                  onClick={() => setShowAddWorkOrder(!showAddWorkOrder)}
                  className="px-3 py-2 rounded-xl bg-slate-900 text-white font-bold text-xs flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> New Work Order
                </button>
              </div>

              {showAddWorkOrder && (
                <div className="bg-white rounded-2xl p-4 border-2 border-emerald-500 space-y-3">
                  <SmartOptionSelect
                    required
                    label="Bus / Car Needing Service"
                    placeholder="-- Choose Vehicle --"
                    value={woForm.bus_id}
                    onChange={(val) => setWoForm((p) => ({ ...p, bus_id: val }))}
                    options={data.buses.map((b) => ({
                      value: String(b.id),
                      label: `${b.code} (${b.plate_number})`,
                      sublabel: b.model,
                    }))}
                  />
                  <SmartOptionSelect
                    label="Assign Partner Workshop / Mechanic"
                    placeholder="-- Choose Workshop --"
                    value={woForm.workshop_id}
                    onChange={(val) => setWoForm((p) => ({ ...p, workshop_id: val }))}
                    allowAdd
                    addButtonLabel="+ Add Partner Mechanic / Workshop"
                    onAddOption={quickCreateWorkshop}
                    onDeleteOption={(val, lbl) => deleteWorkshopById(val, lbl)}
                    options={data.workshops.map((w) => ({
                      value: String(w.id),
                      label: w.name,
                      sublabel: `${w.specialty} (SLA: ${w.sla_hours}h)`,
                    }))}
                  />
                  <SmartOptionSelect
                    required
                    label="Service Category"
                    placeholder="-- Choose Category --"
                    value={woForm.category}
                    onChange={(val) => setWoForm((p) => ({ ...p, category: val }))}
                    options={[
                      { value: 'Routine Service', label: 'Preventive / Routine Service' },
                      { value: 'Pre-Trip Defect', label: 'Driver Pre-Trip Defect Repair' },
                      { value: 'Breakdown Repair', label: 'Emergency Breakdown Repair' },
                    ]}
                  />
                  <input
                    type="text"
                    placeholder="Describe repair or service scope..."
                    value={woForm.issue_title}
                    onChange={(e) => setWoForm((p) => ({ ...p, issue_title: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      placeholder="Parts Cost (₦)"
                      value={woForm.parts_cost_ngn}
                      onChange={(e) => setWoForm((p) => ({ ...p, parts_cost_ngn: e.target.value }))}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                    <input
                      type="number"
                      placeholder="Labor Cost (₦)"
                      value={woForm.labor_cost_ngn}
                      onChange={(e) => setWoForm((p) => ({ ...p, labor_cost_ngn: e.target.value }))}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!woForm.bus_id || !woForm.category || !woForm.issue_title) {
                        notify('Please select Vehicle, Category, and enter repair scope.', 'error');
                        return;
                      }
                      const res = await apiRequest('/api/work-orders', 'POST', woForm);
                      onRefresh(res.data);
                      setWoForm({
                        bus_id: '',
                        workshop_id: '',
                        category: '',
                        issue_title: '',
                        parts_cost_ngn: '',
                        labor_cost_ngn: '',
                      });
                      setShowAddWorkOrder(false);
                      notify('Work order created!', 'success');
                    }}
                    className="w-full py-3 rounded-xl bg-emerald-600 text-white font-bold text-sm"
                  >
                    Create Work Order
                  </button>
                </div>
              )}

              {data.workOrders.map((wo) => (
                <div key={wo.id} className="bg-white rounded-2xl p-4 border border-slate-200 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-xs font-bold text-emerald-700">{wo.bus_code}</span>
                      <h4 className="font-bold text-sm text-slate-900">{wo.issue_title}</h4>
                      <p className="text-xs text-slate-500">
                        {wo.workshop_name || 'Workshop Unassigned'} • {wo.category}
                      </p>
                    </div>
                    <ConfirmDeleteButton
                      compact
                      onConfirm={() => deleteEntity(`/api/work-orders/${wo.id}`, 'work order')}
                    />
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                    <span className="font-bold text-slate-800">
                      {formatNaira(wo.parts_cost_ngn + wo.labor_cost_ngn)} • <strong>{wo.status}</strong>
                    </span>
                    <div className="flex gap-1.5">
                      {wo.status === 'Reported' && (
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await apiRequest(`/api/work-orders/${wo.id}`, 'PATCH', { status: 'At Workshop' });
                            onRefresh(res.data);
                            notify('Moved to Workshop status.', 'success');
                          }}
                          className="px-2.5 py-1 rounded-lg bg-amber-500 text-white font-bold"
                        >
                          At Workshop
                        </button>
                      )}
                      {wo.status !== 'Completed' && (
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await apiRequest(`/api/work-orders/${wo.id}`, 'PATCH', { status: 'Completed' });
                            onRefresh(res.data);
                            notify('Completed & vehicle returned Active!', 'success');
                          }}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold"
                        >
                          Complete
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* First-Aid, Safety Items & Pre-Trip Audit Logs */}
          {fleetSub === 'safety' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <HeartPulse className="w-4 h-4 text-rose-600" />
                  <h3 className="font-extrabold text-sm text-slate-900">
                    First-Aid & Safety Checklist ({data.safetyItems.length})
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddSafetyItem(!showAddSafetyItem)}
                  className="px-3 py-2 rounded-xl bg-emerald-600 text-white font-bold text-xs flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Item
                </button>
              </div>

              {showAddSafetyItem && renderAddSafetyItemCard()}

              <div className="space-y-2">
                {data.safetyItems.map((si) => (
                  <div key={si.id} className="bg-white rounded-2xl p-3.5 border border-slate-200 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800">
                        {si.category}
                      </span>
                      <div className="font-bold text-xs text-slate-900 mt-1">{si.label}</div>
                    </div>
                    <ConfirmDeleteButton
                      compact
                      onConfirm={() => deleteEntity(`/api/safety-items/${si.id}`, si.label)}
                    />
                  </div>
                ))}
              </div>

              <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-500 pt-2">
                Completed Driver Pre-Trip Inspections
              </h4>
              {data.inspections.map((ins) => (
                <div key={ins.id} className="bg-white rounded-2xl p-3.5 border border-slate-200 flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-sm text-slate-900">
                      {ins.bus_code} • {ins.driver_name}
                    </div>
                    <div className="text-xs text-slate-500">
                      {ins.inspection_date} • {ins.session} •{' '}
                      <strong className={ins.overall_passed ? 'text-emerald-700' : 'text-rose-600'}>
                        {ins.overall_passed ? 'Passed' : 'Defect Reported'}
                      </strong>
                    </div>
                    <p className="text-xs text-slate-700 mt-0.5">{ins.defect_notes}</p>
                  </div>
                  <ConfirmDeleteButton
                    compact
                    onConfirm={() => deleteEntity(`/api/inspections/${ins.id}`, 'inspection log')}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          TAB 4: ROUTES, DRIVERS, STUDENTS & PARENTS
      ===================================================================== */}
      {mainTab === 'people' && (
        <div className="space-y-4">
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {[
              { id: 'routes', label: `Routes (${data.routes.length})` },
              { id: 'drivers', label: `Drivers (${data.staff.length})` },
              { id: 'students', label: `Students (${data.students.length})` },
              { id: 'parents', label: `Parents (${data.parents.length})` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setPeopleSub(t.id as typeof peopleSub)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap ${
                  peopleSub === t.id
                    ? 'bg-emerald-700 text-white'
                    : 'bg-white text-slate-600 border border-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Routes & Individual Stops (+/-) */}
          {peopleSub === 'routes' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-sm text-slate-900">MMA Corridors & Stops</h3>
                <button
                  type="button"
                  onClick={() => setShowAddRoute(!showAddRoute)}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white font-bold text-xs flex items-center gap-1"
                >
                  <Plus className="w-4 h-4" /> New Corridor
                </button>
              </div>

              {showAddRoute && (
                <div className="bg-white rounded-2xl p-4 border-2 border-emerald-500 space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Code e.g. RT-OPEBI-05"
                      value={routeForm.code}
                      onChange={(e) => setRouteForm((p) => ({ ...p, code: e.target.value }))}
                      className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Corridor Name"
                      value={routeForm.name}
                      onChange={(e) => setRouteForm((p) => ({ ...p, name: e.target.value }))}
                      className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <SmartOptionSelect
                    required
                    label="Target MMA Campus"
                    placeholder="-- Choose Campus --"
                    value={routeForm.campus}
                    onChange={(val) => setRouteForm((p) => ({ ...p, campus: val }))}
                    allowAdd
                    addButtonLabel="+ Add Campus"
                    onAddOption={createCustomOption('campus')}
                    onDeleteOption={deleteCustomOption('campus')}
                    options={(data.options.campus || []).map((c) => ({ value: c, label: c }))}
                  />
                  <SmartOptionSelect
                    label="Assign Bus / Car"
                    placeholder="-- Choose Vehicle --"
                    value={routeForm.bus_id}
                    onChange={(val) => setRouteForm((p) => ({ ...p, bus_id: val }))}
                    options={data.buses.map((b) => ({
                      value: String(b.id),
                      label: `${b.code} (${b.plate_number}) — ${b.capacity} Seats`,
                      sublabel: `${b.energy_type} • ${b.model}`,
                    }))}
                  />
                  <SmartOptionSelect
                    label="Assign Driver"
                    placeholder="-- Choose Driver (Mr. Emeka, Mr. Ebuka...) --"
                    value={routeForm.driver_id}
                    onChange={(val) => setRouteForm((p) => ({ ...p, driver_id: val }))}
                    allowAdd
                    addButtonLabel="+ Add Driver Name"
                    onAddOption={quickCreateStaff('Driver')}
                    onDeleteOption={(val, lbl) => deleteStaffById(val, lbl)}
                    options={driversList.map((d) => ({
                      value: String(d.id),
                      label: d.name,
                      sublabel: `Safety Score: ${d.safety_score}% (${d.phone})`,
                    }))}
                  />
                  <SmartOptionSelect
                    label="Assign Bus Matron"
                    placeholder="-- Choose Bus Matron --"
                    value={routeForm.matron_id}
                    onChange={(val) => setRouteForm((p) => ({ ...p, matron_id: val }))}
                    allowAdd
                    addButtonLabel="+ Add Matron Name"
                    onAddOption={quickCreateStaff('Bus Matron')}
                    onDeleteOption={(val, lbl) => deleteStaffById(val, lbl)}
                    options={matronsList.map((m) => ({
                      value: String(m.id),
                      label: m.name,
                      sublabel: m.phone,
                    }))}
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      if (!routeForm.code || !routeForm.name || !routeForm.campus) {
                        notify('Please enter code/name and choose Target Campus.', 'error');
                        return;
                      }
                      const res = await apiRequest('/api/routes', 'POST', routeForm);
                      onRefresh(res.data);
                      setShowAddRoute(false);
                      notify('Corridor created!', 'success');
                    }}
                    className="w-full py-3 rounded-xl bg-emerald-600 text-white font-bold text-sm"
                  >
                    Save Corridor
                  </button>
                </div>
              )}

              {data.routes.map((r) => (
                <div key={r.id} className="bg-white rounded-2xl p-4 border border-slate-200 space-y-3">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <span className="text-xs font-bold text-emerald-700">{r.code}</span>
                      <h4 className="font-bold text-sm text-slate-900">{r.name}</h4>
                      <p className="text-xs text-slate-500">{r.campus}</p>
                    </div>
                    <ConfirmDeleteButton
                      compact
                      onConfirm={() => deleteEntity(`/api/routes/${r.id}`, r.code)}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <SmartOptionSelect
                      compact
                      label="Driver"
                      placeholder="-- Choose Driver --"
                      value={r.driver_id ? String(r.driver_id) : ''}
                      allowAdd
                      addButtonLabel="+ Add Driver Name"
                      onAddOption={quickCreateStaff('Driver')}
                      onDeleteOption={(val, lbl) => deleteStaffById(val, lbl)}
                      onChange={async (val) => {
                        const res = await apiRequest(`/api/routes/${r.id}`, 'PATCH', {
                          driver_id: val ? Number(val) : null,
                        });
                        onRefresh(res.data);
                        notify('Updated driver!', 'success');
                      }}
                      options={driversList.map((d) => ({
                        value: String(d.id),
                        label: d.name,
                        sublabel: `Safety ${d.safety_score}%`,
                      }))}
                    />
                    <SmartOptionSelect
                      compact
                      label="Bus / Car"
                      placeholder="-- Choose Vehicle --"
                      value={r.bus_id ? String(r.bus_id) : ''}
                      onChange={async (val) => {
                        const res = await apiRequest(`/api/routes/${r.id}`, 'PATCH', {
                          bus_id: val ? Number(val) : null,
                        });
                        onRefresh(res.data);
                        notify('Updated vehicle!', 'success');
                      }}
                      options={data.buses.map((b) => ({
                        value: String(b.id),
                        label: `${b.code} (${b.energy_type.split(' ')[0]})`,
                        sublabel: `${b.plate_number} • ${b.capacity} seats`,
                      }))}
                    />
                  </div>

                  {/* Stops list with individual Remove buttons */}
                  <div className="space-y-1.5 pt-2 border-t border-slate-100">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-600">
                        Corridor Stops ({r.stops.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => setAddingStopRouteId(addingStopRouteId === r.id ? null : r.id)}
                        className="text-xs font-bold text-emerald-700"
                      >
                        + Add Stop
                      </button>
                    </div>
                    {r.stops.map((st) => (
                      <div key={st.id} className="flex items-center justify-between bg-slate-50 rounded-xl px-3 py-2 text-xs">
                        <span className="truncate pr-2">
                          <strong>{st.stop_order}. {st.name}</strong> ({st.am_time})
                        </span>
                        <ConfirmDeleteButton
                          compact
                          label=""
                          onConfirm={() => deleteEntity(`/api/stops/${st.id}`, st.name)}
                        />
                      </div>
                    ))}
                  </div>

                  {addingStopRouteId === r.id && (
                    <div className="bg-emerald-50/60 p-3 rounded-xl space-y-2 border border-emerald-200">
                      <input
                        type="text"
                        placeholder="Stop Name e.g. Toyin Junction"
                        value={stopForm.name}
                        onChange={(e) => setStopForm((p) => ({ ...p, name: e.target.value }))}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                      />
                      <input
                        type="text"
                        placeholder="Landmark"
                        value={stopForm.landmark}
                        onChange={(e) => setStopForm((p) => ({ ...p, landmark: e.target.value }))}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          if (!stopForm.name) return;
                          const res = await apiRequest(`/api/routes/${r.id}/stops`, 'POST', stopForm);
                          onRefresh(res.data);
                          setStopForm({ name: '', landmark: '', am_time: '06:50 AM', pm_time: '03:10 PM' });
                          setAddingStopRouteId(null);
                          notify('Added stop!', 'success');
                        }}
                        className="w-full py-2 rounded-lg bg-emerald-600 text-white font-bold text-xs"
                      >
                        + Save Stop
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Drivers & Matrons */}
          {peopleSub === 'drivers' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-sm text-slate-900">Drivers & Bus Matrons</h3>
                <button
                  type="button"
                  onClick={() => setShowAddStaff(!showAddStaff)}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white font-bold text-xs flex items-center gap-1"
                >
                  <Plus className="w-4 h-4" /> Add Driver / Staff
                </button>
              </div>

              {showAddStaff && renderAddStaffCard()}

              {data.staff.map((st) => (
                <div key={st.id} className="bg-white rounded-2xl p-4 border border-slate-200 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-extrabold text-sm text-slate-900">{st.name}</div>
                      <div className="text-xs text-slate-500">
                        {st.role} • {st.recruiting_agency}
                      </div>
                    </div>
                    <ConfirmDeleteButton
                      compact
                      onConfirm={() => deleteStaffById(st.id, st.name)}
                    />
                  </div>
                  <div className="grid grid-cols-4 gap-2 bg-slate-50 rounded-xl p-2.5 text-xs">
                    <div>
                      <span className="text-slate-400 block">Safety</span>
                      <span className="font-extrabold text-emerald-700">{st.safety_score}/100</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Vetting</span>
                      <span className="font-bold text-slate-800">{st.vetting_status}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Salary</span>
                      <span className="font-bold text-slate-800">{formatNaira(st.base_salary_ngn)}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Login PIN</span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingDriverPinId(editingDriverPinId === st.id ? null : st.id);
                          setDriverPinVal(st.staff_pin || '1001');
                        }}
                        className="font-mono font-extrabold text-blue-700 underline"
                      >
                        {st.staff_pin || '1001'}
                      </button>
                    </div>
                  </div>
                  {editingDriverPinId === st.id && (
                    <div className="flex gap-2 bg-blue-50 p-2.5 rounded-xl border border-blue-200">
                      <input
                        type="text"
                        maxLength={6}
                        value={driverPinVal}
                        onChange={(e) => setDriverPinVal(e.target.value)}
                        placeholder="New Driver Login PIN"
                        className="flex-1 px-3 py-1.5 rounded-lg border border-blue-300 bg-white font-mono text-xs"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await apiRequest(`/api/staff/${st.id}`, 'PATCH', {
                            staff_pin: driverPinVal,
                          });
                          onRefresh(res.data);
                          setEditingDriverPinId(null);
                          notify(`Updated Driver Login PIN for ${st.name}!`, 'success');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-blue-600 text-white font-bold text-xs"
                      >
                        Save PIN
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Students */}
          {peopleSub === 'students' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-sm text-slate-900">Enrolled Students</h3>
                <button
                  type="button"
                  onClick={() => setShowAddStudent(!showAddStudent)}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white font-bold text-xs flex items-center gap-1"
                >
                  <Plus className="w-4 h-4" /> Enroll Student
                </button>
              </div>

              {showAddStudent && (
                <div className="bg-white rounded-2xl p-4 border-2 border-emerald-500 space-y-3">
                  <input
                    type="text"
                    placeholder="Student Full Name *"
                    value={studentForm.name}
                    onChange={(e) => setStudentForm((p) => ({ ...p, name: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                  <SmartOptionSelect
                    required
                    label="Parent / Guardian"
                    placeholder="-- Choose Parent or Add New --"
                    value={studentForm.parent_id}
                    onChange={(val) => setStudentForm((p) => ({ ...p, parent_id: val }))}
                    allowAdd
                    addButtonLabel="+ Add Parent Name"
                    onAddOption={quickCreateParent}
                    onDeleteOption={(val, lbl) => deleteParentById(val, lbl)}
                    options={data.parents.map((p) => ({
                      value: String(p.id),
                      label: p.name,
                      sublabel: p.phone,
                    }))}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <SmartOptionSelect
                      required
                      label="Campus"
                      placeholder="-- Campus --"
                      value={studentForm.campus}
                      onChange={(val) => setStudentForm((p) => ({ ...p, campus: val }))}
                      allowAdd
                      addButtonLabel="+ Add Campus"
                      onAddOption={createCustomOption('campus')}
                      onDeleteOption={deleteCustomOption('campus')}
                      options={(data.options.campus || []).map((c) => ({ value: c, label: c }))}
                    />
                    <SmartOptionSelect
                      required
                      label="Class"
                      placeholder="-- Class --"
                      value={studentForm.class_grade}
                      onChange={(val) => setStudentForm((p) => ({ ...p, class_grade: val }))}
                      allowAdd
                      addButtonLabel="+ Add Class"
                      onAddOption={createCustomOption('class_grade')}
                      onDeleteOption={deleteCustomOption('class_grade')}
                      options={(data.options.class_grade || []).map((g) => ({ value: g, label: g }))}
                    />
                  </div>
                  <SmartOptionSelect
                    label="Assigned Corridor"
                    placeholder="-- Choose Route --"
                    value={studentForm.route_id}
                    onChange={(val) => setStudentForm((p) => ({ ...p, route_id: val, stop_id: '' }))}
                    options={data.routes.map((r) => ({
                      value: String(r.id),
                      label: `${r.code}: ${r.name}`,
                    }))}
                  />
                  <SmartOptionSelect
                    required
                    label="Ride Plan"
                    placeholder="-- Choose Ride Plan --"
                    value={studentForm.ride_plan}
                    onChange={(val) => setStudentForm((p) => ({ ...p, ride_plan: val }))}
                    allowAdd
                    addButtonLabel="+ Add Ride Plan"
                    onAddOption={createCustomOption('ride_plan')}
                    onDeleteOption={deleteCustomOption('ride_plan')}
                    options={(data.options.ride_plan || []).map((rp) => ({ value: rp, label: rp }))}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="First-Aid / Medical Note"
                      value={studentForm.medical_notes}
                      onChange={(e) => setStudentForm((p) => ({ ...p, medical_notes: e.target.value }))}
                      className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                    <input
                      type="text"
                      maxLength={4}
                      placeholder="4-Digit Pickup PIN"
                      value={studentForm.pickup_pin}
                      onChange={(e) => setStudentForm((p) => ({ ...p, pickup_pin: e.target.value }))}
                      className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!studentForm.name || !studentForm.parent_id || !studentForm.campus || !studentForm.class_grade || !studentForm.ride_plan) {
                        notify('Please complete Student Name, Parent, Campus, Class, and Ride Plan.', 'error');
                        return;
                      }
                      const res = await apiRequest('/api/students', 'POST', studentForm);
                      onRefresh(res.data);
                      setShowAddStudent(false);
                      notify('Student enrolled!', 'success');
                    }}
                    className="w-full py-3 rounded-xl bg-emerald-600 text-white font-bold text-sm"
                  >
                    Complete Enrollment
                  </button>
                </div>
              )}

              {data.students.map((st) => (
                <div key={st.id} className="bg-white rounded-2xl p-4 border border-slate-200 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-extrabold text-sm text-slate-900">
                        {st.name} <span className="text-xs font-medium text-slate-500">({st.class_grade})</span>
                      </div>
                      <div className="text-xs text-slate-500">{st.campus}</div>
                    </div>
                    <ConfirmDeleteButton
                      compact
                      onConfirm={() => deleteEntity(`/api/students/${st.id}`, st.name)}
                    />
                  </div>
                  {st.medical_notes && st.medical_notes !== 'None' && (
                    <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold px-3 py-1.5 rounded-xl">
                      ⚕️ First-Aid / Medical: {st.medical_notes}
                    </div>
                  )}
                  <div className="text-xs text-slate-600 flex items-center justify-between pt-1 border-t border-slate-100">
                    <span>👪 {st.parent_name} • {st.route_code || 'Unassigned'}</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-emerald-800">PIN: {st.pickup_pin}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingStudentId(editingStudentId === st.id ? null : st.id);
                          setAdminStudentEdit({
                            pickup_pin: st.pickup_pin,
                            medical_notes: st.medical_notes || 'None',
                            authorized_guardian: st.authorized_guardian || st.parent_name || '',
                          });
                        }}
                        className="px-2 py-1 rounded-lg bg-slate-100 text-slate-700 font-bold text-[11px]"
                      >
                        Edit PIN / Medical
                      </button>
                    </div>
                  </div>
                  {editingStudentId === st.id && (
                    <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3 space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          maxLength={4}
                          placeholder="4-Digit Pickup PIN"
                          value={adminStudentEdit.pickup_pin}
                          onChange={(e) =>
                            setAdminStudentEdit((p) => ({ ...p, pickup_pin: e.target.value }))
                          }
                          className="px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-xs"
                        />
                        <input
                          type="text"
                          placeholder="Authorized Guardian"
                          value={adminStudentEdit.authorized_guardian}
                          onChange={(e) =>
                            setAdminStudentEdit((p) => ({
                              ...p,
                              authorized_guardian: e.target.value,
                            }))
                          }
                          className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                        />
                      </div>
                      <input
                        type="text"
                        placeholder="First-Aid / Medical Notes"
                        value={adminStudentEdit.medical_notes}
                        onChange={(e) =>
                          setAdminStudentEdit((p) => ({ ...p, medical_notes: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await apiRequest(`/api/students/${st.id}/status`, 'PATCH', adminStudentEdit);
                          onRefresh(res.data);
                          setEditingStudentId(null);
                          notify(`Updated PIN & Medical details for ${st.name}!`, 'success');
                        }}
                        className="w-full py-2 rounded-lg bg-emerald-600 text-white font-bold text-xs"
                      >
                        Save Student PIN & Medical Profile
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Parents */}
          {peopleSub === 'parents' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-sm text-slate-900">Parents & Guardians</h3>
                <button
                  type="button"
                  onClick={() => setShowAddParent(!showAddParent)}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white font-bold text-xs flex items-center gap-1"
                >
                  <Plus className="w-4 h-4" /> Add Parent
                </button>
              </div>

              {showAddParent && (
                <div className="bg-white rounded-2xl p-4 border-2 border-emerald-500 space-y-2.5">
                  <input
                    type="text"
                    placeholder="Parent / Guardian Name *"
                    value={parentForm.name}
                    onChange={(e) => setParentForm((p) => ({ ...p, name: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Phone"
                      value={parentForm.phone}
                      onChange={(e) => setParentForm((p) => ({ ...p, phone: e.target.value }))}
                      className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Home Address"
                      value={parentForm.address}
                      onChange={(e) => setParentForm((p) => ({ ...p, address: e.target.value }))}
                      className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!parentForm.name) return;
                      const res = await apiRequest('/api/parents', 'POST', parentForm);
                      onRefresh(res.data);
                      setParentForm({ name: '', phone: '', email: '', address: '' });
                      setShowAddParent(false);
                      notify('Parent added!', 'success');
                    }}
                    className="w-full py-3 rounded-xl bg-emerald-600 text-white font-bold text-sm"
                  >
                    + Save Parent
                  </button>
                </div>
              )}

              {data.parents.map((p) => (
                <div key={p.id} className="bg-white rounded-2xl p-4 border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-sm text-slate-900">{p.name}</div>
                      <div className="text-xs text-slate-500">{p.phone} • {p.address}</div>
                      <div className="text-xs text-slate-600 mt-1">
                        Parent Login PIN:{' '}
                        <button
                          type="button"
                          onClick={() => {
                            setEditingParentPinId(editingParentPinId === p.id ? null : p.id);
                            setParentPinVal(p.portal_pin || '4821');
                          }}
                          className="font-mono font-extrabold text-emerald-700 underline"
                        >
                          {p.portal_pin || '4821'}
                        </button>
                      </div>
                    </div>
                    <ConfirmDeleteButton
                      compact
                      onConfirm={() => deleteParentById(p.id, p.name)}
                    />
                  </div>
                  {editingParentPinId === p.id && (
                    <div className="flex gap-2 bg-emerald-50 p-2.5 rounded-xl border border-emerald-200">
                      <input
                        type="text"
                        maxLength={6}
                        value={parentPinVal}
                        onChange={(e) => setParentPinVal(e.target.value)}
                        placeholder="New Parent Login PIN"
                        className="flex-1 px-3 py-1.5 rounded-lg border border-emerald-300 bg-white font-mono text-xs"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await apiRequest(`/api/parents/${p.id}`, 'PATCH', {
                            portal_pin: parentPinVal,
                          });
                          onRefresh(res.data);
                          setEditingParentPinId(null);
                          notify(`Updated Parent Login PIN for ${p.name}!`, 'success');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold text-xs"
                      >
                        Save PIN
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          TAB 5: FINANCE (₦) & CUSTOMER CARE
      ===================================================================== */}
      {mainTab === 'finance' && (
        <div className="space-y-4">
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {[
              { id: 'billing', label: 'Billing & Fees (₦)' },
              { id: 'pnl', label: 'Financial P&L' },
              { id: 'support', label: `Helpdesk (${data.tickets.length})` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setFinSub(t.id as typeof finSub)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap ${
                  finSub === t.id
                    ? 'bg-emerald-700 text-white'
                    : 'bg-white text-slate-600 border border-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {finSub === 'billing' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-sm text-slate-900">Student Fee Invoices</h3>
                <button
                  type="button"
                  onClick={() => setShowAddInvoice(!showAddInvoice)}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white font-bold text-xs flex items-center gap-1"
                >
                  <Plus className="w-4 h-4" /> Issue Invoice
                </button>
              </div>

              {showAddInvoice && (
                <div className="bg-white rounded-2xl p-4 border-2 border-emerald-500 space-y-3">
                  <SmartOptionSelect
                    required
                    label="Select Student"
                    placeholder="-- Choose Student --"
                    value={invForm.student_id}
                    onChange={(val) => setInvForm((p) => ({ ...p, student_id: val }))}
                    options={data.students.map((s) => ({
                      value: String(s.id),
                      label: s.name,
                      sublabel: `Parent: ${s.parent_name}`,
                    }))}
                  />
                  <SmartOptionSelect
                    required
                    label="Term / Cycle"
                    placeholder="-- Choose Term --"
                    value={invForm.term_label}
                    onChange={(val) => setInvForm((p) => ({ ...p, term_label: val }))}
                    options={[
                      { value: '1st Term 2026/2027', label: '1st Term 2026/2027' },
                      { value: '2nd Term 2026/2027', label: '2nd Term 2026/2027' },
                      { value: '3rd Term 2026/2027', label: '3rd Term 2026/2027' },
                    ]}
                  />
                  <SmartOptionSelect
                    required
                    label="Fee Zone"
                    placeholder="-- Choose Fee Zone --"
                    value={invForm.fee_zone}
                    onChange={(val) => setInvForm((p) => ({ ...p, fee_zone: val }))}
                    allowAdd
                    addButtonLabel="+ Add Fee Zone"
                    onAddOption={createCustomOption('fee_zone')}
                    onDeleteOption={deleteCustomOption('fee_zone')}
                    options={(data.options.fee_zone || []).map((fz) => ({ value: fz, label: fz }))}
                  />
                  <SmartOptionSelect
                    required
                    label="Ride Plan"
                    placeholder="-- Choose Ride Plan --"
                    value={invForm.ride_plan}
                    onChange={(val) => setInvForm((p) => ({ ...p, ride_plan: val }))}
                    options={(data.options.ride_plan || []).map((rp) => ({ value: rp, label: rp }))}
                  />
                  <input
                    type="number"
                    placeholder="Amount in Naira (₦)"
                    value={invForm.amount_ngn}
                    onChange={(e) => setInvForm((p) => ({ ...p, amount_ngn: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      if (!invForm.student_id || !invForm.term_label || !invForm.fee_zone || !invForm.ride_plan || !invForm.amount_ngn) {
                        notify('Please complete all invoice fields.', 'error');
                        return;
                      }
                      const res = await apiRequest('/api/invoices', 'POST', invForm);
                      onRefresh(res.data);
                      setShowAddInvoice(false);
                      notify('Invoice issued!', 'success');
                    }}
                    className="w-full py-3 rounded-xl bg-emerald-600 text-white font-bold text-sm"
                  >
                    Generate Naira Invoice
                  </button>
                </div>
              )}

              {data.invoices.map((inv) => {
                const bal = Math.max(0, inv.amount_ngn - inv.paid_ngn);
                return (
                  <div key={inv.id} className="bg-white rounded-2xl p-4 border border-slate-200 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-mono font-bold text-slate-500">{inv.invoice_no}</span>
                        <h4 className="font-bold text-sm text-slate-900">{inv.student_name}</h4>
                        <p className="text-xs text-slate-500">{inv.parent_name} • {inv.status}</p>
                      </div>
                      <ConfirmDeleteButton
                        compact
                        onConfirm={() => deleteEntity(`/api/invoices/${inv.id}`, inv.invoice_no)}
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-100">
                      <span>
                        Paid: <strong>{formatNaira(inv.paid_ngn)}</strong> / {formatNaira(inv.amount_ngn)}
                      </span>
                      {bal > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setPayingInvoiceId(payingInvoiceId === inv.id ? null : inv.id);
                            setPayForm({ pay_amount_ngn: String(bal), payment_method: '', payment_ref: '' });
                          }}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold"
                        >
                          Record Payment
                        </button>
                      )}
                    </div>

                    {payingInvoiceId === inv.id && (
                      <div className="bg-slate-50 p-3 rounded-xl space-y-2 mt-2">
                        <SmartOptionSelect
                          compact
                          required
                          label="Payment Channel"
                          placeholder="-- Choose Payment Method --"
                          value={payForm.payment_method}
                          onChange={(val) => setPayForm((p) => ({ ...p, payment_method: val }))}
                          allowAdd
                          addButtonLabel="+ Add Payment Channel"
                          onAddOption={createCustomOption('payment_method')}
                          onDeleteOption={deleteCustomOption('payment_method')}
                          options={(data.options.payment_method || []).map((pm) => ({ value: pm, label: pm }))}
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            if (!payForm.payment_method) {
                              notify('Choose Payment Channel first.', 'error');
                              return;
                            }
                            const res = await apiRequest(`/api/invoices/${inv.id}/pay`, 'POST', payForm);
                            onRefresh(res.data);
                            setPayingInvoiceId(null);
                            notify('Payment recorded!', 'success');
                          }}
                          className="w-full py-2 rounded-lg bg-emerald-600 text-white font-bold text-xs"
                        >
                          Confirm {formatNaira(Number(payForm.pay_amount_ngn))}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {finSub === 'pnl' && (
            <div className="space-y-4">
              <div className="bg-white rounded-2xl p-4 border border-slate-200 space-y-2 text-xs">
                <h3 className="font-extrabold text-sm text-slate-900 mb-2">Operating P&L Summary</h3>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span>Collected Bus Fees</span>
                  <strong className="text-emerald-700">+{formatNaira(totalCollected)}</strong>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span>Fleet Energy (CNG / EV / Fuel)</span>
                  <strong className="text-rose-600">-{formatNaira(totalEnergySpend)}</strong>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span>Workshop Repairs</span>
                  <strong className="text-rose-600">-{formatNaira(totalMaintSpend)}</strong>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span>Operating Expenses</span>
                  <strong className="text-rose-600">-{formatNaira(totalManualExp)}</strong>
                </div>
                <div className="flex justify-between pt-2 text-sm font-extrabold">
                  <span>Net Surplus</span>
                  <span className="text-emerald-700">{formatNaira(netOperatingBalance)}</span>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm text-slate-900">Expenses</h3>
                <button
                  type="button"
                  onClick={() => setShowAddExpense(!showAddExpense)}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white font-bold text-xs flex items-center gap-1"
                >
                  <Plus className="w-4 h-4" /> Log Expense
                </button>
              </div>

              {showAddExpense && (
                <div className="bg-white rounded-2xl p-4 border-2 border-emerald-500 space-y-3">
                  <SmartOptionSelect
                    required
                    label="Expense Category"
                    placeholder="-- Choose Expense Category --"
                    value={expForm.category}
                    onChange={(val) => setExpForm((p) => ({ ...p, category: val }))}
                    allowAdd
                    addButtonLabel="+ Add Expense Category"
                    onAddOption={createCustomOption('expense_category')}
                    onDeleteOption={deleteCustomOption('expense_category')}
                    options={(data.options.expense_category || []).map((c) => ({ value: c, label: c }))}
                  />
                  <input
                    type="text"
                    placeholder="Description"
                    value={expForm.description}
                    onChange={(e) => setExpForm((p) => ({ ...p, description: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                  <input
                    type="number"
                    placeholder="Amount (₦)"
                    value={expForm.amount_ngn}
                    onChange={(e) => setExpForm((p) => ({ ...p, amount_ngn: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      if (!expForm.category || !expForm.description || !expForm.amount_ngn) return;
                      const res = await apiRequest('/api/expenses', 'POST', expForm);
                      onRefresh(res.data);
                      setShowAddExpense(false);
                      notify('Expense logged!', 'success');
                    }}
                    className="w-full py-3 rounded-xl bg-emerald-600 text-white font-bold text-sm"
                  >
                    Save Expense
                  </button>
                </div>
              )}

              {data.expenses.map((ex) => (
                <div key={ex.id} className="bg-white rounded-2xl p-3.5 border border-slate-200 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-xs text-slate-900">{ex.category}</div>
                    <div className="text-xs text-slate-600">{ex.description}</div>
                    <div className="text-xs font-extrabold text-rose-700 mt-0.5">{formatNaira(ex.amount_ngn)}</div>
                  </div>
                  <ConfirmDeleteButton
                    compact
                    onConfirm={() => deleteEntity(`/api/expenses/${ex.id}`, 'expense')}
                  />
                </div>
              ))}
            </div>
          )}

          {finSub === 'support' && (
            <div className="space-y-3">
              <h3 className="font-extrabold text-sm text-slate-900">Parent Helpdesk Tickets</h3>
              {data.tickets.map((tk) => (
                <div key={tk.id} className="bg-white rounded-2xl p-4 border border-slate-200 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-bold text-emerald-700">{tk.category} • {tk.status}</span>
                      <h4 className="font-bold text-sm text-slate-900">{tk.subject}</h4>
                      <p className="text-xs text-slate-500">{tk.parent_name}</p>
                    </div>
                    <ConfirmDeleteButton
                      compact
                      onConfirm={() => deleteEntity(`/api/tickets/${tk.id}`, 'ticket')}
                    />
                  </div>
                  <div className="space-y-2 bg-slate-50 rounded-xl p-3">
                    {tk.replies.map((rep) => (
                      <div key={rep.id} className="text-xs bg-white p-2 rounded-lg border border-slate-200">
                        <strong>{rep.sender_name}:</strong> {rep.message}
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Reply..."
                      value={replyTextMap[tk.id] || ''}
                      onChange={(e) => setReplyTextMap((p) => ({ ...p, [tk.id]: e.target.value }))}
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        const msg = replyTextMap[tk.id];
                        if (!msg?.trim()) return;
                        const res = await apiRequest(`/api/tickets/${tk.id}/reply`, 'POST', {
                          sender_role: 'Admin',
                          sender_name: 'MMA Customer Care',
                          message: msg,
                        });
                        onRefresh(res.data);
                        setReplyTextMap((p) => ({ ...p, [tk.id]: '' }));
                        notify('Reply sent!', 'success');
                      }}
                      className="px-3 py-2 rounded-xl bg-emerald-600 text-white font-bold text-xs"
                    >
                      Reply
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Thumb-Friendly Mobile 6-Tab Bottom Bar (includes Quick +/- Console!) */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-1.5 py-1.5">
        <div className="max-w-xl mx-auto grid grid-cols-6 gap-1">
          {[
            { id: 'overview', label: 'Overview', icon: LayoutDashboard },
            { id: 'manage', label: 'Add/Del', icon: SlidersHorizontal },
            { id: 'map', label: 'Map', icon: MapPin },
            { id: 'fleet', label: 'Fleet/HQ', icon: BusIcon },
            { id: 'people', label: 'Crew', icon: Users },
            { id: 'finance', label: 'Finance', icon: Wallet },
          ].map((nav) => {
            const Icon = nav.icon;
            const active = mainTab === nav.id;
            return (
              <button
                key={nav.id}
                type="button"
                onClick={() => setMainTab(nav.id as typeof mainTab)}
                className={`flex flex-col items-center justify-center py-1.5 rounded-xl transition-all ${
                  active ? 'text-emerald-700 bg-emerald-50 font-bold' : 'text-slate-500 font-medium'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-[10px] mt-0.5">{nav.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
