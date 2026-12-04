# MMA Schools Bus Service Platform — Complete Suite Roadmap & MVP Build Specification

**Prepared for:** Murtala Muhammed Airport (MMA) Schools Transport Operations  
**Architecture Format:** Complete 12-System Suite Mapped into a Practical MVP-First Build Plan  
**Target Roles:** Operations Admin & Finance | Driver & Bus Matron | Parent / Guardian  

---

## 1. Executive Summary & Strategic Fit

This specification translates the 12 core operational systems for the **Murtala Muhammed Airport Schools (MMA Schools)** bus service into an actionable software architecture and phased engineering roadmap.

Rather than building disconnected tools—or over-engineering hardware integrations before day-one operations—we structure the platform as a **unified, mobile-responsive Multi-Role Web Application** built in **MVP Format**, with clear expansion hooks for the full enterprise suite.

### How Your Core Strengths Are Built Into the Product
| Domain Strength | Product Feature Expression |
| :--- | :--- |
| **Route & Driving Mastery** | Corridor-based Route Optimizer with Lagos peak-hour buffer times, alternate airport-road detours, and stop-by-stop run sheets. |
| **Fleet & CNG / EV Expertise** | Multi-Energy Fleet Ledger comparing **CNG, Electric (EV), Petrol (PMS), and Diesel (AGO)** consumption, refuel/charge logs, and per-km cost savings. |
| **Dealer & Maintenance HQ Network** | Partner Workshop Registry, SLA tracking, preventive maintenance triggers, and digital pre-trip/post-trip inspection checklists. |
| **Recruiting Firm Network** | Driver & Bus Matron Vetting Pipeline (agency source, LASDRI/FRSC license expiry, background check status, safety bonus scorecard). |
| **Financial & Numerical Acumen** | Naira (`₦`) Termly/Monthly Billing Engine, route-by-route profitability, cost-per-seat analytics, and monthly P&L budgeting. |
| **Digitalization Vision** | Real-time status sync across **Admin Command Center**, **Driver Mobile Trip View**, and **Parent Live Portal** from a single source of truth. |

---

## 2. Multi-Role Platform Overview

The application runs as one cohesive system with three tailored interfaces (accessible via role login / instant role-switcher during testing and demos):

1. **Operations & Finance Command Center (Admin / Dispatcher)**
   - Master dashboard for active trips, on-time KPIs, fleet health, unpaid invoices, and active SOS/safety alerts.
   - Full CRUD management for Routes, Buses, Maintenance Work Orders, Drivers, Students, Billing, and Customer Support tickets.
2. **Driver & Bus Matron Trip Console (Mobile-First View)**
   - Pre-trip safety & mechanical walkaround checklist before starting a run.
   - Turn-by-turn stop list with **1-tap Student Boarding / Alighting Check-in** (with guardian pickup verification code).
   - Live GPS location broadcaster / simulator + **1-tap Emergency / Breakdown SOS** alert to Dispatch.
3. **Parent & Guardian Portal (Mobile-First View)**
   - Live bus status, current stop progress, and estimated arrival time (ETA) for their child's assigned route.
   - Instant boarding & drop-off timeline ("Boarded at Ajao Estate Gate — 06:48 AM", "Arrived at MMA School — 07:22 AM").
   - Termly bus fee statements, payment recording/receipts, absence notifications ("Child not riding today"), and direct helpdesk messaging.

---

## 3. Complete Suite Roadmap (MVP Build Format)

Below is how all **12 systems** from your operational blueprint are organized into **Phase 1 (Immediate Buildable MVP)**, **Phase 2 (Live Integrations)**, and **Phase 3 (Hardware & AI Scale)**.

### Phase 1: Operational All-in-One MVP *(What We Build First)*
*Goal: A complete, working, database-backed application you can run immediately to manage routes, buses, students, drivers, parents, safety logs, and finances end-to-end.*

