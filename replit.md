# guIA - CRM para Fisioterapeutas

### Overview
guIA is a comprehensive web-based Customer Relationship Management (CRM) application designed specifically for physiotherapists. It enables efficient management of patients, appointment scheduling, statistical visualization, exercise assignment, and patient feedback collection. The project aims to streamline clinic operations, improve patient engagement, and provide valuable insights into practice performance.

### User Preferences
I prefer detailed explanations.
Ask before making major changes.
I want iterative development.

### System Architecture

#### UI/UX Decisions
The design is inspired by Monday.com, featuring a fresh turquoise/aqua green palette.
- **Sidebar**: Dark grayish-blue (`#5D737E`) with white icons.
- **Typography**: Large headers (4xl) and generous spacing (p-8).
- **Primary Palette**:
    - **Primary**: Turquoise (`#64B6AC`) for main actions.
    - **Secondary**: Light Cyan (`#C0FDFB`) for secondary elements.
    - **Muted**: Mint Green (`#DAFFEF`) for backgrounds.
    - **Card**: Pure White (`#FCFFFD`) for cards.
- **Components**: Shadcn UI + Tailwind CSS.
- **Charts**: Recharts with harmonious green/turquoise palette.
- **Dark Mode**: Automatic adaptation maintaining color harmony.

#### Technical Implementations
- **Stack**: React + TypeScript + Express + Vite.
- **UI**: Shadcn/ui + Tailwind CSS.
- **Icons**: Lucide React.
- **Routing**: Wouter.
- **State Management**: TanStack Query.
- **Forms**: React Hook Form + Zod.
- **API**: RESTful API with Express, all endpoints under `/api/*`.
- **Pricing**: Fixed session price of S/150 (Peruvian Soles).

#### Feature Specifications
- **Dashboard**: Key statistics (total patients, revenue from paid appointments, sessions), monthly revenue chart, weekly occupancy, patient feedback graph by category (Attention, Facilities, Results, Punctuality, Communication), recent appointments. Revenue updates automatically on payment status change.
- **Patient Management**: Full patient registration, search, alphabetical listing. Detailed patient view includes full information, upcoming appointments, complete treatment history, per-appointment payment status toggle, editable treatment notes, and statistical summary (total appointments, completed, total revenue, pending).
- **Multi-Therapist Support**: Multiple physiotherapists with individual schedules and colors. Therapist management in Configuración page. Each appointment is assigned to a specific therapist. Each therapist can attend 2 patients per 40-min time slot. Configurable availability schedule per therapist (day of week, start/end time) in Configuración. Appointment dialogs filter time slots based on therapist availability.
- **Appointment Management**: Weekly schedule view (days as columns, each time slot cell shows 2 spaces per therapist with color-coding) and daily view with monthly calendar. Individual and multi-appointment scheduling. 40-minute session slots. A 4-step wizard for multiple appointments:
    1.  **Patient**: Select patient, therapist, and session price.
    2.  **Dates**: Interactive calendar (`react-day-picker`) with multi-date selection, availability indicators, and existing appointment counts.
    3.  **Times**: Assign times for selected dates (40-min intervals: 08:00-19:20), showing available slots per therapist and marking occupied times as disabled.
    4.  **Review**: Final confirmation with summary, therapist info, real-time conflict detection, and auto-calculated total.
    - Fixed footer with contextual navigation buttons for the wizard.
    - Google Calendar integration for automatic sync (OAuth 2.0, event creation/update/deletion, reminders). Events include therapist name.
    - Weekly view: Mon-Sat grid, each cell shows 2 spaces per therapist (color-coded), filter by therapist.
    - Daily view, appointment statuses (scheduled, completed, cancelled), daily revenue summary.
    - Advanced filters: By patient, therapist, date range, with clear filter button.
    - Group editing: Multi-selection with checkboxes, "Select All/Deselect All", group actions (complete, cancel, delete), confirmation dialogs, auto-reset on filter/date change.
    - Clinic hours: Mon-Fri 8:00-20:00, Sat 8:00-12:40 (Peru timezone UTC-5).
- **Exercise Library**: Catalog of therapeutic exercises, filters by category, search, multi-selection, assignment to patients. Categories: Cervical, Lumbar, Knee, Ankle, Shoulder. Difficulty levels: Easy, Moderate, Advanced.
- **Patient Portal**: Exclusive view for patients to access assigned exercises with custom images, track progress, and mark completed exercises. Includes 6 custom exercise images.

- **WhatsApp Chatbot**: AI-powered chatbot for patient communication via WhatsApp (Twilio integration).
  - Natural language processing with OpenAI (gpt-5-mini for chat, gpt-4o-mini-transcribe for audio)
  - Intent classification: schedule, reschedule, cancel, payment, faq, greeting, unknown
  - Audio transcription: Patients can send voice messages
  - Image support: Patients can send photos (payment receipts, prescriptions)
  - FAQ-powered responses: Customizable knowledge base for common questions
  - Cancellation policy tracking: After 2 cancellations/reschedules, subsequent ones deduct from session pack
  - Session packs: 10 sessions for S/1,500 (individual session S/150)
  - Personality: Acts as "guIA", a warm human-like receptionist (uses tuteo, natural expressions)
  - Working hours: Mon-Sat, 7:00 AM - 7:00 PM (Peru timezone UTC-5)
