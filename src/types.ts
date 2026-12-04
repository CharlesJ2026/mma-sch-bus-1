export interface Bus {
  id: number;
  code: string;
  plate_number: string;
  model: string;
  capacity: number;
  energy_type: string;
  status: string;
  odometer_km: number;
  cctv_status: string;
  insurance_expiry: string;
  roadworthiness_expiry: string;
  next_service_km: number;
}

export interface EnergyLog {
  id: number;
  bus_id: number;
  bus_code?: string;
  plate_number?: string;
  log_date: string;
  energy_type: string;
  quantity: number;
  unit_label: string;
  cost_ngn: number;
  odometer_km: number;
  km_covered: number;
  station: string;
}

export interface StaffMember {
  id: number;
  name: string;
  role: string;
  phone: string;
  recruiting_agency: string;
  license_no: string;
  license_expiry: string;
  lasdri_status: string;
  vetting_status: string;
  base_salary_ngn: number;
  safety_score: number;
  bonus_eligible: number;
  trips_completed: number;
  incidents_count: number;
  staff_pin?: string;
}

export interface RouteStop {
  id: number;
  route_id: number;
  stop_order: number;
  name: string;
  landmark: string;
  am_time: string;
  pm_time: string;
  lat: number;
  lng: number;
}

export interface RouteItem {
  id: number;
  code: string;
  name: string;
  campus: string;
  bus_id: number | null;
  bus_code?: string;
  bus_plate?: string;
  bus_capacity?: number;
  bus_energy?: string;
  driver_id: number | null;
  driver_name?: string;
  driver_phone?: string;
  matron_id: number | null;
  matron_name?: string;
  matron_phone?: string;
  am_start: string;
  pm_start: string;
  traffic_buffer_mins: number;
  active_delay_mins: number;
  distance_km: number;
  trip_status: string;
  current_stop_order: number;
  live_lat: number;
  live_lng: number;
  last_updated: string;
  stops: RouteStop[];
  student_count: number;
}

export interface ParentItem {
  id: number;
  name: string;
  phone: string;
  email: string;
  address: string;
  portal_pin?: string;
}

export interface AuthSession {
  role: 'admin' | 'driver' | 'parent';
  id: number;
  name: string;
  subrole?: string;
}

export interface StudentItem {
  id: number;
  name: string;
  campus: string;
  class_grade: string;
  parent_id: number;
  parent_name?: string;
  parent_phone?: string;
  route_id: number | null;
  route_code?: string;
  route_name?: string;
  stop_id: number | null;
  stop_name?: string;
  stop_am_time?: string;
  stop_pm_time?: string;
  ride_plan: string;
  medical_notes: string;
  pickup_pin: string;
  boarding_status: string;
  last_status_time: string;
  authorized_guardian: string;
}

export interface InvoiceItem {
  id: number;
  invoice_no: string;
  student_id: number;
  student_name?: string;
  campus?: string;
  parent_id: number;
  parent_name?: string;
  parent_phone?: string;
  term_label: string;
  fee_zone: string;
  ride_plan: string;
  amount_ngn: number;
  paid_ngn: number;
  status: string;
  payment_method: string;
  payment_ref: string;
  due_date: string;
  paid_at: string;
}

export interface ExpenseItem {
  id: number;
  expense_date: string;
  category: string;
  description: string;
  amount_ngn: number;
  route_id: number | null;
  bus_id: number | null;
  source_type: string;
}

export interface PreTripInspection {
  id: number;
  bus_id: number;
  bus_code?: string;
  driver_id: number;
  driver_name?: string;
  inspection_date: string;
  session: string;
  brakes_ok: number;
  tyres_ok: number;
  lights_ok: number;
  doors_ok: number;
  extinguisher_ok: number;
  first_aid_ok: number;
  cctv_ok: number;
  ac_ok: number;
  overall_passed: number;
  defect_notes: string;
}

export interface SafetyIncident {
  id: number;
  created_at: string;
  bus_id: number | null;
  bus_code?: string;
  bus_plate?: string;
  standby_bus_id: number | null;
  standby_bus_code?: string;
  route_id: number | null;
  route_code?: string;
  route_name?: string;
  driver_id: number | null;
  driver_name?: string;
  driver_phone?: string;
  incident_type: string;
  severity: string;
  description: string;
  lat: number;
  lng: number;
  status: string;
  resolution_notes: string;
}

export interface PartnerWorkshop {
  id: number;
  name: string;
  specialty: string;
  contact_person: string;
  phone: string;
  location: string;
  sla_hours: number;
}

export interface WorkOrder {
  id: number;
  bus_id: number;
  bus_code?: string;
  bus_plate?: string;
  workshop_id: number | null;
  workshop_name?: string;
  created_at: string;
  issue_title: string;
  category: string;
  parts_cost_ngn: number;
  labor_cost_ngn: number;
  status: string;
  completed_at: string;
}

export interface BroadcastItem {
  id: number;
  created_at: string;
  route_id: number | null;
  route_code?: string;
  route_name?: string;
  urgency: string;
  message: string;
  sender: string;
}

export interface TicketReply {
  id: number;
  ticket_id: number;
  created_at: string;
  sender_role: string;
  sender_name: string;
  message: string;
}

export interface SupportTicket {
  id: number;
  created_at: string;
  parent_id: number;
  parent_name?: string;
  parent_phone?: string;
  student_id: number | null;
  student_name?: string;
  category: string;
  subject: string;
  status: string;
  rating: number;
  replies: TicketReply[];
}

export interface SafetyChecklistItem {
  id: number;
  label: string;
  category: string;
}

export interface AppData {
  options: Record<string, string[]>;
  safetyItems: SafetyChecklistItem[];
  buses: Bus[];
  energyLogs: EnergyLog[];
  staff: StaffMember[];
  routes: RouteItem[];
  parents: ParentItem[];
  students: StudentItem[];
  invoices: InvoiceItem[];
  expenses: ExpenseItem[];
  inspections: PreTripInspection[];
  incidents: SafetyIncident[];
  workshops: PartnerWorkshop[];
  workOrders: WorkOrder[];
  broadcasts: BroadcastItem[];
  tickets: SupportTicket[];
}