| # | Blueprint System | MVP Build Scope (Phase 1) |
| :--- | :--- | :--- |
| **1** | **Routing & Scheduling** | Route builder with AM pickup / PM drop-off schedules, ordered stops, target times, Lagos traffic buffer mins, and bus/driver assignment. |
| **2** | **Fleet Management (CNG/EV/Fuel)** | Bus registry (plate, capacity, energy type: `CNG` / `EV` / `Diesel` / `Petrol`), fuel/charge logging, and energy cost-per-km comparison widget. |
| **3** | **Maintenance & Inspection** | Driver daily pre-trip inspection checklist + Admin preventive service scheduler + Partner Mechanic/Dealership HQ directory & repair cost log. |
| **4** | **Driver Management** | Driver & Matron profiles, recruiting agency source, FRSC/LASDRI license & medical vetting tracker, attendance, and safety incentive score. |
| **5** | **Student Information System** | Student roster linked to Parent accounts, campus/class, pickup/drop-off stop, medical/allergy flags, and authorized pickup guardians/PINs. |
| **6** | **GPS Tracking & Monitoring** | Interactive Lagos/MMA route map (Leaflet/OpenStreetMap) showing bus positions, stop progression, speed/adherence status, and live updates from the Driver app. |
| **7** | **Parent Portal** | Dedicated parent view showing child's live trip progress, boarding/drop-off timestamps, fee balance, "Notify Absence" toggle, and support chat. |
| **8** | **Communication & Customer Service** | Broadcast alerts per route ("10 min traffic delay on Airport Rd") + Parent inquiry/helpdesk ticket queue with resolution tracking. |
| **9** | **Safety, Security & Emergency** | Driver 1-tap SOS (Breakdown / Traffic Incident / Medical), CCTV operational status check per bus, standby bus reassignment workflow, and incident log. |
| **10** | **Payment & Billing System** | Termly / Half-Term / Monthly fee plans in Naira (`₦`), automated invoice generation, payment status (`Paid`, `Part-Paid`, `Overdue`), and printable receipts. |
| **11** | **Financial Management** | Income vs. Expense ledger (bus fees collected vs. fuel/CNG, maintenance, driver salaries), route profitability table, and CNG/EV conversion ROI calculator. |
| **12** | **Data Analytics Dashboard** | Executive KPIs: On-Time Arrival %, Seat Utilization %, Energy Spend Breakdown, Fleet Availability %, and Driver Performance Leaderboard. |

---

### Phase 2: External Gateways & Automated Notifications *(Post-MVP Production Hooks)*
*Goal: Connect external Nigerian payment rails, WhatsApp/SMS notifications, and background smartphone GPS.*
- **Paystack / Flutterwave Integration:** Live card, USSD, and dedicated virtual account transfers with automatic webhook receipting.
- **SMS & WhatsApp Alerts (Termii / WhatsApp Cloud API):** Automatic push message to parents when the bus is 1 stop away and when a child boards/alights.
- **Continuous Background Browser GPS:** Background geolocation API from the driver's or bus matron's Android phone every 10 seconds with offline queue sync.
- **Role Authentication & Multi-User Invites:** Email/Phone OTP login for individual parents, drivers, dispatchers, and accountants.

---

### Phase 3: Hardware Telematics, Smart Cards & Route AI *(Scale Expansion)*
*Goal: Deep hardware integration as fleet size grows.*
- **OBD-II / Hardwired GPS Trackers:** Direct ingestion from Teltonika/Concox vehicle trackers (ignition cut-off, harsh braking, fuel-level sensors, speed governor alerts).
- **RFID / NFC Student Smart ID Cards:** Tap-to-board NFC reader on the bus entrance synced directly to the manifest.
- **Live 4G Dashcam / Cabin CCTV Streaming:** Direct RTSP/cloud video clip retrieval tied to safety incident timestamps.
- **Automated Route Clustering:** Algorithmic stop clustering and vehicle sizing optimization when new students enroll each term.

---

## 4. Detailed Functional Architecture (Phase 1 MVP Build)

### A. System Architecture & Tech Stack
- **Frontend:** React + TypeScript + Tailwind CSS + Lucide Icons + Interactive Leaflet Map (zero paid map API key required; crisp Lagos/Ikeja street rendering) + Recharts for financial & energy analytics.
- **Backend API:** Node.js + Express REST API with real-time state synchronization.
- **Database:** SQLite (`better-sqlite3`) stored persistently in the workspace (`data/mma_schoolbus.db`), cleanly structured so it can migrate 1:1 to PostgreSQL for cloud hosting.