- **Medical Professionals**: Manage doctors and licensed professionals who provide medical evaluations/diagnostics.
  - Configurable availability schedule per professional (day of week, start/end time)
  - MedicalScheduleView: Weekly grid showing availability and appointments per professional
  - 1 patient per professional per 15-min slot
  - Roles: doctor, licensed
- **Parking System**: 3 parking spots reservable alongside therapy appointments.
  - ParkingScheduleView: Weekly grid showing reservation status per spot
  - Parking reservation checkbox in appointment creation dialog
  - 1 reservation per spot per 40-min slot
  - Linked to therapy appointments via appointmentId FK
- **Configuración page**: Admin panel for FAQ management (CRUD, toggle active/inactive, categories), medical professionals management (CRUD + availability schedule editor), parking spots management (CRUD)
- **Citas page tabs**: Fisioterapia | Médicos | Estacionamiento tab switcher
- **WhatsApp page**: View all patient conversations, read message history, send manual replies

#### System Design Choices
- **Backend Architecture**: PostgreSQL with Drizzle ORM.
- **Database Schema**: Sixteen main tables: `patients`, `therapists`, `therapist_availability`, `appointments` (with therapistId FK), `exercises`, `patient_exercises`, `patient_feedback`, `google_calendar_settings`, `session_packs`, `faqs`, `whatsapp_conversations`, `whatsapp_messages`, `medical_professionals`, `medical_availability`, `medical_appointments`, `parking_spots`, `parking_reservations`.
- **API Endpoints**: Comprehensive RESTful API for CRUD operations on patients, therapists, appointments, exercises, patient-exercise assignments, patient feedback, FAQs, session packs, and WhatsApp conversations. Dedicated endpoints for dashboard statistics, feedback statistics, Google Calendar OAuth, and Twilio WhatsApp webhook.
  - Therapist Endpoints: `GET/POST /api/therapists`, `GET/PATCH/DELETE /api/therapists/:id`
  - Therapist Availability Endpoints: `GET /api/therapist-availability/:therapistId`, `GET /api/therapist-availability`, `PUT /api/therapist-availability/:therapistId`
- **Frontend-Backend Integration**: TanStack Query for data fetching with automatic caching. Optimized mutations for patient details (e.g., `updateNotesMutation` invalidates only patient history, `updatePaymentMutation` invalidates patient history and dashboard). Zod for validation on both frontend and backend.
- **Data Seeding**: Includes example data: 12 patients, multiple appointments, categorized exercises, patient feedback, 6 default FAQs.

### External Dependencies
- **Database**: PostgreSQL (with Drizzle ORM).
- **Google Calendar API**: Integrated using Replit's Google Calendar connector. Automatically handles OAuth authentication. Features:
  - **Bidirectional sync**: Appointments sync both ways between guIA and Google Calendar
  - **Real-time sync (webhooks)**: When app is deployed, enables instant sync via Google Calendar push notifications
  - **Polling fallback**: If webhooks not available, syncs every 2 minutes
  - Event updates: Changes to appointments are reflected in calendar events
  - Event deletion: Cancelled/deleted appointments are removed from calendar (and vice versa)
  - Safety checks: Prevents mass deletion if API returns empty results
  - API Endpoints:
    - `GET /api/google-calendar/status` - Check connection status
    - `GET /api/google-calendar/events` - List upcoming events
    - `GET /api/google-calendar/events/range?startDate=&endDate=` - List events in date range
    - `POST /api/google-calendar/sync` - Trigger manual sync
    - `GET /api/google-calendar/sync-status` - Get sync status and webhook info
    - `POST /api/google-calendar/webhook` - Receive Google Calendar notifications (webhook endpoint)
    - `POST /api/google-calendar/webhook/setup` - Enable real-time sync (requires deployed app)
    - `DELETE /api/google-calendar/webhook` - Disable real-time sync
- **Twilio WhatsApp API**: Integrated using Replit's Twilio connector. Features:
  - Inbound message webhook (`POST /api/whatsapp/webhook`)
  - AI-powered auto-responses using OpenAI
  - Audio transcription for voice messages
  - API Endpoints:
    - `GET /api/whatsapp/status` - Check Twilio connection status
    - `GET /api/whatsapp/conversations` - List all conversations
    - `GET /api/whatsapp/conversations/:id/messages` - Get messages for a conversation
    - `POST /api/whatsapp/send` - Send manual message from admin
    - `POST /api/whatsapp/webhook` - Twilio inbound message webhook
    - `POST /api/whatsapp/status-callback` - Twilio message status callback
  - FAQ Endpoints:
    - `GET /api/faqs` - List all FAQs
    - `POST /api/faqs` - Create FAQ
    - `PATCH /api/faqs/:id` - Update FAQ
    - `DELETE /api/faqs/:id` - Delete FAQ
  - Session Pack Endpoints:
    - `GET /api/session-packs/:patientId` - Get packs for patient
    - `POST /api/session-packs` - Create session pack
    - `PATCH /api/session-packs/:id` - Update session pack
- **OpenAI API**: Used via Replit AI Integrations (no separate API key needed). Models:
  - `gpt-5-mini` - Chat responses and intent classification
  - `gpt-4o-mini-transcribe` - Audio transcription