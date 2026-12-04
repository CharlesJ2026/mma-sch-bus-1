# MMA Schools Bus App — Phase 1 Detailed Build Plan (Mobile-First Edition)

This document details **exactly how Phase 1 (the Operational MVP)** will be engineered, structured, and experienced on mobile screens—formatted without wide tables for clean mobile reading.

---

## Part 1: The 3 Core Application Views & Technical Foundation (Unnumbered List of 3)

* **Operations & Finance Command Center (Admin & Dispatcher Mobile/Web Console)**
  * **How It Looks on Mobile:** Sticky top status bar showing active buses, on-time rate, and flashing red SOS alerts, paired with a thumb-friendly 5-tab bottom navigation bar (`Dashboard`, `Live Map`, `Fleet & Maintenance`, `People & Routes`, `Finance & Support`) plus a slide-up action sheet for adding records quickly from your phone.
  * **How We Build It Under the Hood:** React + TypeScript + Tailwind CSS frontend talking to a Node.js + Express backend API and a persistent SQLite database (`data/mma_schoolbus.db`). Every update saved in Admin immediately reflects on the Driver and Parent screens in real time.
  * **Admin Superpowers in Phase 1:** Create and edit MMA corridors and stops, manage CNG/EV/Petrol/Diesel buses, log energy refills and workshop work orders, vet drivers from recruiting firms, enroll students, generate Naira (`₦`) invoices, dispatch standby buses during emergencies, and track net profitability.

