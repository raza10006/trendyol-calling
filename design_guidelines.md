# DialFlow - AI Voice Calling Platform Design Guidelines

## Design Approach

**Selected System:** Linear/Vercel-inspired modern SaaS dashboard
**Justification:** This is a utility-focused application requiring efficiency and clarity over visual storytelling. Drawing from Linear's precision and Vercel's clean aesthetics for a professional B2B tool.

**Key Principles:**
- Functional clarity over decorative elements
- Single-purpose interface focused on making calls quickly
- Professional trust-building through restraint and precision

## Typography System

**Font Family:** Inter (via Google Fonts CDN)
- Headings: 600 weight
- Body: 400 weight  
- UI elements: 500 weight

**Scale:**
- Page title: text-2xl (24px)
- Section headers: text-lg (18px)
- Body/inputs: text-base (16px)
- Labels/meta: text-sm (14px)
- Captions: text-xs (12px)

## Layout System

**Spacing Units:** Consistent use of 4, 6, 8, 12, 16, 24 (p-4, gap-6, space-y-8, etc.)

**Container Structure:**
- Full-height application: min-h-screen
- Max-width constraint: max-w-6xl mx-auto
- Main content padding: p-8
- Component spacing: space-y-6 for vertical stacks

## Core Application Layout

**Primary Interface (No Hero - This is a Dashboard):**

1. **Header Bar** (fixed top, full-width)
   - Logo left, navigation center (Dashboard, Call History, Settings)
   - Account dropdown right with user avatar
   - Border bottom for separation
   - Height: h-16, padding px-8

2. **Main Content Area** (centered, spacious)
   - Two-column grid on desktop (lg:grid-cols-3, gap-8)
   - Left column (col-span-2): Primary calling interface
   - Right column (col-span-1): Live call status/recent activity

3. **Primary Calling Card** (hero element of the app)
   - Large centered card with generous padding (p-12)
   - Phone number input (large, prominent): h-14, text-lg
   - Format helper text below input
   - Call configuration (collapsible): Voice selection dropdown, script/prompt textarea
   - Primary CTA button: Large (h-14, text-lg), full-width with icon (phone)
   - Visual hierarchy through spacing and size, not decoration

4. **Activity Sidebar**
   - Live call status indicator (if call active)
   - Recent calls list (compact cards, each with: number, timestamp, duration, status badge)
   - Quick stats: Total calls today, success rate, average duration

5. **Call History Section** (below main interface or separate tab)
   - Filterable table: columns for Number, Status, Duration, Timestamp, Actions
   - Status badges with semantic meaning (Success: green, Failed: red, In Progress: blue)
   - Row hover states for interactivity
   - Pagination controls at bottom

## Component Library

**Cards:**
- Border with subtle shadow
- Rounded corners: rounded-lg
- Padding: p-6 for standard, p-8 for primary card
- Background: Plain white/elevated surface

**Input Fields:**
- Border with focus ring
- Height: h-12 for standard, h-14 for primary phone input
- Padding: px-4
- Font size: text-base
- Clear error/success states with border color changes

**Buttons:**
- Primary: Large h-12, rounded-lg, font-medium
- Secondary: Outlined variant, same sizing
- Icon buttons: Square, h-10 w-10 for utility actions
- Hover states: Subtle scale or opacity shift

**Status Badges:**
- Pill shape: rounded-full, px-3 py-1
- Small text: text-xs font-medium
- Semantic variants: success, error, warning, info

**Tables:**
- Minimal borders (border-b on rows only)
- Hover row highlight
- Compact spacing: py-3 px-4 in cells
- Sticky header on scroll

**Dropdowns/Selects:**
- Match input styling
- Custom arrow icon (Heroicons chevron-down)
- Animated open/close

## Navigation Structure

**Top Navigation:**
- Dashboard (home/calling interface)
- Call History (detailed logs)
- Settings (API keys, voice preferences, billing)
- Simple, clear labels

**In-app Navigation:**
- Breadcrumbs when needed (Settings > API Configuration)
- Tab patterns for multi-section areas

## Icons

**Library:** Heroicons (via CDN)
**Usage:**
- Phone icon for call button
- Clock for call history
- Settings gear for configuration
- Check/X for status indicators
- Chevrons for dropdowns and navigation

## Images Section

**No Hero Image Required** - This is a functional application dashboard, not a marketing page.

**Optional Decorative Elements:**
- Empty state illustrations for "No recent calls" (simple line art)
- Small icons/avatars for voice selection dropdown
- Waveform visualization during active calls (library-based, e.g., wavesurfer.js)

## Responsive Behavior

**Desktop (lg+):** Two-column layout with sidebar
**Tablet (md):** Stacked layout, sidebar becomes collapsible drawer
**Mobile:** Single column, simplified navigation menu (hamburger), streamlined call interface

**Mobile Priority:** Phone input and call button prominently featured, history accessible via tab navigation

## Animation Guidelines

**Minimal, Purposeful Motion:**
- Button press feedback (subtle scale)
- Call status transitions (fade in/out)
- Loading states during API calls (spinner)
- **No scroll animations, parallax, or decorative motion**

## Key Differentiators

- **Speed to action:** Phone input is immediately visible, no scrolling required
- **Clean data density:** History and stats presented clearly without clutter  
- **Professional restraint:** Avoiding flashy animations or excessive decoration
- **Trust through simplicity:** Every element serves the core function of making calls efficiently