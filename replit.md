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
- **Pricing**: Fixed session price of $150.

#### Feature Specifications
- **Dashboard**: Key statistics (total patients, revenue from paid appointments, sessions), monthly revenue chart, weekly occupancy, patient feedback graph by category (Attention, Facilities, Results, Punctuality, Communication), recent appointments. Revenue updates automatically on payment status change.
- **Patient Management**: Full patient registration, search, alphabetical listing. Detailed patient view includes full information, upcoming appointments, complete treatment history, per-appointment payment status toggle, editable treatment notes, and statistical summary (total appointments, completed, total revenue, pending).
- **Appointment Management**: Visual monthly calendar, individual and multi-appointment scheduling. A 4-step wizard for multiple appointments:
    1.  **Patient**: Select patient and session price.
    2.  **Dates**: Interactive calendar (`react-day-picker`) with multi-date selection, availability indicators, and existing appointment counts.
    3.  **Times**: Assign times for selected dates (8:00-18:30 in 30min intervals), showing available slots and marking occupied times as disabled.
    4.  **Review**: Final confirmation with summary, real-time conflict detection, and auto-calculated total.
    - Fixed footer with contextual navigation buttons for the wizard.
    - Google Calendar integration for automatic sync (OAuth 2.0, event creation/update/deletion, reminders).
    - Daily view, appointment statuses (scheduled, completed, cancelled), daily revenue summary.
    - Advanced filters: By patient, date range, with clear filter button.
    - Group editing: Multi-selection with checkboxes, "Select All/Deselect All", group actions (complete, cancel, delete), confirmation dialogs, auto-reset on filter/date change.
- **Exercise Library**: Catalog of therapeutic exercises, filters by category, search, multi-selection, assignment to patients. Categories: Cervical, Lumbar, Knee, Ankle, Shoulder. Difficulty levels: Easy, Moderate, Advanced.
- **Patient Portal**: Exclusive view for patients to access assigned exercises with custom images, track progress, and mark completed exercises. Includes 6 custom exercise images.

#### System Design Choices
- **Backend Architecture**: PostgreSQL with Drizzle ORM.
- **Database Schema**: Six main tables: `patients`, `appointments`, `exercises`, `patient_exercises`, `patient_feedback`, `google_calendar_settings`.
- **API Endpoints**: Comprehensive RESTful API for CRUD operations on patients, appointments, exercises, patient-exercise assignments, patient feedback. Dedicated endpoints for dashboard statistics, feedback statistics, and Google Calendar OAuth.
- **Frontend-Backend Integration**: TanStack Query for data fetching with automatic caching. Optimized mutations for patient details (e.g., `updateNotesMutation` invalidates only patient history, `updatePaymentMutation` invalidates patient history and dashboard). Zod for validation on both frontend and backend.
- **Data Seeding**: Includes example data: 12 patients, multiple appointments, categorized exercises, patient feedback.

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