# MJFLBC Loan &amp; Collateral Records System

A self-contained, browser-based records system built from Ma Janet Financial Loan
Business Corporation's three paper forms:

- **Loan Application Form** (Business / Self-Employed)
- **Loan Application Form** (Salary Employee)
- **Loan Collateral Agreement**

When a client returns a filled-in paper form, staff type it into **New Application**
and it is saved as a permanent, searchable record — with an audit trail of who
entered or changed it and when.

Built with plain **HTML, CSS, and JavaScript** only. There is no server: all data is
stored in the browser's `localStorage`, which is what makes it possible to host for
free on GitHub Pages (see **Hosting** below).

---

## 🔑 Default Login

A single administrator account is created automatically the first time the site
loads:

| Field | Value |
|---|---|
| Username | `admin` |
| Password | `Admin@2026` |

**Sign in and change this password immediately** (My Profile → Change Password),
then create a named account for every staff member from **User Management** so
each person's actions are logged under their own name.

The login page itself never shows or hints at any username or password — this is
the only place the default credentials are written down. Keep this file somewhere
staff won't stumble across it, or delete/replace this section once you've set up
real accounts.

---

## ✨ Features

- **Digitized paper forms** — New Application form mirrors the Business and Salary
  Employee loan forms exactly, with an optional Collateral section for secured loans,
  and an applicant photo upload.
- **Client &amp; loan database** — every submission becomes a client record and a
  loan record, searchable and filterable by name, reference number, type, and status.
- **Status workflow** — Pending → Approved → Active → Closed, or Rejected, with every
  change written to the audit log. Recording a payment automatically moves a loan to
  Active, and to Closed once fully paid.
- **Payment History** — record installments against any loan, see running balances,
  and view a full payment ledger (with receipts) for every client.
- **Payroll** — track staff salary entries by pay period, amount, and status (Paid/Pending).
- **Budget &amp; Company Finances** — a manual income/expense ledger that combines with
  loan collections and payroll to show total income, total expenses, and net position,
  with a chart comparing all four sources.
- **Dashboard charts** — application status breakdown and a 6-month collections trend,
  plus a running total of the amount still owed to the company across all loans.
- **Due-payment alerts** — the notification bell automatically flags loans that are due
  soon or overdue, based on each loan's repayment period.
- **Internal messages** — administrators can broadcast a message to every staff member;
  it shows up in their notification bell and Messages page until read.
- **Printable forms &amp; tables** — reprint any saved application (with its payment
  history), or print a clean branded copy of any table (applications, clients,
  collateral, users, audit log, payroll, budget).
- **Excel export** — every table has a one-click "Excel" button (applications, clients,
  collateral, users, audit log, payment history, payroll, budget).
- **User management** — administrators can create staff accounts, assign roles
  (Administrator / Loan Officer / Staff), upload a profile photo, reset passwords,
  **enable/disable**, or **permanently delete** an account (with safeguards against
  deleting your own account or the last remaining administrator).
- **Login &amp; audit log** — every sign-in attempt (successful or failed), sign-out,
  and record change is logged with a timestamp, exportable to Excel/CSV, printable,
  and individual entries (or the whole log) can be deleted by an administrator.
- **Branding &amp; theme** — edit the company name, address, and contact details,
  upload a logo, and change the color theme — either quickly from the topbar palette
  button, or in full from Settings (presets, custom colors, light/dark mode).
- **Backup &amp; restore** — export all data (including payments, payroll, budget, and
  messages) to a single JSON file and restore it later, since browser storage does not
  sync between devices.

---

## 🔔 Notifications &amp; due-payment alerts

The bell icon in the top bar shows a live count of:

- Unread broadcast messages, and
- Loans that are **due soon** (within 5 days) or **overdue**, based on each loan's
  payment start date plus its repayment period.

Click a due-payment alert to jump straight to that application; click a message to
open it on the Messages page. This is calculated from existing loan data — there's
nothing extra to configure.

---

## 🗂 How data is stored

Everything lives in the browser's `localStorage` under keys prefixed `mjflbc_`:

