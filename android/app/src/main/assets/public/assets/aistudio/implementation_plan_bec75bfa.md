# Attendance Pro — Offline-First Mobile Attendance Studio

Attendance Pro is an installable, 100% offline-first Progressive Web App designed for rapid classroom attendance taking and instant WhatsApp-ready reporting. It supports four synchronized marking workflows—Manual keyboard entry, Tinder-style swipe cards, a 3-state tap-chip grid, and a customizable Result & History hub—organized cleanly by semester with automatic weekly timetable detection.

## User Review & Critical Decisions

> [!IMPORTANT] All core product preferences were confirmed during discovery and are locked into this plan. No unresolved blockers remain before execution.

- **Visual Theme & Color Posture (Confirmed)**: Daylight Studio aesthetic featuring a persistent Light and Dark mode toggle, crisp neutral surfaces, and an indigo accent paired with accessible emerald/rose semantic indicators.
- **Default Landing Tab (Confirmed)**: Launches directly into **Manual Keyboard Entry** for fastest single-handed typing, while allowing users to choose any of the four tabs as their default in Settings.
- **Smart Auto-Selection Logic (Confirmed)**: On launch or new session, checks the user's **Weekly Timetable** for the current day and active/recently ended class first, falling back to the **nearest ending/ended time slot** when no timetable entry matches.
- **First-Time Onboarding (Confirmed)**: Presents a **skippable multi-step setup wizard** (Batch, Branch, Semester, Subjects, Time Slots, Roll Numbers, and optional Weekly Schedule) with a one-tap **Load Sample Preset** option so users can either configure from scratch or explore immediately.

---

## 1. Overview & Core Concept

- **What It Does**: Replaces paper roll calls and error-prone manual message typing with a mobile-first digital attendance studio. Users mark attendance via keyboard entry, swipeable cards, or tap chips, and immediately generate a formatted, reorderable summary ready to copy or share to WhatsApp—while building an editable, semester-isolated history log on their device.
- **Target Audience / Persona**: Class representatives, teaching assistants, and instructors on Android/iOS phones who take attendance right before or right after a lecture ends (e.g., 1:55 PM or 2:10 PM for a 1:00–2:00 PM slot) and post formatted absentee/presentee lists to class messaging groups.
- **Key Value**: Cuts end-of-class attendance & reporting time to seconds, eliminates cross-semester data mix-ups, handles irregular/dropped student rolls gracefully, and operates reliably in zero-connectivity classrooms with zero data collection.

---

## 2. User Experience & Visual Design

### Key User Flows

1. **First Launch & Skippable Onboarding**:
   - Users see a welcoming setup flow with the custom friendly hat-and-check SVG emblem and an option to **Load Sample Preset** or **Skip Setup** at any step.
   - Step 1 collects optional Academic Context (Institute Name, Batch such as `2024-27`, Branch, and Semester `1`–`8`).
   - Step 2 configures Subjects and 1-hour Time Slots (pre-populated with standard morning/afternoon slots, editable).
   - Step 3 adds Students via **Batch Range** (`1` to `60` with optional prefix) and/or **Individual Custom Rolls** (e.g., `2023-C-3`), with active/disabled toggles.
   - Step 4 optionally maps a **Weekly Timetable** (Day + Time Slot → Subject) for zero-tap pre-selection later.
2. **Instant Marking Across Four Synchronized Modes**:
   - **Manual Mode (Default Tab)**: Auto-focused input built for virtual phone keyboards. Typing a roll number and pressing `Enter` immediately marks the student **Present**, clears the field for the next number, and logs the entry below with quick Present/Absent/Undo controls. Users can also mark **Absent** explicitly or quick-add an unlisted roll on the spot.
   - **Serial Swipe Mode**: Presents one active roll number card at a time. Users swipe right (or tap **Present**) / swipe left (or tap **Absent**) to mark and auto-advance, or swipe/tap **Back / Forward** to review and correct earlier students.
   - **Grid Chips Mode**: Displays all active roll numbers in a dense, thumb-friendly responsive grid. Tapping a chip cycles cleanly through **1st tap: Present (`P`) → 2nd tap: Absent (`A`) → 3rd tap: Unmarked (`—`)**. Disabled students are automatically hidden.
   - **Result & History Mode**: Shows Date (defaults to today), Time Slot (auto-selected via Timetable or nearest slot, plus inline Custom Time), Subject (with inline **+ New / Custom Subject** creation on the spot), and **Presentees / Absentees** toggle with separate counts. Below lies the live copyable preview, reorderable template editor, **Copy**, **Copy & Reset**, **Share**, and the **Semester-Wise Editable History** list.
