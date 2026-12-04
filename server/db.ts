import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const dataDir = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'mma_schoolbus.db');
export const db = new Database(dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initDb() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS custom_options (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category TEXT NOT NULL,
      value TEXT NOT NULL,
      UNIQUE(category, value)
    );

    CREATE TABLE IF NOT EXISTS admin_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      display_name TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS safety_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      label TEXT NOT NULL,
      category TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS buses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      plate_number TEXT NOT NULL,
      model TEXT NOT NULL,
      capacity INTEGER NOT NULL DEFAULT 30,
      energy_type TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Active',
      odometer_km INTEGER NOT NULL DEFAULT 0,
      cctv_status TEXT NOT NULL DEFAULT 'Operational',
      insurance_expiry TEXT NOT NULL,
      roadworthiness_expiry TEXT NOT NULL,
      next_service_km INTEGER NOT NULL DEFAULT 50000
    );

    CREATE TABLE IF NOT EXISTS energy_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      bus_id INTEGER NOT NULL,
      log_date TEXT NOT NULL,
      energy_type TEXT NOT NULL,
      quantity REAL NOT NULL,
      unit_label TEXT NOT NULL,
      cost_ngn REAL NOT NULL,
      odometer_km INTEGER NOT NULL,
      km_covered REAL NOT NULL DEFAULT 120,
      station TEXT NOT NULL,
      FOREIGN KEY(bus_id) REFERENCES buses(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS staff (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      phone TEXT NOT NULL,
      recruiting_agency TEXT NOT NULL,
      license_no TEXT NOT NULL,
      license_expiry TEXT NOT NULL,
      lasdri_status TEXT NOT NULL DEFAULT 'Certified',
      vetting_status TEXT NOT NULL DEFAULT 'Verified',
      base_salary_ngn REAL NOT NULL DEFAULT 120000,
      safety_score INTEGER NOT NULL DEFAULT 96,
      bonus_eligible INTEGER NOT NULL DEFAULT 1,
      trips_completed INTEGER NOT NULL DEFAULT 0,
      incidents_count INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS routes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      campus TEXT NOT NULL,
      bus_id INTEGER,
      driver_id INTEGER,
      matron_id INTEGER,
      am_start TEXT NOT NULL,
      pm_start TEXT NOT NULL,
      traffic_buffer_mins INTEGER NOT NULL DEFAULT 15,
      active_delay_mins INTEGER NOT NULL DEFAULT 0,
      distance_km REAL NOT NULL DEFAULT 14,
      trip_status TEXT NOT NULL DEFAULT 'Idle',
      current_stop_order INTEGER NOT NULL DEFAULT 0,
      live_lat REAL NOT NULL DEFAULT 6.5774,
      live_lng REAL NOT NULL DEFAULT 3.3212,
      last_updated TEXT NOT NULL DEFAULT '',
      FOREIGN KEY(bus_id) REFERENCES buses(id) ON DELETE SET NULL,
      FOREIGN KEY(driver_id) REFERENCES staff(id) ON DELETE SET NULL,
      FOREIGN KEY(matron_id) REFERENCES staff(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS route_stops (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      route_id INTEGER NOT NULL,
      stop_order INTEGER NOT NULL,
      name TEXT NOT NULL,
      landmark TEXT NOT NULL,
      am_time TEXT NOT NULL,
      pm_time TEXT NOT NULL,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      FOREIGN KEY(route_id) REFERENCES routes(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS parents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS students (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      campus TEXT NOT NULL,
      class_grade TEXT NOT NULL,
      parent_id INTEGER NOT NULL,
      route_id INTEGER,
      stop_id INTEGER,
      ride_plan TEXT NOT NULL,
      medical_notes TEXT NOT NULL DEFAULT 'None',
      pickup_pin TEXT NOT NULL DEFAULT '4821',
      boarding_status TEXT NOT NULL DEFAULT 'Waiting',
      last_status_time TEXT NOT NULL DEFAULT '06:30 AM',
      authorized_guardian TEXT NOT NULL DEFAULT '',
      FOREIGN KEY(parent_id) REFERENCES parents(id) ON DELETE CASCADE,
      FOREIGN KEY(route_id) REFERENCES routes(id) ON DELETE SET NULL,
      FOREIGN KEY(stop_id) REFERENCES route_stops(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS invoices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_no TEXT NOT NULL UNIQUE,
      student_id INTEGER NOT NULL,
      parent_id INTEGER NOT NULL,
      term_label TEXT NOT NULL,
      fee_zone TEXT NOT NULL,
      ride_plan TEXT NOT NULL,
      amount_ngn REAL NOT NULL,
      paid_ngn REAL NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'Unpaid',
      payment_method TEXT NOT NULL DEFAULT '',
      payment_ref TEXT NOT NULL DEFAULT '',
      due_date TEXT NOT NULL,
      paid_at TEXT NOT NULL DEFAULT '',
      FOREIGN KEY(student_id) REFERENCES students(id) ON DELETE CASCADE,
      FOREIGN KEY(parent_id) REFERENCES parents(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      expense_date TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      amount_ngn REAL NOT NULL,
      route_id INTEGER,
      bus_id INTEGER,
      source_type TEXT NOT NULL DEFAULT 'Manual'
    );

    CREATE TABLE IF NOT EXISTS pretrip_inspections (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      bus_id INTEGER NOT NULL,
      driver_id INTEGER NOT NULL,
      inspection_date TEXT NOT NULL,
      session TEXT NOT NULL,
      brakes_ok INTEGER NOT NULL DEFAULT 1,
      tyres_ok INTEGER NOT NULL DEFAULT 1,
      lights_ok INTEGER NOT NULL DEFAULT 1,
      doors_ok INTEGER NOT NULL DEFAULT 1,
      extinguisher_ok INTEGER NOT NULL DEFAULT 1,
      first_aid_ok INTEGER NOT NULL DEFAULT 1,
      cctv_ok INTEGER NOT NULL DEFAULT 1,
      ac_ok INTEGER NOT NULL DEFAULT 1,
      overall_passed INTEGER NOT NULL DEFAULT 1,
      defect_notes TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS safety_incidents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      created_at TEXT NOT NULL,
      bus_id INTEGER,
      route_id INTEGER,
      driver_id INTEGER,
      incident_type TEXT NOT NULL,
      severity TEXT NOT NULL,
      description TEXT NOT NULL,
      lat REAL NOT NULL DEFAULT 6.5665,
      lng REAL NOT NULL DEFAULT 3.3315,
      standby_bus_id INTEGER,
      status TEXT NOT NULL DEFAULT 'Active SOS',
      resolution_notes TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS partner_workshops (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      specialty TEXT NOT NULL,
      contact_person TEXT NOT NULL,
      phone TEXT NOT NULL,
      location TEXT NOT NULL,
      sla_hours INTEGER NOT NULL DEFAULT 24
    );

    CREATE TABLE IF NOT EXISTS work_orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      bus_id INTEGER NOT NULL,
      workshop_id INTEGER,
      created_at TEXT NOT NULL,
      issue_title TEXT NOT NULL,
      category TEXT NOT NULL,
      parts_cost_ngn REAL NOT NULL DEFAULT 0,
      labor_cost_ngn REAL NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'Reported',
      completed_at TEXT NOT NULL DEFAULT '',
      FOREIGN KEY(bus_id) REFERENCES buses(id) ON DELETE CASCADE,
      FOREIGN KEY(workshop_id) REFERENCES partner_workshops(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS broadcasts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      created_at TEXT NOT NULL,
      route_id INTEGER,
      urgency TEXT NOT NULL DEFAULT 'Info',
      message TEXT NOT NULL,
      sender TEXT NOT NULL DEFAULT 'MMA Dispatch'
    );

    CREATE TABLE IF NOT EXISTS support_tickets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      created_at TEXT NOT NULL,
      parent_id INTEGER NOT NULL,
      student_id INTEGER,
      category TEXT NOT NULL,
      subject TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Open',
      rating INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY(parent_id) REFERENCES parents(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS ticket_replies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ticket_id INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      sender_role TEXT NOT NULL,
      sender_name TEXT NOT NULL,
      message TEXT NOT NULL,
      FOREIGN KEY(ticket_id) REFERENCES support_tickets(id) ON DELETE CASCADE
    );
  `);

  // Ensure safety_category option list exists even on existing DBs
  const safetyCategoryCount = db
    .prepare("SELECT COUNT(*) as cnt FROM custom_options WHERE category = 'safety_category'")
    .get() as { cnt: number };
  if (safetyCategoryCount.cnt === 0) {
    const insCat = db.prepare('INSERT OR IGNORE INTO custom_options (category, value) VALUES (?, ?)');
    [
      'First-Aid & Medical Kit',
      'Emergency & Fire Gear',
      'Security & Cabin CCTV',
      'Mechanical & Brakes',
      'Cabin Comfort & Doors',
    ].forEach((v) => insCat.run('safety_category', v));
  }

  // Ensure First-Aid & Safety Checklist items are seeded if empty
  const existingSafetyItems = db.prepare('SELECT COUNT(*) as cnt FROM safety_items').get() as { cnt: number };
  if (existingSafetyItems.cnt === 0) {
    const insSafe = db.prepare('INSERT INTO safety_items (label, category) VALUES (?, ?)');
    insSafe.run('First-Aid Box Stocked (Bandages, Antiseptic, Gloves)', 'First-Aid & Medical Kit');
    insSafe.run('Pediatric Asthma Spacer & Emergency Allergy Card Onboard', 'First-Aid & Medical Kit');
    insSafe.run('Fire Extinguisher Pressure Gauge in Green', 'Emergency & Fire Gear');
    insSafe.run('Reflective Warning Triangles & Crew Safety Vest', 'Emergency & Fire Gear');
    insSafe.run('Dual Cabin + Dash CCTV Recording Green', 'Security & Cabin CCTV');
    insSafe.run('Service & Parking Brakes Firm', 'Mechanical & Brakes');
    insSafe.run('All Tyres & Spare Pressure / Tread OK', 'Mechanical & Brakes');
    insSafe.run('Headlights, Brake Lights & Hazard Pointers', 'Mechanical & Brakes');
    insSafe.run('Passenger Door & Child Safety Locks', 'Cabin Comfort & Doors');
    insSafe.run('Cabin Air Conditioning / Ventilation Working', 'Cabin Comfort & Doors');
  }

  // Ensure Admin Login user exists
  const adminCount = db.prepare('SELECT COUNT(*) as cnt FROM admin_users').get() as { cnt: number };
  if (adminCount.cnt === 0) {
    db.prepare('INSERT INTO admin_users (username, password, display_name) VALUES (?, ?, ?)').run(
      'admin',
      'mma2026',
      'MMA Command Admin'
    );
  }

  // Safe migration for staff_pin on staff table
  const staffCols = db.prepare('PRAGMA table_info(staff)').all() as { name: string }[];
  if (!staffCols.some((c) => c.name === 'staff_pin')) {
    db.exec("ALTER TABLE staff ADD COLUMN staff_pin TEXT NOT NULL DEFAULT '1001'");
    const allStaff = db.prepare('SELECT id FROM staff ORDER BY id ASC').all() as { id: number }[];
    const updPin = db.prepare('UPDATE staff SET staff_pin = ? WHERE id = ?');
    allStaff.forEach((s, idx) => updPin.run(String(1001 + idx), s.id));
  }

  // Safe migration for portal_pin on parents table
  const parentCols = db.prepare('PRAGMA table_info(parents)').all() as { name: string }[];
  if (!parentCols.some((c) => c.name === 'portal_pin')) {
    db.exec("ALTER TABLE parents ADD COLUMN portal_pin TEXT NOT NULL DEFAULT '4821'");
    const defaultPins: Record<number, string> = { 1: '4821', 2: '7734', 3: '5590', 4: '3108', 5: '9240' };
    const allParents = db.prepare('SELECT id FROM parents ORDER BY id ASC').all() as { id: number }[];
    const updParentPin = db.prepare('UPDATE parents SET portal_pin = ? WHERE id = ?');
    allParents.forEach((p, idx) => {
      updParentPin.run(defaultPins[p.id] || String(4100 + idx), p.id);
    });
  }

  const existingBuses = db.prepare('SELECT COUNT(*) as cnt FROM buses').get() as { cnt: number };
  const existingStaff = db.prepare('SELECT COUNT(*) as cnt FROM staff').get() as { cnt: number };
  const existingOpts = db.prepare('SELECT COUNT(*) as cnt FROM custom_options').get() as { cnt: number };
  if (existingBuses.cnt > 0 || existingStaff.cnt > 0 || existingOpts.cnt > 10) return;

  seedInitialData();
}

export function seedInitialData() {
  const seedOptions: Record<string, string[]> = {
    energy_type: [
      'CNG (Compressed Natural Gas)',
      'Electric (EV)',
      'Petrol (Fuel / PMS)',
      'Diesel (AGO)',
      'Hybrid (CNG + Fuel)',
    ],
    vehicle_model: [
      'Toyota Coaster (30-Seater Bus)',
      'Mitsubishi Rosa (28-Seater Bus)',
      'Yutong Electric Mini-Bus (28-Seater)',
      'Toyota Hiace (18-Seater Shuttle)',
      'Nissan Urvan (18-Seater Bus)',
      'Toyota Sienna (7-Seater Executive Car)',
    ],
    campus: [
      'MMA Nursery & Primary School (Ikeja)',
      'MMA Secondary School (Airport Complex)',
    ],
    staff_role: ['Driver', 'Bus Matron', 'Relief / Standby Driver'],
    recruiting_agency: [
      'Workforce Fleet Staffing NG',
      'Lagos DrivePro Recruiters',
      'PrimeDrivers Logistics HR',
      'Direct Vetted Referral',
    ],
    station: [
      'NIPCO CNG Mother Station - Ikeja',
      'MMA EV Fast-Charge Depot - Airport Rd',
      'NNPC Mega Station - Maryland',
      'TotalEnergies - Mobolaji Bank Anthony',
      'Bovas Service Station - Ogba',
    ],
    class_grade: [
      'Nursery 1', 'Nursery 2',
      'Primary 1', 'Primary 2', 'Primary 3', 'Primary 4', 'Primary 5', 'Primary 6',
      'JSS 1', 'JSS 2', 'JSS 3',
      'SS 1', 'SS 2', 'SS 3',
    ],
    fee_zone: [
      'Zone 1 - Near Airport Corridor (₦125,000 / Term)',
      'Zone 2 - Mid Ikeja / Maryland (₦165,000 / Term)',
      'Zone 3 - Extended Ogba / Surulere (₦210,000 / Term)',
      'Monthly Flexible Plan (₦62,000 / Month)',
    ],
    ride_plan: [
      'Two-Way (AM Pickup & PM Drop-off)',
      'Morning Pickup Only (AM)',
      'Afternoon Drop-off Only (PM)',
    ],
    payment_method: [
      'Bank Transfer (NIP)',
      'Online Card (Paystack / Flutterwave)',
      'POS Terminal at School',
      'Direct Corporate Airline Staff Deduction',
    ],
    expense_category: [
      'Driver & Matron Monthly Payroll',
      'CNG / EV / Fuel Energy Refill',
      'Partner Workshop Maintenance & Parts',
      'Insurance, Hackney & LASDRI Permits',
      'Recruiting Firm Placement Fee',
      'First-Aid, CCTV & Safety Gear',
    ],
    incident_type: [
      'Mechanical Breakdown',
      'Heavy Airport Road Traffic Gridlock',
      'Tyre Puncture / Pressure Alert',
      'Minor Road Incident',
      'Student First-Aid / Medical Alert',
      'Road Diversion / Security Check',
    ],
    support_category: [
      'Live Bus ETA / Delay Inquiry',
      'Change of Bus Stop Request',
      'Lost Item on School Bus',
      'Term Fee / Receipt Clarification',
      'Driver or Bus Matron Feedback',
    ],
    workshop_specialty: [
      'CNG Conversion & Gas Injector Tuning',
      'Electric Vehicle (EV) Battery & Motor HQ',
      'Toyota / Mitsubishi Heavy Bus Mechanical',
      'Auto AC, Cabin CCTV & Electrical',
      'Tyres, Suspension & Brake Alignment',
    ],
    safety_category: [
      'First-Aid & Medical Kit',
      'Emergency & Fire Gear',
      'Security & Cabin CCTV',
      'Mechanical & Brakes',
      'Cabin Comfort & Doors',
    ],
  };

  const insertOpt = db.prepare('INSERT OR IGNORE INTO custom_options (category, value) VALUES (?, ?)');
  for (const [cat, vals] of Object.entries(seedOptions)) {
    for (const v of vals) {
      insertOpt.run(cat, v);
    }
  }

  const insertBus = db.prepare(`
    INSERT INTO buses (code, plate_number, model, capacity, energy_type, status, odometer_km, cctv_status, insurance_expiry, roadworthiness_expiry, next_service_km)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertBus.run('MMA-BUS-01', 'LND-401-XK', 'Toyota Coaster (30-Seater Bus)', 30, 'CNG (Compressed Natural Gas)', 'On Trip', 42850, 'Operational', '2027-05-15', '2027-03-10', 45000);
  insertBus.run('MMA-BUS-02', 'IKJ-882-ZE', 'Yutong Electric Mini-Bus (28-Seater)', 28, 'Electric (EV)', 'Active', 18420, 'Operational', '2027-08-20', '2027-08-20', 25000);
  insertBus.run('MMA-BUS-03', 'MUS-219-YB', 'Mitsubishi Rosa (28-Seater Bus)', 28, 'CNG (Compressed Natural Gas)', 'Active', 56100, 'Operational', '2027-02-28', '2027-01-18', 60000);
  insertBus.run('MMA-BUS-04', 'KJA-734-FA', 'Toyota Hiace (18-Seater Shuttle)', 18, 'Petrol (Fuel / PMS)', 'Active', 68900, 'Operational', '2027-04-01', '2027-02-12', 70000);
  insertBus.run('MMA-BUS-05', 'APP-109-RS', 'Toyota Sienna (7-Seater Executive Car)', 7, 'Petrol (Fuel / PMS)', 'Standby Rescue', 34200, 'Operational', '2027-07-14', '2027-06-30', 40000);

  const insertStaff = db.prepare(`
    INSERT INTO staff (name, role, phone, recruiting_agency, license_no, license_expiry, lasdri_status, vetting_status, base_salary_ngn, safety_score, bonus_eligible, trips_completed, incidents_count)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertStaff.run('Mr. Emeka Okafor', 'Driver', '0803-412-8891', 'Workforce Fleet Staffing NG', 'FKJ-99281-AA2', '2028-04-12', 'LASDRI Certified', 'Verified', 145000, 98, 1, 84, 0);
  insertStaff.run('Mr. Ebuka Nwosu', 'Driver', '0806-731-2045', 'Lagos DrivePro Recruiters', 'IKJ-44109-BB7', '2027-11-30', 'LASDRI Certified', 'Verified', 145000, 96, 1, 79, 0);
  insertStaff.run('Mr. Tunde Bakare', 'Driver', '0802-558-1930', 'PrimeDrivers Logistics HR', 'LND-77310-CC4', '2027-09-18', 'LASDRI Certified', 'Verified', 140000, 93, 1, 76, 0);
  insertStaff.run('Mrs. Funke Adeyemi', 'Bus Matron', '0805-219-6634', 'Workforce Fleet Staffing NG', 'N/A - Matron ID', '2028-12-31', 'First-Aid Certified', 'Verified', 95000, 99, 1, 84, 0);
}
