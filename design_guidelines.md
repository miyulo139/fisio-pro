# Design Guidelines - CRM Fisioterapia

## Design Approach: Monday.com-Inspired Modern Workspace
**Justification**: Healthcare productivity tool requiring data clarity, efficient workflows, and professional credibility with a fresh, modern feel inspired by monday.com's clean and colorful interface.

**Core Principles**:
- Clean, spacious layouts with generous whitespace
- Vibrant but professional use of color
- Clear visual hierarchy and organization
- Friendly yet professional aesthetic
- Efficient task completion pathways

## Color Palette

**Light Mode**:
- Primary: 210 100% 45% (Medical blue - trust and professionalism)
- Primary Hover: 210 100% 38%
- Sidebar BG: 210 95% 50% (Vibrant blue sidebar like monday.com)
- Sidebar Text: 0 0% 100% (White text on blue)
- Background: 0 0% 98%
- Surface: 0 0% 100%
- Border: 220 13% 91%
- Text Primary: 220 9% 15%
- Text Secondary: 220 9% 46%
- Success: 142 76% 36%
- Warning: 38 92% 50%

**Dark Mode**:
- Primary: 210 100% 60%
- Primary Hover: 210 100% 68%
- Sidebar BG: 210 90% 25% (Darker vibrant blue)
- Sidebar Text: 0 0% 100%
- Background: 220 13% 9%
- Surface: 220 13% 13%
- Border: 220 13% 20%
- Text Primary: 210 20% 98%
- Text Secondary: 215 16% 65%

## Typography

**Fonts**: Inter (primary), Roboto (data/numbers)

**Hierarchy**:
- Page Headers: 3xl font-bold
- Section Titles: 2xl font-semibold
- Card Headers: xl font-semibold
- Body Text: base font-normal
- Data Labels: sm font-medium
- Numbers/Stats: 3xl/4xl font-bold (Roboto)

## Layout System

**Spacing Units**: Generous spacing (6, 8, 12, 16, 20, 24) for breathing room

**Grid Structure**:
- Vibrant colored sidebar: Fixed 16rem width
- Main content: Full width with p-6 lg:p-8
- Dashboard cards: grid with gap-6
- Generous padding throughout

## Core Components

**Sidebar (Monday.com style)**:
- Vibrant blue background
- White text and icons
- Active state: Slightly lighter blue with subtle glow
- Hover state: Subtle white overlay
- Section dividers with subtle white lines
- Logo area at top with brand color

**Dashboard Stats Cards**:
- Clean white cards with subtle border
- Large numeric display (3xl font-bold)
- Colored icon indicators (matching category)
- Hover effect: subtle shadow elevation
- More rounded corners (lg)

**Headers**:
- Larger, bolder page titles
- Breadcrumb or context indicators
- Action buttons prominently displayed
- Clean horizontal dividers

**Data Tables**:
- Clean borders between rows
- Rounded corners on container
- Hover state: light background
- Action buttons: colored, rounded
- More visual separation

**Buttons**:
- More rounded (rounded-lg)
- Bold text
- Generous padding
- Vibrant primary color
- Ghost variants for secondary actions

**Navigation**:
- Fixed left sidebar with vibrant background
- White icons and text
- Active state: lighter background
- Smooth transitions
- Grouped menu items with labels

## Interaction Patterns

**Micro-interactions**:
- Smooth hover transitions
- Subtle scale on important elements
- Color changes on interactive elements
- Toast notifications with colors
- Loading states with animations

**Animations**:
- Smooth page transitions
- Card entrance animations
- Subtle hover effects throughout

## Key Screens Layout

**Dashboard**:
- Full-width header with greeting
- 4-stat summary cards with generous spacing
- Charts and graphs in clean containers
- Recent activity in organized table

**Patient Management**:
- Search bar with filters
- Grid or list toggle
- Cards with patient info
- Quick actions always visible

**Calendar**:
- Full calendar view
- Color-coded appointments
- Easy navigation
- Side panel for details

## Images

No hero images - productivity-focused application. Use icons and data visualization.

**Icon System**: Lucide React icons for consistency.
