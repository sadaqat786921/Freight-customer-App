# figma-make-app

React + Vite + Tailwind CSS project running inside Figma Make.

## Development Server

A Vite development server is **already running** on `$PORT` (default 8443). You don't need to start it manually.

- Preview URL: The user can access the running app through the preview panel
- Hot reload: Changes to source files are reflected immediately

## Project Structure

This is the canonical project structure. Start with task-relevant files below. Only follow imports or inspect other files when required, when a documented path is missing, or when the repository contradicts this guide.

- `src/main.tsx` - React entrypoint; imports `src/index.css` and mounts `src/App.tsx` into the `#root` element
- `src/App.tsx` - Primary application component and the usual starting point for UI work
- `src/index.css` - Global CSS entrypoint and Tailwind CSS v4 import
- `index.html` - Vite HTML shell containing the `#root` element and loading `src/main.tsx`
- `package.json` - Project dependencies and the Vite build, development, preview, and formatting scripts
- `vite.config.ts` - Vite configuration with React, Tailwind CSS v4, and Figma Make plugins plus the `@` alias for `src`
- `.mise.toml` - Toolchain versions for Node.js and pnpm

## Dependencies

- Runtime: React 19 and React DOM 19
- Styling: Tailwind CSS v4 with the `@tailwindcss/vite` plugin
- Build tooling: Vite 8, TypeScript 5.7, and `@vitejs/plugin-react`
- Formatting: oxfmt

## Styling

This project uses **Tailwind CSS v4** through the `@tailwindcss/vite` plugin configured in `vite.config.ts`. `src/index.css` imports Tailwind with `@import 'tailwindcss';`. Use Tailwind utility classes directly in JSX and put global CSS or Tailwind v4 theme customization in `src/index.css`. This scaffold does not need a Tailwind config file or PostCSS config.

`src/main.tsx` imports `src/index.css`, so global font wiring belongs in `src/index.css`. Keep CSS `@import` statements first, then add any `@font-face` rules and font-family defaults there.

## Code quality

- Use double quotes for strings containing apostrophes (`"We're here to help"`), or escape them in single-quoted strings. An unescaped apostrophe in a single-quoted string breaks the build.
- Ensure JSX tags are closed and braces are balanced.
- Export components as default exports.

---

# EXTRIA working design: screens, flows and rules

