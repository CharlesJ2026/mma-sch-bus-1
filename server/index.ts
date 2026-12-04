import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import { db, initDb } from './db.js';

initDb();

// Ensure Car models are also available in vehicle_model options on existing DBs
db.prepare("INSERT OR IGNORE INTO custom_options (category, value) VALUES ('vehicle_model', 'Toyota Sienna (7-Seater Car)')").run();
db.prepare("INSERT OR IGNORE INTO custom_options (category, value) VALUES ('vehicle_model', 'Honda Odyssey (7-Seater Shuttle Car)')").run();

function formatTimeNow(): string {
  const now = new Date();
  return now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

function formatDateToday(): string {
  return new Date().toISOString().slice(0, 10);
}

function getBootstrapData() {
  const rawOptions = db.prepare('SELECT category, value FROM custom_options ORDER BY id ASC').all() as {
    category: string;
    value: string;
  }[];
  const options: Record<string, string[]> = {};
  for (const row of rawOptions) {
    if (!options[row.category]) options[row.category] = [];
    options[row.category].push(row.value);
  }

  const safetyItems = db.prepare('SELECT * FROM safety_items ORDER BY id ASC').all();
  const buses = db.prepare('SELECT * FROM buses ORDER BY id ASC').all();
  const energyLogs = db.prepare(`
    SELECT e.*, b.code as bus_code, b.plate_number
    FROM energy_logs e
    LEFT JOIN buses b ON b.id = e.bus_id
    ORDER BY e.id DESC
  `).all();

  const staff = db.prepare('SELECT * FROM staff ORDER BY id ASC').all();
  const routesRaw = db.prepare(`
    SELECT r.*,
      b.code as bus_code, b.plate_number as bus_plate, b.capacity as bus_capacity, b.energy_type as bus_energy,
      d.name as driver_name, d.phone as driver_phone,
      m.name as matron_name, m.phone as matron_phone
    FROM routes r
    LEFT JOIN buses b ON b.id = r.bus_id
    LEFT JOIN staff d ON d.id = r.driver_id
    LEFT JOIN staff m ON m.id = r.matron_id
    ORDER BY r.id ASC
  `).all() as Record<string, unknown>[];

  const stopsAll = db.prepare('SELECT * FROM route_stops ORDER BY route_id ASC, stop_order ASC').all() as Record<string, unknown>[];
  const parents = db.prepare('SELECT * FROM parents ORDER BY id ASC').all();
  const students = db.prepare(`
    SELECT s.*,
      p.name as parent_name, p.phone as parent_phone,
      r.code as route_code, r.name as route_name,
      st.name as stop_name, st.am_time as stop_am_time, st.pm_time as stop_pm_time
    FROM students s
    LEFT JOIN parents p ON p.id = s.parent_id
    LEFT JOIN routes r ON r.id = s.route_id
    LEFT JOIN route_stops st ON st.id = s.stop_id
    ORDER BY s.id ASC
  `).all() as Record<string, unknown>[];

  const routes = routesRaw.map((r) => {
    const rStops = stopsAll.filter((st) => st.route_id === r.id);
    const rStudents = students.filter((s) => s.route_id === r.id);
    return {
      ...r,
      stops: rStops,
      student_count: rStudents.length,
    };
  });

  const invoices = db.prepare(`
    SELECT i.*, s.name as student_name, s.campus, p.name as parent_name, p.phone as parent_phone
    FROM invoices i
    LEFT JOIN students s ON s.id = i.student_id
    LEFT JOIN parents p ON p.id = i.parent_id
    ORDER BY i.id DESC
  `).all();

  const expenses = db.prepare('SELECT * FROM expenses ORDER BY id DESC').all();
  const inspections = db.prepare(`
    SELECT pi.*, b.code as bus_code, s.name as driver_name
    FROM pretrip_inspections pi
    LEFT JOIN buses b ON b.id = pi.bus_id
    LEFT JOIN staff s ON s.id = pi.driver_id
    ORDER BY pi.id DESC
  `).all();

  const incidents = db.prepare(`
    SELECT si.*,
      b.code as bus_code, b.plate_number as bus_plate,
      sb.code as standby_bus_code,
      r.code as route_code, r.name as route_name,
      d.name as driver_name, d.phone as driver_phone
    FROM safety_incidents si
    LEFT JOIN buses b ON b.id = si.bus_id
    LEFT JOIN buses sb ON sb.id = si.standby_bus_id
    LEFT JOIN routes r ON r.id = si.route_id
    LEFT JOIN staff d ON d.id = si.driver_id
    ORDER BY si.id DESC
  `).all();

  const workshops = db.prepare('SELECT * FROM partner_workshops ORDER BY id ASC').all();
  const workOrders = db.prepare(`
    SELECT wo.*, b.code as bus_code, b.plate_number as bus_plate, pw.name as workshop_name
    FROM work_orders wo
    LEFT JOIN buses b ON b.id = wo.bus_id
    LEFT JOIN partner_workshops pw ON pw.id = wo.workshop_id
    ORDER BY wo.id DESC
  `).all();

  const broadcasts = db.prepare(`
    SELECT br.*, r.code as route_code, r.name as route_name
    FROM broadcasts br
    LEFT JOIN routes r ON r.id = br.route_id
    ORDER BY br.id DESC
  `).all();

  const ticketsRaw = db.prepare(`
    SELECT t.*, p.name as parent_name, p.phone as parent_phone, s.name as student_name
    FROM support_tickets t
    LEFT JOIN parents p ON p.id = t.parent_id
    LEFT JOIN students s ON s.id = t.student_id
    ORDER BY t.id DESC
  `).all() as Record<string, unknown>[];

  const repliesAll = db.prepare('SELECT * FROM ticket_replies ORDER BY id ASC').all() as Record<string, unknown>[];
  const tickets = ticketsRaw.map((t) => ({
    ...t,
    replies: repliesAll.filter((rep) => rep.ticket_id === t.id),
  }));

  return {
    options,
    safetyItems,
    buses,
    energyLogs,
    staff,
    routes,
    parents,
    students,
    invoices,
    expenses,
    inspections,
    incidents,
    workshops,
    workOrders,
    broadcasts,
    tickets,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/bootstrap', (_req, res) => {
    try {
      res.json(getBootstrapData());
    } catch (err) {
      res.status(500).json({ error: String(err) });
    }
  });

  // =========================================================================
  // 3 DISTINCT ROLE LOGINS: ADMIN LOGIN | DRIVER LOGIN | PARENT LOGIN
  // =========================================================================
  app.get('/api/auth/login-options', (_req, res) => {
    const drivers = db
      .prepare('SELECT id, name, role FROM staff ORDER BY id ASC')
      .all();
    const parents = db
      .prepare('SELECT id, name, phone FROM parents ORDER BY id ASC')
      .all();
    res.json({ drivers, parents });
  });

  app.post('/api/auth/login', (req, res) => {
    const { role, username, password, staff_id, parent_id, pin } = req.body;

    if (role === 'admin') {
      if (!username || !password) {
        res.status(400).json({ error: 'Enter Admin Username and Password.' });
        return;
      }
      const admin = db
        .prepare('SELECT id, username, display_name FROM admin_users WHERE LOWER(username) = LOWER(?) AND password = ?')
        .get(String(username).trim(), String(password).trim()) as
        | { id: number; username: string; display_name: string }
        | undefined;
      if (!admin) {
        res.status(401).json({ error: 'Invalid Admin Username or Password.' });
        return;
      }
      res.json({
        ok: true,
        session: {
          role: 'admin',
          id: admin.id,
          name: admin.display_name,
        },
      });
      return;
    }

    if (role === 'driver') {
      if (!staff_id || !pin) {
        res.status(400).json({ error: 'Select your Driver/Crew Name and enter your 4-digit Staff PIN.' });
        return;
      }
      const staffMember = db
        .prepare('SELECT id, name, role, staff_pin FROM staff WHERE id = ?')
        .get(Number(staff_id)) as { id: number; name: string; role: string; staff_pin: string } | undefined;
      if (!staffMember || String(staffMember.staff_pin).trim() !== String(pin).trim()) {
        res.status(401).json({ error: 'Invalid Driver Staff PIN. Contact Admin Command Console.' });
        return;
      }
      res.json({
        ok: true,
        session: {
          role: 'driver',
          id: staffMember.id,
          name: staffMember.name,
          subrole: staffMember.role,
        },
      });
      return;
    }

    if (role === 'parent') {
      if (!parent_id || !pin) {
        res.status(400).json({ error: 'Select your Family Account and enter your 4-digit Parent Portal PIN.' });
        return;
      }
      const parentRec = db
        .prepare('SELECT id, name, portal_pin FROM parents WHERE id = ?')
        .get(Number(parent_id)) as { id: number; name: string; portal_pin: string } | undefined;
      if (!parentRec || String(parentRec.portal_pin).trim() !== String(pin).trim()) {
        res.status(401).json({ error: 'Invalid Parent Portal PIN. Contact MMA School Bus Admin.' });
        return;
      }
      res.json({
        ok: true,
        session: {
          role: 'parent',
          id: parentRec.id,
          name: parentRec.name,
        },
      });
      return;
    }

    res.status(400).json({ error: 'Please select a valid login portal.' });
  });

  // =========================================================================
  // DYNAMIC OPTIONS: ADD & DELETE
  // =========================================================================
  app.post('/api/options', (req, res) => {
    const { category, value } = req.body;
    if (!category || !value || !String(value).trim()) {
      res.status(400).json({ error: 'Category and option value are required.' });
      return;
    }
    const cleanVal = String(value).trim();
    db.prepare('INSERT OR IGNORE INTO custom_options (category, value) VALUES (?, ?)').run(category, cleanVal);
    res.json({ ok: true, value: cleanVal, data: getBootstrapData() });
  });

  app.delete('/api/options', (req, res) => {
    const category = req.body?.category || req.query?.category;
    const value = req.body?.value || req.query?.value;
    if (!category || !value) {
      res.status(400).json({ error: 'Category and option value required to remove.' });
      return;
    }
    db.prepare('DELETE FROM custom_options WHERE category = ? AND value = ?').run(String(category), String(value));
    res.json({ ok: true, data: getBootstrapData() });
  });

  // =========================================================================
  // FIRST-AID & SAFETY CHECKLIST ITEMS: ADD & DELETE
  // =========================================================================
  app.post('/api/safety-items', (req, res) => {
    const { label, category } = req.body;
    if (!label || !category) {
      res.status(400).json({ error: 'Please enter safety/first-aid item name and choose category.' });
      return;
    }
    const info = db
      .prepare('INSERT INTO safety_items (label, category) VALUES (?, ?)')
      .run(String(label).trim(), String(category).trim());
    res.json({ ok: true, id: info.lastInsertRowid, data: getBootstrapData() });
  });

  app.delete('/api/safety-items/:id', (req, res) => {
    db.prepare('DELETE FROM safety_items WHERE id = ?').run(Number(req.params.id));
    res.json({ ok: true, data: getBootstrapData() });
  });

  // =========================================================================
  // SYSTEM 2: FLEET (BUSES & CARS) + ENERGY LOGS — ADD, UPDATE & DELETE
  // =========================================================================
  app.post('/api/buses', (req, res) => {
    const { code, plate_number, model, capacity, energy_type, status, odometer_km, cctv_status, insurance_expiry, roadworthiness_expiry } = req.body;
    if (!code || !plate_number || !model || !energy_type || !status) {
      res.status(400).json({ error: 'Please select all required bus/car options.' });
      return;
    }
    const odo = Number(odometer_km) || 0;
    const info = db.prepare(`
      INSERT INTO buses (code, plate_number, model, capacity, energy_type, status, odometer_km, cctv_status, insurance_expiry, roadworthiness_expiry, next_service_km)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      String(code).trim(),
      String(plate_number).trim(),
      model,
      Number(capacity) || 30,
      energy_type,
      status,
      odo,
      cctv_status || 'Operational',
      insurance_expiry || '2027-06-30',
      roadworthiness_expiry || '2027-06-30',
      odo + 5000
    );
    res.json({ ok: true, id: info.lastInsertRowid, data: getBootstrapData() });
  });

  app.patch('/api/buses/:id', (req, res) => {
    const id = Number(req.params.id);
    const { status, cctv_status, energy_type } = req.body;
    if (status) db.prepare('UPDATE buses SET status = ? WHERE id = ?').run(status, id);
    if (cctv_status) db.prepare('UPDATE buses SET cctv_status = ? WHERE id = ?').run(cctv_status, id);
    if (energy_type) db.prepare('UPDATE buses SET energy_type = ? WHERE id = ?').run(energy_type, id);
    res.json({ ok: true, data: getBootstrapData() });
  });

  app.delete('/api/buses/:id', (req, res) => {
    const id = Number(req.params.id);
    const tx = db.transaction(() => {
      db.prepare('UPDATE routes SET bus_id = NULL WHERE bus_id = ?').run(id);
      db.prepare('UPDATE safety_incidents SET bus_id = NULL WHERE bus_id = ?').run(id);
      db.prepare('UPDATE safety_incidents SET standby_bus_id = NULL WHERE standby_bus_id = ?').run(id);
      db.prepare('UPDATE expenses SET bus_id = NULL WHERE bus_id = ?').run(id);
      db.prepare('DELETE FROM pretrip_inspections WHERE bus_id = ?').run(id);
      db.prepare('DELETE FROM energy_logs WHERE bus_id = ?').run(id);
      db.prepare('DELETE FROM work_orders WHERE bus_id = ?').run(id);
      db.prepare('DELETE FROM buses WHERE id = ?').run(id);
    });
    tx();
    res.json({ ok: true, data: getBootstrapData() });
  });

  app.post('/api/energy-logs', (req, res) => {
    const { bus_id, energy_type, quantity, cost_ngn, odometer_km, km_covered, station } = req.body;
    if (!bus_id || !energy_type || !quantity || !cost_ngn || !station) {
      res.status(400).json({ error: 'Please select bus/car, energy type, station, quantity, and cost.' });
      return;
    }
    const eType = String(energy_type);
    const unitLabel = eType.toLowerCase().includes('cng')
      ? 'SCM'
      : eType.toLowerCase().includes('ev') || eType.toLowerCase().includes('electric')
      ? 'kWh'
      : 'Liters';
    const odo = Number(odometer_km) || 0;
    db.prepare(`
      INSERT INTO energy_logs (bus_id, log_date, energy_type, quantity, unit_label, cost_ngn, odometer_km, km_covered, station)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(Number(bus_id), formatDateToday(), eType, Number(quantity), unitLabel, Number(cost_ngn), odo, Number(km_covered) || 150, station);

    if (odo > 0) {
      db.prepare('UPDATE buses SET odometer_km = MAX(odometer_km, ?) WHERE id = ?').run(odo, Number(bus_id));
    }
    res.json({ ok: true, data: getBootstrapData() });
  });

  app.delete('/api/energy-logs/:id', (req, res) => {
    db.prepare('DELETE FROM energy_logs WHERE id = ?').run(Number(req.params.id));
    res.json({ ok: true, data: getBootstrapData() });
  });

  // =========================================================================
  // SYSTEM 3: DRIVERS & BUS MATRONS — ADD, UPDATE & DELETE
  // =========================================================================
  app.post('/api/staff', (req, res) => {
    const { name, role, phone, recruiting_agency, license_no, license_expiry, vetting_status, base_salary_ngn, staff_pin } = req.body;
    if (!name || !role) {
      res.status(400).json({ error: 'Staff name and role selection are required.' });
      return;
    }
    const autoPin = String(staff_pin || Math.floor(1000 + Math.random() * 9000)).slice(0, 6);
    const info = db.prepare(`
      INSERT INTO staff (name, role, phone, recruiting_agency, license_no, license_expiry, lasdri_status, vetting_status, base_salary_ngn, safety_score, bonus_eligible, trips_completed, incidents_count, staff_pin)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 95, 1, 0, 0, ?)
    `).run(
      String(name).trim(),
      role,
      phone || '0800-000-0000',
      recruiting_agency || 'Direct Vetted Referral',
      license_no || 'PENDING-ID',
      license_expiry || '2027-12-31',
      role === 'Bus Matron' ? 'First-Aid Certified' : 'LASDRI Certified',
      vetting_status || 'Verified',
      Number(base_salary_ngn) || (role === 'Bus Matron' ? 95000 : 140000),
      autoPin
    );
    res.json({ ok: true, id: info.lastInsertRowid, data: getBootstrapData() });
  });

  app.patch('/api/staff/:id', (req, res) => {
    const id = Number(req.params.id);
    const { vetting_status, safety_score, bonus_eligible, staff_pin } = req.body;
    if (vetting_status !== undefined) db.prepare('UPDATE staff SET vetting_status = ? WHERE id = ?').run(vetting_status, id);
    if (safety_score !== undefined) db.prepare('UPDATE staff SET safety_score = ? WHERE id = ?').run(Number(safety_score), id);
    if (bonus_eligible !== undefined) db.prepare('UPDATE staff SET bonus_eligible = ? WHERE id = ?').run(bonus_eligible ? 1 : 0, id);
    if (staff_pin !== undefined) db.prepare('UPDATE staff SET staff_pin = ? WHERE id = ?').run(String(staff_pin).trim(), id);
    res.json({ ok: true, data: getBootstrapData() });
  });

  app.delete('/api/staff/:id', (req, res) => {
    const id = Number(req.params.id);
    const tx = db.transaction(() => {
      db.prepare('UPDATE routes SET driver_id = NULL WHERE driver_id = ?').run(id);
      db.prepare('UPDATE routes SET matron_id = NULL WHERE matron_id = ?').run(id);
      db.prepare('UPDATE safety_incidents SET driver_id = NULL WHERE driver_id = ?').run(id);
      db.prepare('DELETE FROM pretrip_inspections WHERE driver_id = ?').run(id);
      db.prepare('DELETE FROM staff WHERE id = ?').run(id);
    });
    tx();
    res.json({ ok: true, data: getBootstrapData() });
  });

  // =========================================================================
  // SYSTEM 1 & 8: ROUTES & STOPS — ADD, UPDATE & DELETE
  // =========================================================================
  app.post('/api/routes', (req, res) => {
    const { code, name, campus, bus_id, driver_id, matron_id, am_start, pm_start, traffic_buffer_mins, distance_km, stops } = req.body;
    if (!code || !name || !campus) {
      res.status(400).json({ error: 'Route code, name, and campus option are required.' });
      return;
    }
    const info = db.prepare(`
      INSERT INTO routes (code, name, campus, bus_id, driver_id, matron_id, am_start, pm_start, traffic_buffer_mins, active_delay_mins, distance_km, trip_status, current_stop_order, live_lat, live_lng, last_updated)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, 'Idle', 0, 6.5774, 3.3212, ?)
    `).run(
      String(code).trim(),
      String(name).trim(),
      campus,
      bus_id ? Number(bus_id) : null,
      driver_id ? Number(driver_id) : null,
      matron_id ? Number(matron_id) : null,
      am_start || '06:30 AM',
      pm_start || '02:45 PM',
      Number(traffic_buffer_mins) || 15,
      Number(distance_km) || 12,
      formatTimeNow()
    );
    const routeId = Number(info.lastInsertRowid);
    if (Array.isArray(stops) && stops.length > 0) {
      const insertStop = db.prepare(`
        INSERT INTO route_stops (route_id, stop_order, name, landmark, am_time, pm_time, lat, lng)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);
      stops.forEach((st: Record<string, unknown>, idx: number) => {
        insertStop.run(
          routeId,
          idx + 1,
          String(st.name || `Stop ${idx + 1}`),
          String(st.landmark || 'Main Corridor Stop'),
          String(st.am_time || '06:45 AM'),
          String(st.pm_time || '03:05 PM'),
          Number(st.lat) || 6.565 + idx * 0.005,
          Number(st.lng) || 3.328 + idx * 0.004
        );
      });
    } else {
      db.prepare(`
        INSERT INTO route_stops (route_id, stop_order, name, landmark, am_time, pm_time, lat, lng)
        VALUES (?, 1, 'MMA Schools Main Gate', 'Murtala Muhammed Airport School Complex', '07:15 AM', '02:45 PM', 6.5774, 3.3212)
      `).run(routeId);
    }
    res.json({ ok: true, id: routeId, data: getBootstrapData() });
  });

  app.patch('/api/routes/:id', (req, res) => {
    const id = Number(req.params.id);
    const { bus_id, driver_id, matron_id, active_delay_mins } = req.body;
    if (bus_id !== undefined) db.prepare('UPDATE routes SET bus_id = ? WHERE id = ?').run(bus_id ? Number(bus_id) : null, id);
    if (driver_id !== undefined) db.prepare('UPDATE routes SET driver_id = ? WHERE id = ?').run(driver_id ? Number(driver_id) : null, id);
    if (matron_id !== undefined) db.prepare('UPDATE routes SET matron_id = ? WHERE id = ?').run(matron_id ? Number(matron_id) : null, id);
    if (active_delay_mins !== undefined) {
      db.prepare('UPDATE routes SET active_delay_mins = ?, last_updated = ? WHERE id = ?').run(Number(active_delay_mins), formatTimeNow(), id);
    }
    res.json({ ok: true, data: getBootstrapData() });
  });

  app.delete('/api/routes/:id', (req, res) => {
    const id = Number(req.params.id);
    const tx = db.transaction(() => {
      db.prepare('UPDATE students SET route_id = NULL, stop_id = NULL WHERE route_id = ?').run(id);
      db.prepare('UPDATE safety_incidents SET route_id = NULL WHERE route_id = ?').run(id);
      db.prepare('UPDATE expenses SET route_id = NULL WHERE route_id = ?').run(id);
      db.prepare('DELETE FROM broadcasts WHERE route_id = ?').run(id);
      db.prepare('DELETE FROM route_stops WHERE route_id = ?').run(id);
      db.prepare('DELETE FROM routes WHERE id = ?').run(id);
    });
    tx();
    res.json({ ok: true, data: getBootstrapData() });
  });

  app.post('/api/routes/:id/stops', (req, res) => {
    const routeId = Number(req.params.id);
    const { name, landmark, am_time, pm_time, lat, lng } = req.body;
    if (!name) {
      res.status(400).json({ error: 'Stop name is required.' });
      return;
    }
    const maxRow = db.prepare('SELECT COALESCE(MAX(stop_order), 0) as mx FROM route_stops WHERE route_id = ?').get(routeId) as { mx: number };
    const info = db.prepare(`
      INSERT INTO route_stops (route_id, stop_order, name, landmark, am_time, pm_time, lat, lng)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      routeId,
      maxRow.mx + 1,
      String(name).trim(),
      landmark || 'Bus Corridor Landmark',
      am_time || '06:50 AM',
      pm_time || '03:10 PM',
      Number(lat) || 6.568,
      Number(lng) || 3.332
    );
    res.json({ ok: true, id: info.lastInsertRowid, data: getBootstrapData() });
  });

  app.delete('/api/stops/:id', (req, res) => {
    const stopId = Number(req.params.id);
    const stopRow = db.prepare('SELECT route_id FROM route_stops WHERE id = ?').get(stopId) as { route_id: number } | undefined;
    const tx = db.transaction(() => {
      db.prepare('UPDATE students SET stop_id = NULL WHERE stop_id = ?').run(stopId);
      db.prepare('DELETE FROM route_stops WHERE id = ?').run(stopId);
      if (stopRow) {
        const rem = db.prepare('SELECT id FROM route_stops WHERE route_id = ? ORDER BY stop_order ASC').all(stopRow.route_id) as { id: number }[];
        const upd = db.prepare('UPDATE route_stops SET stop_order = ? WHERE id = ?');
        rem.forEach((r, idx) => upd.run(idx + 1, r.id));
      }
    });
    tx();
    res.json({ ok: true, data: getBootstrapData() });
  });

  app.post('/api/routes/:id/trip-action', (req, res) => {
    const routeId = Number(req.params.id);
    const { action, lat, lng, delay_mins } = req.body;
    const route = db.prepare('SELECT * FROM routes WHERE id = ?').get(routeId) as Record<string, unknown> | undefined;
    if (!route) {
      res.status(404).json({ error: 'Route not found' });
      return;
    }
    const stops = db.prepare('SELECT * FROM route_stops WHERE route_id = ? ORDER BY stop_order ASC').all(routeId) as Record<string, unknown>[];
    const nowStr = formatTimeNow();

    if (action === 'start_am' || action === 'start_pm') {
      const firstStop = stops[0];
      const sessionLabel = action === 'start_am' ? 'AM Active' : 'PM Active';
      db.prepare(`
        UPDATE routes
        SET trip_status = ?, current_stop_order = 1, live_lat = ?, live_lng = ?, last_updated = ?
        WHERE id = ?
      `).run(
        sessionLabel,
        firstStop ? Number(firstStop.lat) : 6.565,
        firstStop ? Number(firstStop.lng) : 3.328,
        nowStr,
        routeId
      );
      if (route.bus_id) {
        db.prepare("UPDATE buses SET status = 'On Trip' WHERE id = ?").run(route.bus_id);
      }
      db.prepare(`
        UPDATE students
        SET boarding_status = CASE WHEN boarding_status = 'Absent Today' THEN 'Absent Today' ELSE ? END,
            last_status_time = ?
        WHERE route_id = ?
      `).run(action === 'start_am' ? 'Waiting' : 'Boarded', nowStr, routeId);

      db.prepare(`
        INSERT INTO broadcasts (created_at, route_id, urgency, message, sender)
        VALUES (?, ?, 'Info', ?, 'MMA Live Dispatch')
      `).run(`${nowStr} Today`, routeId, `${route.code} (${action === 'start_am' ? 'Morning Pickup' : 'Afternoon Drop-off'}) has departed Stop 1: ${firstStop ? firstStop.name : 'Origin'}.`);
    } else if (action === 'next_stop') {
      const currentOrder = Number(route.current_stop_order) || 1;
      const nextOrder = Math.min(currentOrder + 1, Math.max(1, stops.length));
      const nextStop = stops.find((s) => Number(s.stop_order) === nextOrder) || stops[stops.length - 1];
      db.prepare(`
        UPDATE routes
        SET current_stop_order = ?, live_lat = ?, live_lng = ?, last_updated = ?
        WHERE id = ?
      `).run(
        nextOrder,
        nextStop ? Number(nextStop.lat) : route.live_lat,
        nextStop ? Number(nextStop.lng) : route.live_lng,
        nowStr,
        routeId
      );
      if (nextOrder === stops.length && route.trip_status === 'AM Active') {
        db.prepare(`
          UPDATE students SET boarding_status = 'At School', last_status_time = ?
          WHERE route_id = ? AND boarding_status = 'Boarded'
        `).run(nowStr, routeId);
      }
    } else if (action === 'complete_trip') {
      db.prepare(`
        UPDATE routes SET trip_status = 'Completed', last_updated = ?, active_delay_mins = 0 WHERE id = ?
      `).run(nowStr, routeId);
      if (route.bus_id) {
        db.prepare("UPDATE buses SET status = 'Active' WHERE id = ?").run(route.bus_id);
      }
      if (route.driver_id) {
        db.prepare('UPDATE staff SET trips_completed = trips_completed + 1 WHERE id = ?').run(route.driver_id);
      }
      if (route.trip_status === 'AM Active') {
        db.prepare(`
          UPDATE students SET boarding_status = 'At School', last_status_time = ?
          WHERE route_id = ? AND boarding_status = 'Boarded'
        `).run(nowStr, routeId);
      }
    } else if (action === 'update_gps') {
      db.prepare(`
        UPDATE routes SET live_lat = ?, live_lng = ?, last_updated = ? WHERE id = ?
      `).run(Number(lat), Number(lng), nowStr, routeId);
    } else if (action === 'add_delay') {
      const mins = Number(delay_mins) || 0;
      db.prepare(`
        UPDATE routes SET active_delay_mins = ?, last_updated = ? WHERE id = ?
      `).run(mins, nowStr, routeId);
      if (mins > 0) {
        db.prepare(`
          INSERT INTO broadcasts (created_at, route_id, urgency, message, sender)
          VALUES (?, ?, 'Delay', ?, 'MMA Traffic Control')
        `).run(`${nowStr} Today`, routeId, `Traffic update on ${route.name}: +${mins} mins ETA adjustment applied along corridor.`);
      }
    }

    res.json({ ok: true, data: getBootstrapData() });
  });

  // =========================================================================
  // SYSTEM 4 & 7: PARENTS & STUDENTS — ADD, UPDATE & DELETE
  // =========================================================================
  app.post('/api/parents', (req, res) => {
    const { name, phone, email, address, portal_pin } = req.body;
    if (!name) {
      res.status(400).json({ error: 'Parent/Guardian name is required.' });
      return;
    }
    const autoPin = String(portal_pin || Math.floor(1000 + Math.random() * 9000)).slice(0, 6);
    const info = db.prepare('INSERT INTO parents (name, phone, email, address, portal_pin) VALUES (?, ?, ?, ?, ?)').run(
      String(name).trim(),
      phone || '0800-000-0000',
      email || '',
      address || 'Ikeja, Lagos',
      autoPin
    );
    res.json({ ok: true, id: info.lastInsertRowid, data: getBootstrapData() });
  });

  app.patch('/api/parents/:id', (req, res) => {
    const id = Number(req.params.id);
    const { portal_pin, phone, address } = req.body;
    if (portal_pin !== undefined) db.prepare('UPDATE parents SET portal_pin = ? WHERE id = ?').run(String(portal_pin).trim(), id);
    if (phone !== undefined) db.prepare('UPDATE parents SET phone = ? WHERE id = ?').run(phone, id);
    if (address !== undefined) db.prepare('UPDATE parents SET address = ? WHERE id = ?').run(address, id);
    res.json({ ok: true, data: getBootstrapData() });
  });

  app.delete('/api/parents/:id', (req, res) => {
    const id = Number(req.params.id);
    const tx = db.transaction(() => {
      db.prepare('DELETE FROM ticket_replies WHERE ticket_id IN (SELECT id FROM support_tickets WHERE parent_id = ?)').run(id);
      db.prepare('DELETE FROM support_tickets WHERE parent_id = ?').run(id);
      db.prepare('DELETE FROM invoices WHERE parent_id = ?').run(id);
      db.prepare('DELETE FROM students WHERE parent_id = ?').run(id);
      db.prepare('DELETE FROM parents WHERE id = ?').run(id);
    });
    tx();
    res.json({ ok: true, data: getBootstrapData() });
  });

  app.post('/api/students', (req, res) => {
    const { name, campus, class_grade, parent_id, route_id, stop_id, ride_plan, medical_notes, pickup_pin, authorized_guardian } = req.body;
    if (!name || !campus || !class_grade || !parent_id || !ride_plan) {
      res.status(400).json({ error: 'Please select student campus, class, parent, and ride plan.' });
      return;
    }
    const pin = String(pickup_pin || Math.floor(1000 + Math.random() * 9000));
    const info = db.prepare(`
      INSERT INTO students (name, campus, class_grade, parent_id, route_id, stop_id, ride_plan, medical_notes, pickup_pin, boarding_status, last_status_time, authorized_guardian)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Waiting', ?, ?)
    `).run(
      String(name).trim(),
      campus,
      class_grade,
      Number(parent_id),
      route_id ? Number(route_id) : null,
      stop_id ? Number(stop_id) : null,
      ride_plan,
      medical_notes || 'None',
      pin,
      formatTimeNow(),
      authorized_guardian || ''
    );
    res.json({ ok: true, id: info.lastInsertRowid, data: getBootstrapData() });
  });

  app.patch('/api/students/:id/status', (req, res) => {
    const id = Number(req.params.id);
    const { boarding_status, entered_pin, override_reason } = req.body;
    const student = db.prepare('SELECT * FROM students WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    if (!student) {
      res.status(404).json({ error: 'Student not found' });
      return;
    }
    if (boarding_status === 'Dropped Off') {
      const pinClean = String(entered_pin || '').trim();
      if (pinClean !== String(student.pickup_pin) && !override_reason) {
        res.status(400).json({ error: 'Invalid 4-digit Guardian Pickup PIN. Verify with parent or enter authorized override note.' });
        return;
      }
    }
    db.prepare('UPDATE students SET boarding_status = ?, last_status_time = ? WHERE id = ?').run(boarding_status, formatTimeNow(), id);
    res.json({ ok: true, data: getBootstrapData() });
  });

  app.patch('/api/students/:id', (req, res) => {
    const id = Number(req.params.id);
    const { medical_notes, pickup_pin, authorized_guardian, route_id, stop_id } = req.body;
    if (medical_notes !== undefined) db.prepare('UPDATE students SET medical_notes = ? WHERE id = ?').run(medical_notes, id);
    if (pickup_pin !== undefined) db.prepare('UPDATE students SET pickup_pin = ? WHERE id = ?').run(String(pickup_pin).slice(0, 6), id);
    if (authorized_guardian !== undefined) db.prepare('UPDATE students SET authorized_guardian = ? WHERE id = ?').run(authorized_guardian, id);
    if (route_id !== undefined) db.prepare('UPDATE students SET route_id = ? WHERE id = ?').run(route_id ? Number(route_id) : null, id);
    if (stop_id !== undefined) db.prepare('UPDATE students SET stop_id = ? WHERE id = ?').run(stop_id ? Number(stop_id) : null, id);
    res.json({ ok: true, data: getBootstrapData() });
  });

  app.delete('/api/students/:id', (req, res) => {
    const id = Number(req.params.id);
    const tx = db.transaction(() => {
      db.prepare('UPDATE support_tickets SET student_id = NULL WHERE student_id = ?').run(id);
      db.prepare('DELETE FROM invoices WHERE student_id = ?').run(id);
      db.prepare('DELETE FROM students WHERE id = ?').run(id);
    });
    tx();
    res.json({ ok: true, data: getBootstrapData() });
  });

  // =========================================================================
  // SYSTEM 5 & 10: INVOICES & EXPENSES — ADD, PAY & DELETE
  // =========================================================================
  app.post('/api/invoices', (req, res) => {
    const { student_id, term_label, fee_zone, ride_plan, amount_ngn, due_date } = req.body;
    if (!student_id || !term_label || !fee_zone || !ride_plan || !amount_ngn) {
      res.status(400).json({ error: 'Please select student, term, fee zone, ride plan, and amount.' });
      return;
    }
    const student = db.prepare('SELECT * FROM students WHERE id = ?').get(Number(student_id)) as Record<string, unknown> | undefined;
    if (!student) {
      res.status(404).json({ error: 'Student not found' });
      return;
    }
    const maxId = (db.prepare('SELECT COALESCE(MAX(id), 0) as m FROM invoices').get() as { m: number }).m + 1;
    const invNo = `INV-2026-T1-${String(maxId).padStart(3, '0')}`;
    db.prepare(`
      INSERT INTO invoices (invoice_no, student_id, parent_id, term_label, fee_zone, ride_plan, amount_ngn, paid_ngn, status, payment_method, payment_ref, due_date, paid_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 0, 'Unpaid', '', '', ?, '')
    `).run(invNo, Number(student_id), Number(student.parent_id), term_label, fee_zone, ride_plan, Number(amount_ngn), due_date || '2026-12-20');
    res.json({ ok: true, data: getBootstrapData() });
  });

  app.post('/api/invoices/:id/pay', (req, res) => {
    const id = Number(req.params.id);
    const { pay_amount_ngn, payment_method, payment_ref } = req.body;
    if (!pay_amount_ngn || !payment_method) {
      res.status(400).json({ error: 'Please enter amount and select a payment method.' });
      return;
    }
    const inv = db.prepare('SELECT * FROM invoices WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    if (!inv) {
      res.status(404).json({ error: 'Invoice not found' });
      return;
    }
    const newPaid = Math.min(Number(inv.amount_ngn), Number(inv.paid_ngn) + Number(pay_amount_ngn));
    const newStatus = newPaid >= Number(inv.amount_ngn) ? 'Paid' : 'Part-Paid';
    const ref = payment_ref || `REF-${Math.floor(100000 + Math.random() * 900000)}`;
    db.prepare(`
      UPDATE invoices SET paid_ngn = ?, status = ?, payment_method = ?, payment_ref = ?, paid_at = ?
      WHERE id = ?
    `).run(newPaid, newStatus, payment_method, ref, formatDateToday(), id);
    res.json({ ok: true, data: getBootstrapData() });
  });

  app.delete('/api/invoices/:id', (req, res) => {
    db.prepare('DELETE FROM invoices WHERE id = ?').run(Number(req.params.id));
    res.json({ ok: true, data: getBootstrapData() });
  });

  app.post('/api/expenses', (req, res) => {
    const { category, description, amount_ngn, route_id, bus_id } = req.body;
    if (!category || !description || !amount_ngn) {
      res.status(400).json({ error: 'Please select an expense category, description, and amount.' });
      return;
    }
    db.prepare(`
      INSERT INTO expenses (expense_date, category, description, amount_ngn, route_id, bus_id, source_type)
      VALUES (?, ?, ?, ?, ?, ?, 'Manual')
    `).run(
      formatDateToday(),
      category,
      String(description).trim(),
      Number(amount_ngn),
      route_id ? Number(route_id) : null,
      bus_id ? Number(bus_id) : null
    );
    res.json({ ok: true, data: getBootstrapData() });
  });

  app.delete('/api/expenses/:id', (req, res) => {
    db.prepare('DELETE FROM expenses WHERE id = ?').run(Number(req.params.id));
    res.json({ ok: true, data: getBootstrapData() });
  });

  // =========================================================================
  // SYSTEM 6: PRE-TRIP SAFETY & SOS INCIDENTS — ADD, RESOLVE & DELETE
  // =========================================================================
  app.post('/api/inspections', (req, res) => {
    const { bus_id, driver_id, session, overall_passed, cctv_ok, first_aid_ok, defect_notes, failed_labels } = req.body;
    if (!bus_id || !driver_id || !session) {
      res.status(400).json({ error: 'Please select bus, driver, and session.' });
      return;
    }
    const passed = overall_passed !== undefined ? (overall_passed ? 1 : 0) : 1;
    const cctvVal = cctv_ok !== undefined ? (cctv_ok ? 1 : 0) : 1;
    const faVal = first_aid_ok !== undefined ? (first_aid_ok ? 1 : 0) : 1;
    const summaryText =
      defect_notes ||
      (Array.isArray(failed_labels) && failed_labels.length > 0
        ? `Failed items: ${failed_labels.join(', ')}`
        : passed
        ? 'All safety, First-Aid & CCTV items verified.'
        : 'Defect flagged during walkaround.');

    db.prepare(`
      INSERT INTO pretrip_inspections (bus_id, driver_id, inspection_date, session, brakes_ok, tyres_ok, lights_ok, doors_ok, extinguisher_ok, first_aid_ok, cctv_ok, ac_ok, overall_passed, defect_notes)
      VALUES (?, ?, ?, ?, 1, 1, 1, 1, 1, ?, ?, 1, ?, ?)
    `).run(Number(bus_id), Number(driver_id), formatDateToday(), session, faVal, cctvVal, passed, summaryText);

    db.prepare('UPDATE buses SET cctv_status = ? WHERE id = ?').run(
      cctvVal ? 'Operational' : 'Needs Check',
      Number(bus_id)
    );

    if (!passed) {
      db.prepare(`
        INSERT INTO work_orders (bus_id, workshop_id, created_at, issue_title, category, parts_cost_ngn, labor_cost_ngn, status, completed_at)
        VALUES (?, NULL, ?, ?, 'Pre-Trip Defect', 0, 0, 'Reported', '')
      `).run(Number(bus_id), formatDateToday(), summaryText);
    }

    res.json({ ok: true, passed: Boolean(passed), data: getBootstrapData() });
  });

  app.delete('/api/inspections/:id', (req, res) => {
    db.prepare('DELETE FROM pretrip_inspections WHERE id = ?').run(Number(req.params.id));
    res.json({ ok: true, data: getBootstrapData() });
  });

  app.post('/api/incidents', (req, res) => {
    const { bus_id, route_id, driver_id, incident_type, severity, description, lat, lng } = req.body;
    if (!incident_type || !severity) {
      res.status(400).json({ error: 'Please select incident type and severity.' });
      return;
    }
    const nowStr = `${formatTimeNow()} Today`;
    db.prepare(`
      INSERT INTO safety_incidents (created_at, bus_id, route_id, driver_id, incident_type, severity, description, lat, lng, standby_bus_id, status, resolution_notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, 'Active SOS', '')
    `).run(
      nowStr,
      bus_id ? Number(bus_id) : null,
      route_id ? Number(route_id) : null,
      driver_id ? Number(driver_id) : null,
      incident_type,
      severity,
      description || `${incident_type} reported on corridor.`,
      Number(lat) || 6.5649,
      Number(lng) || 3.3265
    );
    if (driver_id) {
      db.prepare('UPDATE staff SET incidents_count = incidents_count + 1 WHERE id = ?').run(Number(driver_id));
    }
    res.json({ ok: true, data: getBootstrapData() });
  });

  app.post('/api/incidents/:id/dispatch-standby', (req, res) => {
    const incidentId = Number(req.params.id);
    const { standby_bus_id } = req.body;
    if (!standby_bus_id) {
      res.status(400).json({ error: 'Please select a Standby Rescue Bus/Car to dispatch.' });
      return;
    }
    const inc = db.prepare('SELECT * FROM safety_incidents WHERE id = ?').get(incidentId) as Record<string, unknown> | undefined;
    if (!inc) {
      res.status(404).json({ error: 'Incident not found' });
      return;
    }
    const standbyBus = db.prepare('SELECT * FROM buses WHERE id = ?').get(Number(standby_bus_id)) as Record<string, unknown> | undefined;
    db.prepare(`
      UPDATE safety_incidents
      SET standby_bus_id = ?, status = 'Standby Dispatched', resolution_notes = ?
      WHERE id = ?
    `).run(Number(standby_bus_id), `Standby ${standbyBus?.code || ''} dispatched to take over route.`, incidentId);

    if (inc.bus_id) {
      db.prepare("UPDATE buses SET status = 'In Maintenance' WHERE id = ?").run(inc.bus_id);
      db.prepare(`
        INSERT INTO work_orders (bus_id, workshop_id, created_at, issue_title, category, parts_cost_ngn, labor_cost_ngn, status, completed_at)
        VALUES (?, NULL, ?, ?, 'Breakdown Repair', 0, 0, 'Reported', '')
      `).run(inc.bus_id, formatDateToday(), `Emergency SOS: ${inc.incident_type} — ${inc.description}`);
    }
    db.prepare("UPDATE buses SET status = 'On Trip' WHERE id = ?").run(Number(standby_bus_id));

    if (inc.route_id) {
      db.prepare('UPDATE routes SET bus_id = ?, active_delay_mins = active_delay_mins + 12, last_updated = ? WHERE id = ?').run(
        Number(standby_bus_id),
        formatTimeNow(),
        inc.route_id
      );
      db.prepare(`
        INSERT INTO broadcasts (created_at, route_id, urgency, message, sender)
        VALUES (?, ?, 'Emergency', ?, 'MMA Emergency Command')
      `).run(
        `${formatTimeNow()} Today`,
        inc.route_id,
        `Safety Notice: Standby Rescue Vehicle ${standbyBus?.code || ''} (${standbyBus?.plate_number || ''}) has been dispatched to continue this route smoothly (+12 mins ETA). All students are safe.`
      );
    }

    res.json({ ok: true, data: getBootstrapData() });
  });

  app.post('/api/incidents/:id/resolve', (req, res) => {
    const incidentId = Number(req.params.id);
    const { resolution_notes } = req.body;
    db.prepare(`
      UPDATE safety_incidents SET status = 'Resolved', resolution_notes = ? WHERE id = ?
    `).run(resolution_notes || 'Incident resolved safely and logged.', incidentId);
    res.json({ ok: true, data: getBootstrapData() });
  });

  app.delete('/api/incidents/:id', (req, res) => {
    db.prepare('DELETE FROM safety_incidents WHERE id = ?').run(Number(req.params.id));
    res.json({ ok: true, data: getBootstrapData() });
  });

  // =========================================================================
  // SYSTEM 7: WORKSHOPS / MECHANICS & WORK ORDERS — ADD, UPDATE & DELETE
  // =========================================================================
  app.post('/api/workshops', (req, res) => {
    const { name, specialty, contact_person, phone, location, sla_hours } = req.body;
    if (!name || !specialty) {
      res.status(400).json({ error: 'Workshop/Mechanic name and specialty option are required.' });
      return;
    }
    const info = db.prepare(`
      INSERT INTO partner_workshops (name, specialty, contact_person, phone, location, sla_hours)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      String(name).trim(),
      specialty,
      contact_person || 'Chief Mechanic / Service Lead',
      phone || '0800-000-0000',
      location || 'Ikeja, Lagos',
      Number(sla_hours) || 24
    );
    res.json({ ok: true, id: info.lastInsertRowid, data: getBootstrapData() });
  });

  app.delete('/api/workshops/:id', (req, res) => {
    const id = Number(req.params.id);
    const tx = db.transaction(() => {
      db.prepare('UPDATE work_orders SET workshop_id = NULL WHERE workshop_id = ?').run(id);
      db.prepare('DELETE FROM partner_workshops WHERE id = ?').run(id);
    });
    tx();
    res.json({ ok: true, data: getBootstrapData() });
  });

  app.post('/api/work-orders', (req, res) => {
    const { bus_id, workshop_id, issue_title, category, parts_cost_ngn, labor_cost_ngn } = req.body;
    if (!bus_id || !issue_title || !category) {
      res.status(400).json({ error: 'Please select bus/car, category, and enter issue description.' });
      return;
    }
    db.prepare(`
      INSERT INTO work_orders (bus_id, workshop_id, created_at, issue_title, category, parts_cost_ngn, labor_cost_ngn, status, completed_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'Reported', '')
    `).run(
      Number(bus_id),
      workshop_id ? Number(workshop_id) : null,
      formatDateToday(),
      String(issue_title).trim(),
      category,
      Number(parts_cost_ngn) || 0,
      Number(labor_cost_ngn) || 0
    );
    res.json({ ok: true, data: getBootstrapData() });
  });

  app.patch('/api/work-orders/:id', (req, res) => {
    const id = Number(req.params.id);
    const { status, workshop_id, parts_cost_ngn, labor_cost_ngn } = req.body;
    const wo = db.prepare('SELECT * FROM work_orders WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    if (!wo) {
      res.status(404).json({ error: 'Work order not found' });
      return;
    }
    if (workshop_id !== undefined) db.prepare('UPDATE work_orders SET workshop_id = ? WHERE id = ?').run(workshop_id ? Number(workshop_id) : null, id);
    if (parts_cost_ngn !== undefined) db.prepare('UPDATE work_orders SET parts_cost_ngn = ? WHERE id = ?').run(Number(parts_cost_ngn), id);
    if (labor_cost_ngn !== undefined) db.prepare('UPDATE work_orders SET labor_cost_ngn = ? WHERE id = ?').run(Number(labor_cost_ngn), id);
    if (status) {
      const completedAt = status === 'Completed' ? formatDateToday() : '';
      db.prepare('UPDATE work_orders SET status = ?, completed_at = ? WHERE id = ?').run(status, completedAt, id);
      if (status === 'At Workshop') {
        db.prepare("UPDATE buses SET status = 'In Maintenance' WHERE id = ?").run(wo.bus_id);
      } else if (status === 'Completed') {
        db.prepare("UPDATE buses SET status = 'Active', cctv_status = 'Operational' WHERE id = ?").run(wo.bus_id);
      }
    }
    res.json({ ok: true, data: getBootstrapData() });
  });

  app.delete('/api/work-orders/:id', (req, res) => {
    db.prepare('DELETE FROM work_orders WHERE id = ?').run(Number(req.params.id));
    res.json({ ok: true, data: getBootstrapData() });
  });

  // =========================================================================
  // SYSTEM 9: BROADCASTS & SUPPORT TICKETS — ADD, REPLY & DELETE
  // =========================================================================
  app.post('/api/broadcasts', (req, res) => {
    const { route_id, urgency, message } = req.body;
    if (!urgency || !message) {
      res.status(400).json({ error: 'Please select urgency level and enter broadcast message.' });
      return;
    }
    db.prepare(`
      INSERT INTO broadcasts (created_at, route_id, urgency, message, sender)
      VALUES (?, ?, ?, ?, 'MMA Operations Desk')
    `).run(`${formatTimeNow()} Today`, route_id ? Number(route_id) : null, urgency, String(message).trim());
    res.json({ ok: true, data: getBootstrapData() });
  });

  app.delete('/api/broadcasts/:id', (req, res) => {
    db.prepare('DELETE FROM broadcasts WHERE id = ?').run(Number(req.params.id));
    res.json({ ok: true, data: getBootstrapData() });
  });

  app.post('/api/tickets', (req, res) => {
    const { parent_id, student_id, category, subject, message } = req.body;
    if (!parent_id || !category || !subject || !message) {
      res.status(400).json({ error: 'Please select category, enter subject, and write your message.' });
      return;
    }
    const parent = db.prepare('SELECT * FROM parents WHERE id = ?').get(Number(parent_id)) as Record<string, unknown> | undefined;
    const info = db.prepare(`
      INSERT INTO support_tickets (created_at, parent_id, student_id, category, subject, status, rating)
      VALUES (?, ?, ?, ?, ?, 'Open', 0)
    `).run(
      `${formatTimeNow()} Today`,
      Number(parent_id),
      student_id ? Number(student_id) : null,
      category,
      String(subject).trim()
    );
    db.prepare(`
      INSERT INTO ticket_replies (ticket_id, created_at, sender_role, sender_name, message)
      VALUES (?, ?, 'Parent', ?, ?)
    `).run(info.lastInsertRowid, `${formatTimeNow()} Today`, String(parent?.name || 'Parent'), String(message).trim());
    res.json({ ok: true, data: getBootstrapData() });
  });

  app.post('/api/tickets/:id/reply', (req, res) => {
    const id = Number(req.params.id);
    const { sender_role, sender_name, message, status, rating } = req.body;
    if (message && String(message).trim()) {
      db.prepare(`
        INSERT INTO ticket_replies (ticket_id, created_at, sender_role, sender_name, message)
        VALUES (?, ?, ?, ?, ?)
      `).run(id, `${formatTimeNow()} Today`, sender_role || 'Admin', sender_name || 'MMA Customer Care', String(message).trim());
    }
    if (status) {
      db.prepare('UPDATE support_tickets SET status = ? WHERE id = ?').run(status, id);
    } else if (sender_role === 'Admin') {
      db.prepare("UPDATE support_tickets SET status = 'In Progress' WHERE id = ? AND status = 'Open'").run(id);
    }
    if (rating !== undefined) {
      db.prepare('UPDATE support_tickets SET rating = ? WHERE id = ?').run(Number(rating), id);
    }
    res.json({ ok: true, data: getBootstrapData() });
  });

  app.delete('/api/tickets/:id', (req, res) => {
    const id = Number(req.params.id);
    const tx = db.transaction(() => {
      db.prepare('DELETE FROM ticket_replies WHERE ticket_id = ?').run(id);
      db.prepare('DELETE FROM support_tickets WHERE id = ?').run(id);
    });
    tx();
    res.json({ ok: true, data: getBootstrapData() });
  });

  const isProd = process.env.NODE_ENV === 'production';
  const distPath = path.resolve(process.cwd(), 'dist');

  if (isProd && fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MMA School Bus Platform running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