3. **Sidebar & Settings Drawer**:
   - Slide-over navigation drawer providing: **Semester Switcher & Profile Manager**, **Batch & Individual Student Manager** (with enable/disable toggles), **Subjects**, **Time Slots**, **Weekly Timetable Builder**, **Default Launch Tab** preference, **Light/Dark Theme Toggle**, and **Install App (PWA)** trigger.

### Visual Identity & Theme

- **Aesthetic Direction**: **Daylight Studio**—tactile, calm, daylight-legible utility inspired by modern mobile productivity notebooks and the playful gradient hat brand mark.
- **Color Palette & Mood**:
  - *60% Neutral Canvas*: Crisp Cool Alabaster (`--bg-canvas: #F8FAFC`) in Light Mode; Deep Midnight Slate (`--bg-canvas: #0B1120`) in Dark Mode.
  - *30% Structural Surfaces*: Pure White (`#FFFFFF`) / Elevated Slate (`#111827`) with subtle `1px` hairline dividers (`#E2E8F0` / `#1E293B`), avoiding nested card-within-card clutter.
  - *10% Accent & Semantic States*: Indigo (`#4F46E5` light / `#6366F1` dark) for primary actions and active navigation; accessible Emerald (`#059669`) paired with `P` / check badges for Present, and Rose (`#E11D48`) paired with `A` / cross badges for Absent.
- **Typography & Hierarchy**:
  - *Display / Headings*: `Plus Jakarta Sans` (SemiBold 600 / Bold 700) for crisp headers and roll-card numbers.
  - *Body & Controls*: `DM Sans` (Regular 400 / Medium 500) for effortless mobile scanning.
  - *Data & Report Output*: `JetBrains Mono` with `tabular-nums` for roll grids, timestamps, counts, and the monospace WhatsApp report preview.
- **Component Styling & Layout**:
  - Mobile-first thumb-zone ergonomics (`44px+` minimum hitboxes, bottom tab bar within the 15% sticky viewport cap) that expands gracefully on tablet and desktop screens into a spacious two-column workspace (active marking studio alongside live summary/recent activity) rather than a narrow floating strip.
  - Clean unboxed metadata (`·` separators) instead of static pill clutter; single-line controls (`whitespace-nowrap`); no decorative pulsing dots or thick left accent bars.
- **Interactive Feedback & Motion**:
  - Smooth spring-like swipe card translation and tilt during drag, tactile `scale-[0.97]` tap feedback settling within `150ms`, non-intrusive bottom toast notifications, and clear empty/offline states.

---

## 3. Key Product Decisions & Trade-Offs

- **Offline Device Storage & Semester Isolation**
  - *Chosen Approach*: Strictly client-side `localStorage` persistence partitioned by active Semester Profile ID, paired with a Workbox-powered Service Worker (`vite-plugin-pwa`) for full offline app shell caching.
  - *Why*: Fulfills the zero-data-collection, offline-first classroom requirement with zero network latency, while keeping Semester 1, 2, 3, etc. completely isolated (students, subjects, timetable, and history never collide).
  - *Alternatives Considered*: Cloud database (Firestore/SQL)—rejected because the user explicitly requires an offline, private, no-data-collection device experience.
- **Auto-Selection Priority (Timetable → Nearest Slot)**
  - *Chosen Approach*: Evaluate the current weekday against the user's Weekly Timetable first (matching a slot currently in progress or ended within the last ~35 minutes). If no scheduled class matches, fall back to finding the nearest ending/recently ended slot from the user's saved Time Slots list.
  - *Why*: Matches real classroom timing where attendance is taken slightly before a lecture ends (e.g., 1:50 PM) or shortly after the lecturer leaves (e.g., 2:10 PM) for a 1:00–2:00 PM class.
  - *Alternatives Considered*: Strict start-time matching—rejected because it jumps prematurely to the next hour if attendance is taken 5 minutes after class ends.