### B. Core Data Entities
1. `campuses` — e.g., MMA Nursery & Primary School, MMA Secondary School (Ikeja / Airport Complex).
2. `buses` — Fleet ID, Reg Number, Make/Model (e.g., Toyota Coaster, Mitsubishi Rosa, CNG Retrofitted Bus, Electric Mini-Bus), Seat Capacity, Energy Type (`CNG`, `EV`, `Diesel`, `Petrol`), CCTV Status, Insurance/Roadworthiness Expiry, Current Status (`Active`, `In Maintenance`, `Standby`).
3. `routes` & `route_stops` — Route Code, Corridor Name, Morning Start, Afternoon Departure, Assigned Bus & Driver, Ordered Stops with GPS coordinates (`lat`, `lng`) and scheduled times.
4. `drivers` — Full Name, Role (`Driver` / `Bus Matron`), Phone, Recruiting Partner, License No & Expiry, Background Check Status, Safety Score (0–100), Monthly Incentive Status.
5. `parents` & `students` — Parent contact & pickup PIN; Student name, class, campus, medical notes/allergies, assigned route & stop, subscription tier.
6. `trips` & `attendance_logs` — Daily AM/PM trip execution, current stop index, live lat/lng, student boarding status (`Pending`, `Boarded`, `Dropped Off`, `Absent`).
7. `fuel_energy_logs` — Date, Bus, Energy Type, Quantity (SCM for CNG / kWh for EV / Liters for Fuel), Cost (`₦`), Odometer reading.
8. `maintenance_orders` & `partner_workshops` — Partner dealer/mechanic HQ, service type (`Routine`, `Inspection Defect`, `Breakdown`), cost (`₦`), status.
9. `invoices` & `expenses` — Student termly billing (`₦`), amount paid, balance, payment method, plus operational expense entries for P&L reporting.
10. `incidents` & `support_tickets` — Emergency SOS logs, breakdown dispatch actions, and parent inquiries/complaints.

---

## 5. Proposed Local Pre-Configuration (For Your Review)

To make the MVP immediately realistic and testable for **Murtala Muhammed Airport Schools**, we propose pre-loading the following editable seed setup (all records can be edited, deleted, or cleared from the UI):

1. **Campuses:**
   - *MMA Nursery & Primary School* (Murtala Muhammed Airport Complex, Ikeja)
   - *MMA Secondary School* (Airport Road / Ikeja)
2. **Sample Lagos Corridors / Routes:**
   - **Route A (Ajao Estate – Airport Rd Express):** Canoe Rd → Chivita Ave → Asa Afariogun → 7 & 8 Bus Stop → MMA Schools
   - **Route B (Ikeja GRA – Oba Akinjobi – Maryland):** Maryland Mende → Joel Ogunnaike → Isaac John → Mobolaji Bank Anthony → MMA Schools
   - **Route C (Mafoluku – Oshodi Corridor):** Mafoluku Garage → Makinde → Jayaye → Beesam → MMA Schools
   - **Route D (Ogba – Adeniyi Jones – Allen/Opebi):** Ogba Retail → Aromire/Adeniyi Jones → Toyin St → Airport Rd → MMA Schools
3. **Sample Mixed-Energy Fleet (Demonstrating CNG & EV Advantage):**
   - `MMA-BUS-01`: 30-Seater Toyota Coaster (**CNG Converted**) — Route A
   - `MMA-BUS-02`: 28-Seater Yutong / Foton (**Electric EV**) — Route B
   - `MMA-BUS-03`: 30-Seater Mitsubishi Rosa (**CNG Converted**) — Route C
   - `MMA-BUS-04`: 18-Seater Toyota Hiace (**Petrol / Standby & Ogba Route**) — Route D
   - `MMA-BUS-05`: 18-Seater Nissan Urvan (**Reserve / Emergency Rescue Bus**)
4. **Currency & Billing Structure:**
   - Nigerian Naira (`₦`), structured by **Academic Term** (1st, 2nd, 3rd Term) with distance zones (Zone 1 Near Airport: `₦120,000/term`, Zone 2 Mid-Corridor: `₦165,000/term`, Zone 3 Extended Corridor: `₦210,000/term` — *100% customizable*).

---

## 6. Confirmation & Amendment Checklist Before We Build

Please review and let me know what you want to **confirm or adjust** on any of these items before we start coding the MVP:

1. **Routes & Campuses:** Are the 4 sample corridors around MMA Ikeja (Ajao Estate, Ikeja GRA/Maryland, Mafoluku, Ogba/Adeniyi Jones) good starting templates, or do you have specific corridors/stops you want instead?
2. **Fleet Mix & Energy Focus:** Should we include the **CNG vs. EV vs. Petrol/Diesel Cost & ROI Calculator** inside the Fleet & Finance modules as proposed?
3. **Billing Model:** Do you prefer **Termly flat/zone billing**, **Monthly subscription**, **One-way vs. Two-way (AM/PM) pricing**, or support for all three?
4. **MVP Modules Priority:** Does the **Phase 1 Operational MVP** table (covering all 12 systems in lean, working multi-role form: Admin + Driver/Matron + Parent) match what you want built now?