| Key | Contents |
|---|---|
| `mjflbc_users` | Staff accounts (passwords are hashed, never stored in plain text) |
| `mjflbc_clients` | People who have applied for a loan |
| `mjflbc_loans` | Loan applications (Business or Salary Employee) |
| `mjflbc_collateral` | Collateral pledged against a loan |
| `mjflbc_payments` | Payment/installment history against each loan |
| `mjflbc_payroll` | Staff payroll entries |
| `mjflbc_budget` | Manual income/expense ledger entries |
| `mjflbc_messages` | Broadcast messages sent to all users |
| `mjflbc_audit_log` | Every login, logout, and record change |
| `mjflbc_settings` | Company info, logo, theme colors, loan defaults |

**Important:** because this is a static site with no server, data stays in the
browser/device it was entered on. It is **not** shared automatically between
computers, and clearing browser data or using private/incognito mode will remove
it. Use **Backup &amp; Restore** to export a `.json` copy regularly, and after
restoring on a new device.

Passwords are hashed with SHA-256 plus a random per-install salt before being
stored — reasonable for an internal tool, but this is still a fully client-side
app with no server-side protection. Don't use it to store anything beyond what
you'd be comfortable keeping in an unencrypted file on a shared computer.

**Note:** Excel export and the dashboard charts load two small libraries (SheetJS
and Chart.js) from a public CDN, so those two features need an internet connection
the first time they're used on a device. Everything else — forms, records, login,
printing, backups — works fully offline once the page has loaded.

---

## 🚀 Hosting on GitHub Pages (free)

1. Create a new GitHub repository (public repos get free Pages hosting).
2. Upload every file in this folder, keeping the same structure:
   ```
   index.html
   dashboard.html
   print.html
   css/style.css
   js/*.js
   README.md
   ```
3. In the repository, go to **Settings → Pages**.
4. Under **Source**, choose **Deploy from a branch**, pick the `main` branch and
   the `/ (root)` folder, then **Save**.
5. GitHub will publish the site at `https://<your-username>.github.io/<repo-name>/`
   within a minute or two.
6. Open that link — the first visit seeds the admin account described above.

Because everything runs in the visitor's own browser, each person who opens the
site (or each browser/device) has its **own separate copy of the data**. For a
single office, use one shared computer/browser as the "system of record" and rely
on Backup &amp; Restore to move data if you switch machines.

---

## 🖥 Running it locally

No build step or install is required.

- **Simplest:** double-click `index.html` to open it in a browser.
- **Recommended:** serve it over a local web server (some browsers restrict
  `localStorage` for files opened directly with `file://`), e.g. from this folder:
  ```
  python3 -m http.server 8000
  ```
  then visit `http://localhost:8000`.

---

## 🧭 File overview

```
index.html          Login page
dashboard.html       Main application shell (sidebar + all modules)
print.html           Printable version of a saved application
css/style.css        All styling and the color theme system
js/crypto.js         Password hashing (SHA-256 + salt)
js/db.js             localStorage data layer + seed data
js/auth.js           Login / logout / session / password change
js/ui.js             Shared UI helpers (toasts, modals, formatting, theming)
js/app.js            Sidebar navigation and page routing
js/dashboard.js      Overview stats and charts
js/applications.js   New/edit loan application form + records list
js/clients.js        Client directory
js/collateral.js     Collateral records
js/payments.js       Payment/installment history and balances
js/payroll.js        Staff payroll records
js/budget.js         Company budget ledger and income/expense totals
js/messages.js       Broadcast messages to all users
js/notify.js         Notification bell (due payments + unread messages) and quick theme switcher
js/users.js          User management (add, edit, enable/disable, delete, reset password)
js/audit.js          Login & audit log viewer (with delete)
js/settings.js       Branding, logo, and theme settings
js/backup.js         Export/import full data backup
js/profile.js        Own account details, photo, and password change
```

---

## Roles

| Role | Can do |
|---|---|
| **Administrator** | Everything, including User Management, Audit Log, Settings, and Backup &amp; Restore |
| **Loan Officer** | Enter and manage applications, clients, and collateral |
| **Staff** | Data entry — new and existing applications, clients, and collateral |

(Role permissions for Loan Officer/Staff are intentionally close together for now;
adjust the checks in `js/app.js` and `js/users.js` if you need finer-grained access
control later.)
