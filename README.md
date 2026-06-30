# School Payment Admin

K-12 private school payment administration dashboard built for Nigeria.  
Collects fees via **Paystack virtual bank accounts (Wema Bank)** and tracks every naira.

---

## What it does

| Module | Description |
|---|---|
| **Overview** | Live collection rate, class-by-class progress, defaulter list, recent transactions |
| **Students** | Full roster with computed bills, payment status, virtual account numbers |
| **Fee schedule** | Configure termly and one-time fees per class, with boarding supplements |
| **Payment plans** | Full payment, 50/50 split, three-part — with milestone due dates and auto reminders |
| **Discounts & Waivers** | Scholarships, bursaries, sibling discounts, staff waivers — with audit trail |
| **Extra Charges** | Mid-term one-off charges (trips, exams, events) targeted by class |
| **Transactions** | Full Paystack bank transfer log with reference numbers |

---

## Tech stack

- **React 18** + **Vite 5**
- No UI library — all styles in `src/styles/`
- **Paystack** for virtual account creation and webhook confirmation

---

## Getting started

```bash
# Install dependencies
npm install

# Start dev server
npm run dev

# Build for production
npm run build
```

---

## Project structure

```
src/
├── data/           # Seed data (replace with API calls)
│   ├── fees.js
│   ├── students.js
│   ├── plans.js
│   ├── levies.js
│   └── transactions.js
│
├── utils/          # Pure functions — no React, fully testable
│   ├── billing.js      # computeBill(), milestoneStatuses()
│   └── formatting.js   # fmt(), fmtDate(), classesFor(), ID generation
│
├── hooks/          # State management — one hook per domain
│   ├── useStudents.js
│   └── useSchoolData.js  # useFees, usePlans, useDiscounts, useLevies
│
├── components/     # Shared UI
│   ├── ui/index.jsx    # Modal, Badge, StatCard, Toggle, MilestoneDot
│   ├── Layout.jsx      # Sidebar, Topbar
│   └── BillPreview.jsx # Student bill modal (used by Students + Discounts)
│
├── pages/          # One file per route
│   ├── Overview.jsx
│   ├── Students.jsx
│   ├── FeeSchedule.jsx
│   ├── PaymentPlans.jsx
│   ├── Discounts.jsx
│   ├── ExtraCharges.jsx
│   └── Transactions.jsx
│
├── styles/
│   ├── tokens.css      # CSS custom properties (colours, spacing)
│   └── components.css  # All shared class rules
│
├── constants.js    # NAV config, colour maps, labels
├── App.jsx         # Root — wires hooks to pages
└── main.jsx        # React mount point
```

---

## Connecting a real API

All seed data lives in `src/data/`. To connect a backend:

1. Replace each `INIT_*` export with an API call inside the relevant hook
2. The pages and components need zero changes — they only consume hook outputs
3. Add Paystack webhook handler on your backend to confirm transfers and update the ledger

---

## Planned next

- [ ] Optional services per student (bus routes, lunch, after-school clubs)
- [ ] Paystack webhook backend (Node.js / Express)
- [ ] Parent-facing payment portal
- [ ] SMS + WhatsApp reminder scheduler
- [ ] Multi-school (operator) support
- [ ] PDF fee statement generation

---

## Architecture update — billable-items ledger

The billing core has been refactored from compute-on-the-fly to a **ledger model**, the foundation the production product is organised around.

- `src/utils/ledger.js` — the billable-items store. Every fee, discount, charge, and service is an append-only item (`type`, `direction`, `sourceId`, `addedBy`, `status`). Items are **voided, never deleted**. `generateStudentItems()` / `buildLedger()` produce items (the "term open" trigger); `voidItem()` soft-deletes.
- `src/utils/billing.js` — `computeBill()` now **sums a student's active items** instead of recalculating from raw tables. It keeps the original return shape, so existing pages are unaffected, and accepts both a ledger and the legacy positional args (back-compat).
- `src/hooks/useLedger.js` — holds the ledger in app state, derived from seed data for now; replace with the `billable_items` API later and nothing else changes.
- Pages (`Students`, `Overview`, `Discounts`) read bills via `billFor(student)` from the ledger.
- `BillPreview` gains a **Ledger items** tab showing the raw items behind a bill.

### Migrating to a backend

Replace the seed-derived ledger in `useLedger` with data from a `billable_items` table. The bill shape, the pages, and the components stay the same — they already think in items.

---

## Wallet module (owner-only)

The school wallet (`src/pages/Wallet.jsx`, `src/hooks/useWallet.js`) implements PRD §3.

- **Two balances** — `ledgerBalance` (total received, uncleared) and `availableBalance` (cleared, withdrawable). The gap is `pendingClearing`.
- **Payment bridge** — paying an invoice (Invoices tab) calls `wallet.receivePayment`, landing funds as **pending** in the ledger balance. "Clear pending (simulate settlement)" moves the net (after the ₦200 platform fee) into available balance — the reconciliation step.
- **Gated states** — created → collecting → withdrawable → subscribed → lapsed, shown as a banner.
- **PIN gate** — the wallet is behind a 6-digit PIN (demo: **1234**), separate from login.
- **Tiered withdrawal** — ≤₦100k PIN only; ≤₦1M PIN+OTP; >₦1M PIN+OTP+review. Payout nets a ₦100 fee; destination is KYB-locked.
- **Owner-only** — the wallet nav item is **absent** for staff. Use the **"View as" switcher** (top-right) to toggle Owner/Bursar and see the access difference live.

### Demo flow
Invoices → generate & send → open an invoice → simulate payment → switch to Wallet (as Owner, PIN 1234) → see it pending → clear it → withdraw.

---

## Reconciliation & settlement (PRD §11)

`src/pages/Reconciliation.jsx` + `src/hooks/useReconciliation.js` — the daily three-way match.

- **Settlement health bar** — matched / pending / unreconciled split with a live match rate.
- **Exception queue** — the four PRD exception types, each with a typed action:
  - Webhook, no settlement (Investigate) · Amount mismatch (Resolve) · Possible duplicate (Review) · Settlement, no record (Match manually).
- **Matched & settled** and **Pending (NIP T+1)** lists.
- **Connected to the wallet** — live invoice payments appear here as pending; resolving/clearing settles them into the wallet's available balance. Bursar sees it read-only; owner/accountant can resolve.

The full money loop now closes: invoice → payment → wallet (pending) → reconciliation match → cleared → withdrawable.