- **Reorderable Copy Template Engine**
  - *Chosen Approach*: Model the Result message as an ordered array of template blocks (Institute Name, Header Title, Blank Spacer, Date, Time Slot, Subject, Branch/Semester/Batch, Roll List, Student Count, Custom Footer) with up/down/drag handle controls, visibility toggles, and inline text editing.
  - *Why*: Gives every user full control over their department's exact WhatsApp format without brittle regex or code edits, while shipping with a clean default matching the requested format.
  - *Alternatives Considered*: Fixed hardcoded string template—rejected because users often need institute headers, semester lines, or footer removal.
- **True PWA Installability & Custom SVG Brand Icon**
  - *Chosen Approach*: Craft a friendly, recognizable inline/public SVG icon (playful sunlit academic cap/hat with a crisp check motif inspired by the attached logo) alongside compliant 192px, 512px, maskable, and Apple Touch PNG icons, wired with an in-app Install App prompt in the header/drawer and offline status indicator.
  - *Why*: Enables one-tap installation onto Android home screens to behave like a native offline Android app.

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

### Architecture & Component Diagram

```text
┌───────────────────────────────────────────────────────────────────────────┐
│                         Browser / Installed PWA                           │
│                                                                           │
│  ┌─────────────────────────┐          ┌────────────────────────────────┐  │
│  │   Service Worker (PWA)  │          │   Device Storage (localStorage)│  │
│  │  Workbox Offline Cache  │          │  • Semester Profiles (Isolated)│  │
│  └────────────┬────────────┘          │  • Active Session Marks        │  │
│               │                       │  • Timetable & Report Template │  │
│               ▼                       │  • Theme & Default Tab Prefs   │  │
│  ┌────────────────────────────────────┴────────────────────────────────┐  │
│  │                     App State & Context Provider                    │  │
│  │   Auto-Slot Resolver · Semester Isolation · History · Copy/Reset    │  │
│  └──┬──────────────────┬──────────────────┬───────────────────────┬────┘  │
│     │                  │                  │                       │       │
│     ▼                  ▼                  ▼                       ▼       │
│  ┌────────┐      ┌───────────┐      ┌───────────┐         ┌────────────┐  │
│  │Top Bar │      │ Onboarding│      │ 4 Marking │         │  Sidebar   │  │
│  │& Theme │      │  Wizard   │      │   Views   │         │  Settings  │  │
│  │& Install      │(Skippable)│      │           │         │  Drawer    │  │
│  └────────┘      └───────────┘      └─────┬─────┘         └────────────┘  │
│                                           │                               │
│                  ┌────────────┬───────────┼───────────┬────────────┐      │
│                  ▼            ▼           ▼           ▼            │      │
│             ┌─────────┐  ┌─────────┐ ┌─────────┐ ┌──────────┐      │      │
│             │ Manual  │  │ Serial  │ │  Grid   │ │ Result & │      │      │
│             │Keyboard │  │  Swipe  │ │  Chips  │ │ History  │      │      │
│             └─────────┘  └─────────┘ └─────────┘ └──────────┘      │      │
└───────────────────────────────────────────────────────────────────────────┘
```

### Data Model & State

