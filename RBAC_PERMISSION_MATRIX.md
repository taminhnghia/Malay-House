# RBAC PERMISSION MATRIX — MALAY HOUSE 360

Source of truth: `src/shared/rbac.ts` (imported identically by Express API middleware and React `AdminShell`).

| Role | Default Path | Key Permissions | Data Projections Stripped |
| --- | --- | --- | --- |
| `owner` | `/admin/dashboard` | Full access (`ALL_PERMISSIONS`), including `demo.reset` | None |
| `general_manager` | `/admin/dashboard` | BI, POS, KDS, Floor, Inventory, Procurement, Menu, Finance (read), AOP, CRM, HR, SOP, Projects, CMS, Integrations, Audit, AI | No `demo.reset`, no `finance.post` |
| `cashier` | `/admin/pos` | `pos.operate`, `shifts.manage`, `orders.manage`, `floor.manage`, `reservations.manage`, `dashboard.view` | `employees`, `accounts`, `journalEntries`, `aopScenarios`, `auditLogs`, dish `cost` |
| `chef` | `/admin/kitchen` | `kds.operate`, `inventory.manage`, `menu.manage`, `sop.manage`, `dashboard.view` | `employees`, `customers`, `loyaltyTransactions`, `accounts`, `journalEntries`, `aopScenarios`, `auditLogs` |
| `accountant` | `/admin/finance` | `finance.view`, `finance.post`, `aop.view`, `procurement.manage`, `inventory.manage`, `audit.view`, `intelligence.use` | `employees`, `customers`, `campaigns` |
| `consulting_partner` | `/admin/projects` | `projects.view`, `projects.manage`, `sop.manage`, `aop.view`, `intelligence.use`, `dashboard.view` | `employees`, `customers`, `loyaltyTransactions`, `accounts`, `journalEntries`, `auditLogs`, dish `cost` |
| `customer` | `/` (no admin access) | None | Blocked from `/api/admin/*` (`403`) |

## Protected `/admin/*` Routes
- `/admin`, `/admin/dashboard` → Executive Center
- `/admin/pos`, `/admin/orders` → POS & Orders
- `/admin/kitchen` → Kitchen Display System (KDS)
- `/admin/reservations`, `/admin/floor-plan` → Reservations & Floor Plan
- `/admin/inventory`, `/admin/procurement`, `/admin/menu` → Supply Chain & Menu Engineering
- `/admin/finance`, `/admin/accounting`, `/admin/aop` → Finance, Ledger & AOP
- `/admin/crm`, `/admin/marketing`, `/admin/hr`, `/admin/sop`, `/admin/quality`, `/admin/projects` → Operations, Growth & Projects
- `/admin/intelligence` → Intelligence Reports
- `/admin/cms`, `/admin/settings`, `/admin/integrations` → CMS & System Integrations
- Unknown `/admin/*` paths display an explicit **Không tìm thấy trang quản trị** view.
