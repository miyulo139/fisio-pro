# Design Guidelines - CRM Fisioterapia

## Design Approach: Material Design System
**Justification**: Healthcare productivity tool requiring data clarity, efficient workflows, and professional credibility. Material Design provides robust patterns for data-dense applications with excellent information hierarchy.

**Core Principles**:
- Clinical professionalism with approachable warmth
- Data clarity above decorative elements
- Efficient task completion pathways
- Trust-building through consistency

## Color Palette

**Light Mode**:
- Primary: 210 100% 45% (Medical blue - trust and professionalism)
- Primary Hover: 210 100% 38%
- Background: 0 0% 98%
- Surface: 0 0% 100%
- Border: 220 13% 91%
- Text Primary: 220 9% 15%
- Text Secondary: 220 9% 46%
- Success: 142 76% 36% (completed sessions)
- Warning: 38 92% 50% (scheduling conflicts)

**Dark Mode**:
- Primary: 210 100% 60%
- Primary Hover: 210 100% 68%
- Background: 220 13% 9%
- Surface: 220 13% 13%
- Border: 220 13% 20%
- Text Primary: 210 20% 98%
- Text Secondary: 215 16% 65%

## Typography

**Fonts**: Inter (primary), Roboto (data/numbers)

**Hierarchy**:
- Dashboard Headers: 2xl/3xl font-semibold
- Section Titles: xl font-medium
- Card Headers: lg font-medium
- Body Text: base font-normal
- Data Labels: sm font-medium uppercase tracking-wide
- Numbers/Stats: 3xl/4xl font-bold (Roboto)

## Layout System

**Spacing Units**: Tailwind 4, 6, 8, 12, 16 (consistent rhythm)

**Grid Structure**:
- Sidebar navigation: Fixed 64 (collapsed) / 256px (expanded)
- Main content: max-w-7xl with px-6 lg:px-8
- Dashboard cards: grid-cols-1 md:grid-cols-2 lg:grid-cols-3
- Stats summary: 4-column grid on desktop

## Core Components

**Dashboard Stats Cards**:
- Elevated surface with subtle shadow
- Large numeric display (4xl Roboto Bold)
- Icon indicator (left-aligned, muted primary)
- Label below number (sm uppercase)
- Trend indicator with arrow (success/warning colors)

**Data Tables**:
- Zebra striping for row distinction
- Sticky header on scroll
- Hover state on rows (subtle background change)
- Action buttons right-aligned
- Sortable column headers with icon indicators

**Calendar/Schedule View**:
- Week/Month toggle tabs
- Time slots in 30min increments
- Color-coded appointment blocks
- Drag-to-reschedule capability (visual feedback)
- Current time indicator line

**Forms (Patient/Appointment)**:
- Floating labels on focus
- Clear validation states (border colors)
- Grouped related fields with dividers
- Action buttons bottom-right
- Auto-save indicator

**Charts (Statistics)**:
- Bar charts for daily sessions (Chart.js/Recharts)
- Line graph for monthly revenue trend
- Donut chart for treatment type distribution
- Neutral gray palette with primary accent
- Clean axis labels, gridlines at 25% opacity

**Navigation**:
- Fixed left sidebar with icons + labels
- Active state: primary background, white text
- Collapsed mode shows only icons
- Section headers (uppercase, xs, text-secondary)

**Modals/Drawers**:
- Slide-in from right for forms (w-96/w-full)
- Center modal for confirmations (max-w-md)
- Overlay backdrop: bg-black/50
- Smooth transitions (300ms ease)

## Interaction Patterns

**Micro-interactions**:
- Subtle scale on card hover (scale-102)
- Smooth transitions on all state changes
- Loading skeleton screens for data fetch
- Toast notifications bottom-right

**Animations**: Use sparingly
- Page transitions: Fade in main content (200ms)
- Card entrance: Stagger by 50ms
- No decorative animations

## Key Screens Layout

**Dashboard**:
- 4-stat summary top (patients, revenue, sessions, avg/day)
- 2-column below: Revenue chart (left 2/3) + Quick actions (right 1/3)
- Recent appointments table bottom full-width

**Patient Management**:
- Search/filter bar top
- Patient cards grid (3 columns desktop)
- Quick add FAB bottom-right

**Calendar**:
- Month selector top-left
- Week/Day view toggle top-right
- Time grid fills remaining height
- Side panel for appointment details

## Images

No hero images - utility-focused application. Use icons and data visualization exclusively.

**Icon System**: Material Icons (via CDN) for consistency with design system.