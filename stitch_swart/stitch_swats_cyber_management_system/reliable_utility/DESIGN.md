---
name: Reliable Utility
colors:
  surface: '#f9f9ff'
  surface-dim: '#cfdaf2'
  surface-bright: '#f9f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f0f3ff'
  surface-container: '#e7eeff'
  surface-container-high: '#dee8ff'
  surface-container-highest: '#d8e3fb'
  on-surface: '#111c2d'
  on-surface-variant: '#43474f'
  inverse-surface: '#263143'
  inverse-on-surface: '#ecf1ff'
  outline: '#737780'
  outline-variant: '#c3c6d1'
  surface-tint: '#3a5f94'
  primary: '#001e40'
  on-primary: '#ffffff'
  primary-container: '#003366'
  on-primary-container: '#799dd6'
  inverse-primary: '#a7c8ff'
  secondary: '#1b5eaf'
  on-secondary: '#ffffff'
  secondary-container: '#74a9ff'
  on-secondary-container: '#003c7b'
  tertiary: '#002416'
  on-tertiary: '#ffffff'
  tertiary-container: '#003c27'
  on-tertiary-container: '#00b27b'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#d5e3ff'
  primary-fixed-dim: '#a7c8ff'
  on-primary-fixed: '#001b3c'
  on-primary-fixed-variant: '#1f477b'
  secondary-fixed: '#d6e3ff'
  secondary-fixed-dim: '#a9c7ff'
  on-secondary-fixed: '#001b3d'
  on-secondary-fixed-variant: '#00468c'
  tertiary-fixed: '#6ffbbe'
  tertiary-fixed-dim: '#4edea3'
  on-tertiary-fixed: '#002113'
  on-tertiary-fixed-variant: '#005236'
  background: '#f9f9ff'
  on-background: '#111c2d'
  surface-variant: '#d8e3fb'
typography:
  headline-lg:
    fontFamily: Inter
    fontSize: 30px
    fontWeight: '700'
    lineHeight: 38px
    letterSpacing: -0.02em
  headline-lg-mobile:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
  headline-md:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-sm:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  label-bold:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.05em
  mono-stats:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '700'
    lineHeight: 24px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  unit: 4px
  gutter: 16px
  margin-mobile: 16px
  margin-desktop: 32px
  sidebar-width: 260px
---

## Brand & Style
The design system is engineered for **Swats Cyber Services** to project stability, speed, and unwavering professionalism. The target audience includes cybercafe administrators and staff who require high-performance tools for high-traffic environments. 

The aesthetic follows a **Corporate / Modern** approach with a focus on utility. It avoids unnecessary visual noise, gradients, or motion, opting instead for a "functional-first" layout. The goal is to reduce cognitive load during fast-paced transactions, ensuring the UI feels like a dependable tool rather than a decorative interface. High legibility and clear structural boundaries are the primary drivers of the visual language.

## Colors
The palette is rooted in "Professional Navy," providing a sense of authority and trust. 

- **Primary (#003366):** Used for core navigation, primary actions, and branding.
- **Secondary (#0052A3):** Used for interactive elements, hover states, and active selection indicators.
- **Surface & Background:** The application uses `#F8FAFC` for the main canvas to reduce eye strain, with pure white (`#FFFFFF`) used for elevated cards and input fields.
- **Functional Colors:** 
    - **Success (#10B981):** Specifically reserved for confirmed M-Pesa payments and successful transactions.
    - **Warning (#F59E0B):** Used for low stock alerts or pending STK pushes.
    - **Danger (#EF4444):** Used for error states, failed payments, and destructive actions like deleting a record.

## Typography
This design system utilizes **Inter** for all roles. It is chosen for its exceptional legibility in data-heavy environments and its neutral, systematic character.

- **Headlines:** Use tighter letter-spacing and bold weights to create a strong hierarchy.
- **Body Text:** Set to a standard size for readability during long-form data entry.
- **Labels:** Used for table headers and small metadata, often transformed to uppercase with slight letter spacing to differentiate from body content.
- **Numerical Data:** While not a true monospace, Inter's tabular figures should be utilized for transaction amounts and M-Pesa codes to ensure vertical alignment in tables.

## Layout & Spacing
The layout follows a **Fixed-Fluid hybrid grid**. 

- **Desktop:** A persistent left sidebar (260px) houses the primary navigation. The main content area uses a fluid 12-column grid with 24px gutters.
- **Mobile:** The sidebar collapses into a slide-out "hamburger" menu. In POS views, a bottom navigation bar may be used for high-frequency actions (New Sale, Transactions, Reports).
- **Rhythm:** A 4px baseline grid ensures consistent vertical rhythm. Standard padding for cards and containers is 24px (6 units) on desktop and 16px (4 units) on mobile.

## Elevation & Depth
This design system uses **Tonal Layers** and **Low-contrast outlines** rather than aggressive shadows.

- **Level 0 (Background):** `#F8FAFC` - The base layer.
- **Level 1 (Cards/Sidebar):** Pure white background with a 1px border of `#E2E8F0`. 
- **Shadow-sm:** `0 1px 2px 0 rgba(0, 0, 0, 0.05)` - Used for standard cards and list items.
- **Shadow-md:** `0 4px 6px -1px rgba(0, 0, 0, 0.1)` - Used exclusively for active dropdowns, modals, and the mobile sidebar to indicate they are floating above the main interface.

## Shapes
The design system uses a **Rounded** shape language to soften the corporate aesthetic and make the interface feel modern.

- **Standard (8px):** Buttons, Input fields, and Cards.
- **Large (16px):** Modals and large dashboard summary sections.
- **Pill (Full):** Used for status badges (e.g., M-Pesa Status) and inventory tags.

## Components

- **Persistent Sidebar:** Top section features the "Swats Cyber Services" wordmark in Primary Navy. Navigation items use Secondary Blue for the active state with a subtle left-edge accent bar.
- **POS Service Picker:** A grid of large, clickable tiles with icon + label. Each tile has an 8px radius and a 1px border. On click, it adds to a "Current Session" sidebar or modal.
- **Transaction Tables:** High-density rows with 12px vertical padding. Use `body-sm` for rows and `label-bold` for headers. Alternating row colors are not required; 1px horizontal dividers suffice.
- **Status Badges:** 
    - *Success:* Green background (10% opacity) with Green text.
    - *Warning/Pending:* Amber background (10% opacity) with Amber text.
    - *Failure:* Red background (10% opacity) with Red text.
- **Inventory Status:** Small badges showing numerical stock. If stock < 5, the badge switches from Primary Navy to Warning Amber.
- **M-Pesa STK Push Indicators:** A dedicated component within the POS checkout. It shows a loading spinner alongside "Waiting for Customer PIN..." in Warning Amber, transitioning to a large "Success" checkmark in Green upon confirmation.
- **Report Summary Cards:** Elevated white cards with `shadow-sm`. They display a `label-bold` title and a large `mono-stats` value (e.g., Total Revenue).
- **Input Fields:** 1px border (`#E2E8F0`), 8px radius. On focus, the border changes to Secondary Blue (`#0052A3`) with a 2px outer "glow" of 10% opacity blue.