- **AppPreferences**: `theme` (`'light' | 'dark'`), `defaultTab` (`'manual' | 'serial' | 'grid' | 'result'`), `onboardingCompleted` (`boolean`), `activeSemesterId` (`string`).
- **SemesterProfile** (fully isolated per semester):
  - `id`, `name` (e.g., `"Semester 3"`), `semesterNumber`, `branch`, `batch` (e.g., `"2024-27"`), `instituteName`.
  - `students`: Array of `{ roll: string; active: boolean }` sorted naturally (numeric + alphanumeric aware). Disabled students are retained in settings for re-enabling but filtered out of active marking views and counts.
  - `subjects`: Array of `{ id: string; name: string; active: boolean }`.
  - `timeSlots`: Array of `{ id: string; label: string; startMinutes: number; endMinutes: number }` (e.g., `"1:00 PM - 2:00 PM"`).
  - `weeklyTimetable`: Map of `dayOfWeek` (`0`–`6`) → array of `{ slotId: string; subjectId: string }`.
  - `reportTemplate`: Ordered array of `TemplateLine` items (`id`, `type`, `label`, `customText`, `enabled`, `order`).
  - `history`: Array of `AttendanceRecord` (`id`, `date`, `timeLabel`, `subjectName`, `marks: Record<string, 'P' | 'A'>`, `activeRollsSnapshot`, `reportType`, `createdAt`, `updatedAt`).
- **CurrentSessionState** (scoped to `activeSemesterId`):
  - `date` (ISO `YYYY-MM-DD`, defaults to today), `selectedSlotId` (or `'custom'`), `customStartTime`, `customEndTime`, `selectedSubjectId` (or `'custom'`), `customSubjectName`, `reportType` (`'P' | 'A'`), `marks` (`Record<string, 'P' | 'A'>`), `serialIndex`, `manualLogs`.

### Interactive Component & State Mapping

- **Auto-Slot & Timetable Resolver**: Runs on app mount, semester switch, or session reset; parses current weekday & time (`nowMinutes`), checks `weeklyTimetable` for a block within `[start - 15m, end + 35m]`, and otherwise selects the `timeSlot` with minimum distance to `endMinutes` (biasing toward slots that just ended within 35m or are ending soon).
- **ManualEntryView**: Auto-focuses input; `onKeyDown('Enter')` validates roll against active students (with smart case-insensitive/trimmed matching and a one-tap prompt to quick-add if missing), writes `'P'` to `marks`, appends to `manualLogs`, clears input, and persists immediately. Separate explicit Present/Absent buttons support marking `'A'` or toggling.
- **SerialSwipeView**: Pointer/touch event handlers (`onPointerDown`, `onPointerMove`, `onPointerUp`) calculate horizontal drag delta (`dx`), apply real-time card `translateX` + subtle rotation, and snap to **Absent** (`dx < -80`) or **Present** (`dx > 80`), advancing `serialIndex`. Dedicated Back/Forward buttons and tap-to-jump allow instant mistake correction.
- **GridChipsView**: Renders active students only; `onClick` cycles `undefined → 'P' → 'A' → undefined` and updates `marks` with instant tactile feedback and a clear summary strip above showing `Present · Absent · Unmarked`.
- **ResultAndHistoryView**:
  - Inline **+ Add Subject** modal/input directly creates and selects a new permanent or one-off custom subject in `SemesterProfile`.
  - **Template Customizer Drawer/Panel** lets users reorder blocks via drag handles or up/down steppers, toggle fields (Institute, Branch, Semester, Batch, Footer), and edit custom header/footer text.
  - **Copy**, **Copy & Reset** (saves snapshot to `history`, copies formatted text to clipboard, clears `marks` & `manualLogs` for the next class), and **Share** (`navigator.share` with clipboard fallback).
  - **History Panel** supports filtering by Subject, viewing attendance counts, **Load / Edit** (hydrates a past record into the active editor and updates it cleanly on save), **Copy**, and **Delete**.
- **SidebarSettingsDrawer**: Hosts Semester creation/switching, Batch range student generator (`start`–`end` + prefix), individual roll adder, active/disabled student grid, Subject & Time Slot editors, Weekly Timetable grid, Default Tab selector, Theme toggle, and PWA Install CTA.

### Key Sequences & Integrations

- **Vite + PWA Integration**: Configure `vite-plugin-pwa` with `registerType: 'autoUpdate'`, Workbox precaching for all app shell/font/icon assets, and `devOptions.enabled: true`. Provide custom `public/icon.svg` plus generated `192x192`, `512x512`, `maskable`, and `180x180` Apple Touch PNG icons so Android & iOS home screen installation works seamlessly.
- **Zero-Network Privacy Guarantee**: No external analytics, no backend API dependency for attendance data, and full functionality offline.