* **Driver & Bus Matron Trip Console (Dedicated In-Bus Mobile View)**
  * **How It Looks on Mobile:** Built strictly for one-handed smartphone operation inside a bus—extra-large 48px+ tap buttons, high-contrast sunlight-readable status cards, zero tiny text, and a focused bottom bar (`Current Trip`, `Student Manifest`, `Pre-Trip Check`, `Log Fuel/Defect`, `SOS`).
  * **End-to-End Daily Shift Flow:** Select assigned morning pickup or afternoon drop-off run → complete mandatory 8-point Pre-Trip Mechanical & CCTV Checklist → tap `Start Run` → view next stop card with student count → tap `Boarded` or `Absent` per child in the morning (or verify the parent's 4-digit Pickup PIN before releasing a child in the afternoon) → broadcast live GPS location (via phone GPS or 1-tap corridor simulator) → tap `Complete Run` at MMA School or final drop-off.
  * **Instant Safety Controls:** A persistent red `SOS / Breakdown` button sits at the top of the screen during every active trip for 2-tap emergency reporting to Dispatch.

* **Parent & Guardian Live Portal (Dedicated Mobile View)**
  * **How It Looks on Mobile:** Clean consumer-grade mobile app layout with a 4-tab bottom bar (`Track Bus`, `My Children`, `Fees & Receipts`, `Helpdesk`) designed for fast morning check-ins.
  * **End-to-End Parent Experience:** Opens directly to the child's live bus status card (`Bus En Route — 2 Stops Away — ETA 6 mins`), interactive street map + vertical stop-by-stop progress bar, and live boarding/alighting timestamps (`Boarded at Ajao Estate — 06:48 AM`, `Arrived MMA Primary — 07:19 AM`).
  * **Self-Service Actions:** 1-tap `Mark Child Absent Today` toggle (instantly updates the Driver's manifest so the bus doesn't wait at the gate), view/manage the child's 4-digit Guardian Pickup PIN and allergy notes, view Naira (`₦`) termly fee balance, log bank transfer/card payments, view printable receipts, and message Customer Service.

---

## Part 2: Detailed Phase 1 Build Plan for All 10 Core Systems (Numbered List of 10)

1. **Route Planning and Optimization System**
   * **Screens & Mobile UI:** Stackable corridor cards with visual seat-capacity progress bars (e.g., `27 / 30 Seats Assigned`), AM/PM schedule tabs, and a step-by-step "Add / Edit Route & Stops" mobile drawer.
   * **Database & Logic:** Stores `routes` (route code, corridor name, target campus, morning start time, afternoon departure time, Lagos peak-hour traffic buffer in minutes, total km, assigned bus ID, driver ID, matron ID) and ordered `route_stops` (stop name, landmark description, GPS latitude/longitude, scheduled pickup & drop-off times).
   * **Optimization Features:** Automatically calculates stop-to-stop travel times plus Airport Road/Ikeja traffic buffers, flags over-capacity routes before a student is assigned, allows 1-tap stop reordering, and lets Dispatch apply a live traffic delay (`+10 mins`, `+15 mins`) that recalculates all downstream stop ETAs for parents.

2. **Fleet Management System (CNG, Electric, Petrol & Diesel Focus)**
   * **Screens & Mobile UI:** Filterable fleet cards (`All`, `CNG`, `EV`, `Fuel`, `Standby`), compliance countdown badges, a 30-second "Log Refuel / Recharge" mobile form, and an interactive **Multi-Energy Cost Comparison Card**.
   * **Database & Logic:** Stores `buses` (fleet code e.g. `MMA-BUS-01`, plate number, model, seat count, energy type: `CNG` / `EV` / `Petrol` / `Diesel`, odometer km, CCTV installed flag, insurance/roadworthiness/hackney expiry dates, live status) and `energy_logs` (bus ID, date, unit quantity in `SCM` for CNG, `kWh` for EV, or `Liters` for fuel, total Naira `₦` spent, odometer reading, filling/charging station).
   * **CNG & EV Intelligence:** Automatically computes real `₦ per km` for every bus, compares CNG and EV buses against Petrol/Diesel baselines, and includes an interactive **Fleet Conversion ROI Calculator** to model Naira savings as you expand the fleet.

3. **Driver Management System (Recruitment, Vetting & Incentives)**
   * **Screens & Mobile UI:** Staff roster cards split by `Drivers` and `Bus Matrons`, color-coded compliance pills (`Cleared`, `Renewal Due`, `Pending Vetting`), click-to-call phone links, and a **Monthly Safety & Punctuality Leaderboard**.
   * **Database & Logic:** Stores `staff` (full name, role, recruiting agency partner name, phone, emergency guarantor, FRSC license class & expiry, LASDRI certificate expiry, police background check status, medical/eye test status, base salary `₦`, safety score `0–100`, bonus eligibility).
   * **Operational Automation:** Automatically deducts or awards safety/punctuality points from real trip logs (pre-trip inspection completion, on-time arrival, zero safety incidents) to calculate each driver's monthly incentive payout transparently.

4. **Student Management System (Profiles, Medical & Pickup Security)**
   * **Screens & Mobile UI:** Fast-search student directory filterable by campus (`MMA Nursery/Primary` vs. `MMA Secondary`), route, or fee status; expandable student profile sheet with red medical/allergy alert banners and boarding history.
   * **Database & Logic:** Stores `students` (full name, class/arm, campus, linked parent ID, assigned route ID, assigned stop ID, ride plan: `Two-Way` / `AM Only` / `PM Only`, medical/allergy instructions, authorized alternate pickup person, and 4-digit Pickup Verification PIN) plus `daily_attendance` records.
   * **Safety Enforcement:** Highlights medical notes right on the Bus Matron's manifest card, syncs parent "Absent Today" notices instantly to the bus, and requires the 4-digit Guardian PIN (or logged override reason) before marking a student `Dropped Off` in the afternoon.

5. **Payment and Billing System (Naira `₦` Invoicing & Receipts)**
   * **Screens & Mobile UI:** Termly billing summary cards (`Total Billed`, `Collected`, `Pending/Overdue`), 1-tap "Generate Term Invoices" batch tool, parent invoice statement card, payment submission modal, and clean mobile-printable receipt screen.
   * **Database & Logic:** Stores `fee_plans` (Zone 1 / Zone 2 / Zone 3 rates for `Two-Way` vs `One-Way`, monthly vs termly options, sibling discount %) and `invoices` & `payments` (invoice number, student/parent ID, academic term, amount billed `₦`, discount `₦`, amount paid `₦`, balance `₦`, status: `Paid` / `Part-Paid` / `Unpaid` / `Overdue`, payment method: `Bank Transfer` / `Online Card` / `POS`, reference code, timestamp).
   * **Operational Link:** Displays a subtle fee-clearance badge on the student roster for Admin/Matrons and gives parents immediate digital receipts as soon as payment is recorded/verified.

6. **Safety, Security and Emergency Response System**
   * **Screens & Mobile UI:** Mandatory 8-toggle Pre-Trip Safety & CCTV screen on the Driver phone, high-visibility flashing red Emergency Alert banner across Admin screens when triggered, and a guided Incident Resolution drawer.
   * **Database & Logic:** Stores `pretrip_inspections` (bus ID, driver ID, timestamp, tyres/brakes/lights/horn/doors/first-aid/extinguisher/CCTV camera checks, pass/fail status, defect notes) and `safety_incidents` (incident type: `Breakdown` / `Accident` / `Traffic Gridlock` / `Medical` / `Security`, bus ID, route ID, live GPS coordinates, severity, standby rescue bus assigned, parent notification sent flag, resolution timestamp).
   * **Emergency Workflow:** Blocks trip start if critical safety checks fail; if an active bus triggers `SOS Breakdown`, Dispatch can tap **"Assign Standby Rescue Bus"** in one click—automatically transferring the remaining route stops and student manifest to the reserve bus and notifying parents on that corridor.

7. **Maintenance and Repair System (Partner Dealers & Mechanics HQ)**
   * **Screens & Mobile UI:** Partner Workshop directory cards, upcoming preventive service reminders (`Due in 450 km`), and a Kanban-style mobile status toggle (`Reported Defect` → `Booked at Workshop` → `Under Repair` → `Ready for Service`).
   * **Database & Logic:** Stores `partner_workshops` (company/HQ name, specialization e.g. `CNG Systems`, `EV Diagnostics`, `Toyota/Coaster Mechanical`, `AC & Electrical`, contact person, phone, agreed SLA hours) and `work_orders` (bus ID, workshop ID, category: `Scheduled Service` / `Inspection Defect` / `Emergency Repair`, description, parts cost `₦`, labor cost `₦`, date in, date out, status).
   * **Closed-Loop Integration:** Any defect flagged by a driver during morning pre-trip inspection automatically lands in the Maintenance queue; once repaired and costed in Naira (`₦`), the bus returns to `Active` status and the repair expense posts automatically to Financial Management.

8. **Digital Tracking and Monitoring System (Live Map & Subway Stop Tracker)**
   * **Screens & Mobile UI:** Touch-friendly interactive **Leaflet + OpenStreetMap** view centered on Murtala Muhammed Airport Schools & Ikeja corridors, paired with a lightweight vertical **Live Stop Timeline** directly underneath for low-bandwidth clarity.
   * **Database & Logic:** Stores `active_trips` (route ID, date, session `AM`/`PM`, status, current stop index, live `lat`/`lng`, speed km/h, last ping time) and per-stop arrival timestamps.
   * **Dual GPS Modes:** Supports **Real Device GPS** (when a driver/matron opens the app on their smartphone in the bus) AND an interactive **1-Tap Trip Simulator** so you can move buses along Ajao Estate, Ikeja GRA, Mafoluku, and Ogba corridors right inside the app to test and demonstrate live parent tracking and ETA updates.

9. **Customer Service System (Parent Helpdesk & Route Broadcasts)**
   * **Screens & Mobile UI:** WhatsApp-style clean ticket conversation threads on mobile, quick-filter pills (`Open`, `In Progress`, `Resolved`), plus a 1-tap **Route Broadcast Composer** with ready-made templates (*"Traffic delay on Airport Rd"*, *"Bus departing school now"*, *"Standby bus assigned"*).
   * **Database & Logic:** Stores `broadcast_alerts` (route scope or school-wide, message, urgency, sender, timestamp) and `support_tickets` & `ticket_messages` (parent ID, student ID, category: `Route/Stop Change` / `Lost Property` / `Billing` / `Service Feedback`, priority, status, full reply history, parent satisfaction rating `1–5`).
   * **Real-Time Sync:** Broadcasts immediately pop up on affected parents' home screens, while support replies stay organized per student instead of getting lost in personal phone chats.

10. **Financial Management and Data Analytics System (P&L, Budgets & KPIs)**
    * **Screens & Mobile UI:** Mobile-stacked executive metric cards, clean vertical bar/donut charts (sized specifically for portrait mobile screens), a Monthly Expense & Budget entry sheet, and a **Route-by-Route Profitability Card List**.
    * **Database & Logic:** Aggregates live revenue from `payments`, auto-imports energy spend from `energy_logs` and repair spend from `work_orders`, stores `operating_expenses` (salaries, agency fees, insurance/permits, parking/tolls) and `monthly_budgets`, and computes real-time operational KPIs.
    * **Decision-Making Insights:** Shows exact **Net Profit per Route (`₦`)**, **Cost per Student-Km (`₦`)**, **CNG/EV Savings vs. Fuel (`₦` & `%`)**, **Seat Utilization %**, **On-Time Arrival %**, and **Fee Collection Rate %**—giving you total command of both the fleet and the numbers on one screen.

---

## Ready-to-Build Confirmation
Once you review this Phase 1 blueprint, tell me if you approve it as-is or want any tweak to the **3 Role Views** or any of the **10 Systems**, and I will immediately build and launch the live working application for you.