> **This repo is the EXTRIA Customer App** (phone app, 375 × 812). The same customer, data and flows as the Customer Portal website, in the phone look of the Carrier and Driver apps: white screens, brand blue `#315BEA`, rounded cards, pill filters, full-width rounded buttons, sticky bottom bar, bottom sheets for short forms. Tab bar: Home, Deliveries, **Book** (big centre +), Room, More. On a desktop it shows inside a phone frame.
>
> Sign in: account owner l.mendez@iberiapharma.es (Laura Méndez) or booker j.puig@iberiapharma.es (Jordi Puig: no Invoices & Payments, can't change the team or billing). Any password, phone code 482193. Customers call EXTRIA only, never the carrier.
>
> **Payment terms (client request):** when booking, Pay on delivery, Pay in 30 days, Pay in 60 days, or **Choose my own date** (from the delivery day up to 90 days after it). Bank transfer or card. Saved on the delivery and the invoice.
>
> | Route | What it is |
> |---|---|
> | `/`, `/welcome`, `/login`, `/forgot`, `/signup` | Splash, 3 slides, sign in + phone code, reset password, sign-up from the invitation (password + email code, company details, company papers, ID + selfie, billing and usual terms, checks, verified) |
> | `/home`, `/notifications` | Blue header with search, notifications and Call EXTRIA; Book a delivery; Active / Arriving today / Waiting for you; To pay (owner); Needs your attention; on the road now; your deliveries; email option |
> | `/book` (`?draft=id`) | 5 steps: route and dates → goods (AI goods type and papers) → documents (AI checks, expired ones flagged) → price and payment (incl. own date) → check and book. EXTRIA then finds the carrier. A draft opens at documents |
> | `/deliveries`, `/deliveries/:id`, `/deliveries/:id/track` | Active, Waiting for you, Delivered, Cancelled, search. Delivery: map, steps, Overview (carrier company, van, driver first name, proof of delivery, rating), Sites, Documents, Payment, History; Problem, Cancel (before pickup), Rate the Carrier (company, not driver), Room, Call EXTRIA; full-screen live tracking |
> | `/tracking`, `/rooms`, `/rooms/:id` | All deliveries on a map; Transport Rooms with driver break cards and quick replies |
> | `/more` | Menu for everything below, Call EXTRIA, Log out |
> | `/alerts`, `/calls`, `/calls/:id`, `/emails`, `/emails/:id` | Alerts with filters; calls with EXTRIA (AI or people, recording, summary, transcript, Call Back); email requests (what the AI understood, answer EXTRIA's question, delivery created) |
> | `/invoices`, `/invoices/:id` | Owner only. To pay, After delivery, Paid; pay by card or bank transfer, question about the invoice, PDF, history |
> | `/sites`, `/sites/:id` (`new`), `/team`, `/team/:id`, `/account`, `/support`, `/support/:id` | Addresses with driver details; team (invite, role, resend, turn off); company, checks and documents, billing, password; help questions and common questions |
>
> Code: `src/custapp/` (shell.tsx frame, tab bar, call screen; auth.tsx; main.tsx home, deliveries, tracking, rooms; book.tsx; more.tsx). Shared customer data and rules: `src/phase2/external/customerStore.ts` and `customerKit.tsx` (alerts). Phone parts: `src/mobile/kit.tsx`. Routes: `src/router/index.tsx`.

EXTRIA is a freight platform for Spain and the EU. The internal team finds shippers and transport providers, and wins or onboards them in the Pipeline. Then they run deliveries between customers and carriers, with an AI helper. People always make the final decision.

All data is sample data and there is no backend. Developers connect APIs the same way `src/services/*Api.ts` does.

## Design rules
- One design system: Inter, brand blue `#315BEA`, dark `#0B1020`, page `#F0F2FA`, the tokens in `src/assets/style/index.css`. Do not drift.
- Detail views are full pages, not pop-ups. Pop-ups are only for confirmations and short forms.
- Wording is calm and plain. Many users are 60+.
- Every button, tab, Cancel and back arrow does something real in the demo.
- Every role sees only its sections (see Roles). Important actions show a record in History or the Audit Log.

## Lead-generation screens
Login · Forgot password · Dashboard · Find Leads · My Leads (+ full lead page) · Pipeline: Shipper and Transport Provider tabs, kanban, full opportunity page, Won, Lost, Onboarded providers list · Messages · Reports · Settings: Users & Roles, AI Settings, Automations, Email Inbox, Scoring Weights, Email Sequence, Exclusion Rules, Integrations & Data Sources, Suppression List, Audit Log, Workflow Monitoring.

## Roles (Settings › Users & Roles)
There are 9 presets in `src/mock/Settings.tsx` (`ROLE_PRESETS`). The profile menu has **View as role**, which shows the sidebar for each role.
| Role | Sections |
|---|---|
| Admin | Everything |
| Sales & Lead-Gen | Dashboard, Find Leads, My Leads, Pipeline, Messages |
| Dispatcher | Dashboard, Today, Deliveries, Alerts, Carriers, Calls, Messages |
| Operations Manager | Dashboard, Today, Deliveries, Alerts, Carriers, Customers, Calls, Support, Reports, Settings › Automations |
| Support | Dashboard, Deliveries, Calls, Support, Messages |
| Finance | Dashboard, Payments, Reports |
| AI Admin | Dashboard, Reports, Settings › AI Settings |
| Data Analyst | Dashboard, Reports (view and export only) |
| Security Admin | Dashboard, Settings › Users & Roles, Audit Log, Integrations |

## Main flows
1. **Shipper won → customer:** Pipeline Won card → **Invite to Customer Portal** → the customer signs up (password, company details, KYB papers, KYC ID and selfie) → verified → Customers list.
2. **Provider onboarded → carrier:** Onboarded provider → **Invite to Carrier Portal** → the carrier signs up (KYB, licence, insurance, owner KYC, vans) → active → Carriers list.
3. **Delivery:** the customer asks for a delivery → the AI finds the goods type and lists the required documents → the AI checks the uploads → price and pay → the AI ranks carriers and the dispatcher sends an offer → the carrier accepts and picks a van and driver (or the EXTRIA team adds the driver) → the driver app runs pickup, trip and proof of delivery → everyone chats in the Transport Room → the customer rates the carrier company, not the driver (EXTRIA and the carrier see which driver did each trip) → Finance approves the payout.
4. **Problems:** an AI alert shows the evidence, an owner, a timer and an AI-written message → a person approves, or dismisses it (the AI learns) → a Recovery Case on the delivery (steps, backup vans, timeline).
5. **Payment and early pay:** when booking, the customer picks pay on delivery or pay later (30 / 60 days) → after delivery the carrier picks **Pay me now** (fee) or **Wait** (full amount on the due date) → if the customer already paid, the carrier is paid with no fee → otherwise Finance chooses **Pay from EXTRIA balance** (EXTRIA keeps the fee) or **Finance with Transcash** (Transcash pays the carrier, keeps the fee, and is repaid when the customer pays). Every step is saved in History.
6. **Email orders:** a customer emails a request → the AI makes a delivery draft and marks unsure fields → a person creates the delivery, asks the customer, marks a duplicate, or sends a non-customer to Sales.
7. **Calls:** the EXTRIA team calls customers, carriers and drivers from the platform (**Call** buttons on customer, carrier and delivery pages open a live call bar: mute, hold, notes, end). Customers, carriers and drivers call EXTRIA from their apps. Customers and carriers never call each other. Every call says “This call is recorded” and is saved in Calls › Team Calls with recording, transcript and AI summary. Calling runs on a third-party service (Settings › Integrations).


Delivery-network screens are in `src/phase2/`. The lead-generation screens are in `src/components/common/` and `src/pages/`. Run with `pnpm install` then `pnpm dev`.

## Admin sections (delivery network)
| Route | File | What it is |
|---|---|---|
| `/today` | `phase2/pages/Today.tsx` | AI morning summary + "needs attention" list |
| `/customers`, `/customers/:id` | `Customers.tsx`, `CustomerDetail.tsx` | Onboarded customers. Detail tabs: Overview, KYC / KYB, Deliveries, Documents, Invoices, Users, Notes, History |
| `/carriers`, `/carriers/:id` | `Carriers.tsx`, `CarrierDetail.tsx` | Carriers (All, Verification, Report Cards, Branding Partners). Detail tabs: Overview, KYC / KYB, Vans, Users & Drivers, Deliveries, Report Card, Payouts, Documents, History |
| `/deliveries`, `/deliveries/:id` | `Deliveries.tsx`, `DeliveryDetail.tsx` | Deliveries with AI goods category + document check, AI carrier ranking, Transport Room, Add Driver, proof of delivery |
| `/alerts` | `Alerts.tsx` | Delay / problem alerts with evidence and AI suggestion |
| `/calls`, `/calls/:id` | `Calls.tsx` | Two tabs: **AI Calls** and **Team Calls** (calls made or answered by people, from the platform or the customer, carrier and driver apps). Each call has recording, transcript, AI summary, action points and history. Missed calls get **Call Back** |
| `/support` | `Support.tsx` | Tickets handed over by the AI |
| `/payments`, `/payments/payout/:id` | `Payments.tsx`, `PaymentDetail.tsx` | Carrier payouts, Early Pay & Transcash, invoices, partner bonuses, on hold, disputes & credit notes, bank detail changes, check & export. Payout detail has a "How It’s Paid" tab |
| `/email-orders`, `/email-orders/:id` | `EmailOrders.tsx` | Customer emails turned into delivery drafts by the AI |
| `/sites`, `/sites/:id` | `Sites.tsx` | Site Information: goods entrance, check-in, hours, safety; approve driver notes |
| Reports › Founder Overview | `FounderReport.tsx` | One-page business view (Admin) |

## Shared changes
- **Sidebar** (`mock/navigation.ts`, `layouts/DashboardLayout.tsx`): grouped into Main, Sales, Network, Operations, Finance & Admin. The profile menu has **View as role**, which shows the sidebar for any of the 9 roles, and a link to the external apps.
- **Live call bar** (`phase2/CallBar.tsx`): `startCall()` and `<CallButton>` start a call from any page; ending it saves the call to Team Calls. Mounted once in `layouts/DashboardLayout.tsx`.
- **Users & Roles phone code** (`phase2/RolesGate.tsx`): Settings › Users & Roles is locked until a 6-digit code sent by SMS to the signed-in person's phone is entered (demo code 482193). It stays open for 15 minutes, with a Lock Now link. 3 wrong codes disable the section for 15 minutes and tell the account owner. Every attempt goes to the Audit Log.
- **Users & Roles** (`mock/Settings.tsx`, `types/Settings.ts`, `utils/Settings.ts`, `validations/settings.ts`): there are 9 roles with ready-made presets (`ROLE_PRESETS`). Access switches now cover every Phase 2 section, and each Settings part has its own switch.
- **Settings** (`components/common/Settings/SettingsView.tsx`): this adds the new parts **AI Settings** (jobs, helpers by role, what the AI may do, usage & cost limits, manual mode if the AI is down), **Automations** (with Emergency Stop), **Payments & Financing** and **Document Rules**, plus Phase 2 connections under Integrations. They are rendered from `phase2/pages/SettingsParts.tsx`.
- **Pipeline**: Won shipper deals get an **Invite to Customer Portal** button, and Onboarded providers get **Invite to Carrier Portal**. Both use `phase2/InvitePortal.tsx`.
- **Switch** (`components/ui/Switch.tsx`): the toggle now uses fixed sizes, because it was rendering as a large circle.
- **Router**: set `VITE_HASH_ROUTER=1` for hosting that has no server-side routing.

## External apps (own layouts, no admin sidebar)
| Route | File |
|---|---|
| `/portal` | `phase2/external/PortalHome.tsx`: chooser for all external apps |
| `/portal/customer/signup`, `/portal/customer/*` | `external/customer.tsx`: sign-up with KYC / KYB; Home; New Delivery (AI category + required documents); tracking with Transport Room and driver rating; Documents & Invoices; Help; Account |
| `/portal/carrier/signup`, `/portal/carrier/*` | `external/carrier.tsx`: sign-up (KYB, KYC, vans); Jobs; accept job (choose van & driver); active job; Vans & Drivers; Payments; Report Card; Account |
| `/portal/customer-app`, `/portal/carrier-app`, `/portal/driver-app` | `external/mobile.tsx`: interactive phone screens |

All data is sample data in `phase2/data.ts`. Replace it with API calls the same way the Phase 1 `services/*Api.ts` files do.
