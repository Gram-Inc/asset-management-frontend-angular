# AI Project Knowledge Base

Last updated: 2026-12-08. Source: both open repos (Angular frontend + NestJS backend). This is an internal map, not client copy. Brochure source remains `brochure/`. The product is branded **Ownure**. The silver palette token is `--silver` (it used to be `--lunar`). The live Render service is still `lunar-api` and the Atlas database is still `asset_management_lunar`; those names are the existing resources, not the product name. Changing them would point the app at a new empty service or an empty database.

## Architecture understanding

- **Frontend:** Angular 14 SPA (`asset-management-frontend-angular`). Material + Tailwind. ApexCharts (`ng-apexcharts`) used on the admin dashboard user-distribution card. QR codes generated in the browser (`qrcode`).
- **Backend:** NestJS 9 (`assets-management-backend`), Node 18–24. REST controllers under `src/*`. JWT via Passport. MongoDB via Mongoose.
- **PDF:** Puppeteer renders HTML/EJS to PDF for User Access Management forms and the laptop allocation checklist.
- **Email:** Nodemailer over Gmail SMTP. UAM email send is implemented but the call site is commented out.
- **Branding:** Ownure. Title is `Ownure` or `<Page> · Ownure` (set by `LayoutComponent.setPageTitle`). Favicon `src/favicon.svg` (+ PNG fallbacks and icons in `src/assets/brand/`), `src/manifest.webmanifest` (theme `#0B1324`, background `#F6F7FB`). The Rikiel/Lunar/AssetHub logos and names are removed from `src`. UAM and allocation PDFs are still written for APCER (the client organization on the forms).
- **Design system (2026-12-07):** tokens from `design/tokens/globals.css` live in `src/styles/ownure/_tokens.scss` (`:root` + `.dark`). `_base.scss` (type classes), `_components.scss` (`ow-*` recipe classes), `_material.scss` (Material 13 legacy widgets re-themed with CSS vars so dark mode works). Tailwind 3 `tailwind.config.js` maps token colours (`bg-card`, `text-muted-foreground`, …) — opacity modifiers don't work on var colours. Shared Angular kit in `src/app/modules/shared/ui/` (`OwnureUiModule`, exported by `SharedModule`): logo/mark, status pills and phase glyphs, stat tile, lifecycle bar, stepper, timeline, linked strip, progress, avatars, skeleton/empty/error states, comment thread, checklist, attachment row, toast host, pipes `inr`, `inrCompact`, `owDate`, `owRelative`, `statusLabel`, `statusTone`. Lucide icons are a build-time subset sprite: `scripts/build-lucide-sprite.cjs` scans `src` for `lucide:<name>` and writes `src/assets/icons/lucide.svg` (registered as the `lucide` namespace); re-run after adding icons (`npm run icons`, also part of `npm run build`).
- **Theme:** `ThemeService` (`core/theme`) toggles `.dark` on `<html>`; mode light/dark/system in `localStorage['ownure-theme']`; a pre-paint script in `index.html` applies it before Angular boots. Avatar menu in the top bar switches it.
- **No multi-tenant layer, no websocket product feature, no offline mode, no payment gateway.** Notifications are polled (30 s, only while the tab is visible).

## Feature inventory (plain English)

Modules in the web app sidebar:

| Module | Who sees it | What it does |
| --- | --- | --- |
| Dashboard | Level 1 only | Ownure `ow-page`: status KPI stat tiles, fleet lifecycle bar, fleet book value (`totalBookValue` / `totalPurchaseCost` / `costedAssets`), assets-by-office table, open ticket counts, new joiners, My to-dos (NotificationService) |
| Home | Everyone except Level 1 | Ownure module cards (`ow-card` + `ow-icon-tile` + `ow-pill`), coverage `ow-callout`, Tasks module card, My to-dos, allocated assets |
| Asset | Permission-gated | Register, search, assign, status changes, QR print, timeline. Level 1 also sees Scanned Asset |
| Ticket | Permission-gated | IT helpdesk tickets with chat |
| User | Permission-gated | Employee directory, roles, module permissions |
| U.A.M | Permission-gated | Windows access requests: create, manage, approve |
| Vendor | Permission-gated | Supplier records |
| Branch | Permission-gated | Office/site records |
| Department | Permission-gated | Department records |
| Audit | Permission-gated | Physical inventory audits, progress, missing assets, department history |
| Report | Level 1 sidebar | CSV downloads for assets, tickets, and users, plus warranty and AMC counts from `GET /dashboard` |
| Tasks (2026-12-07) | Everyone signed in | Assign work to people: assignees, deadline, priority, checklist, attachments (local disk), comments, links to an asset / ticket / access request. Sidebar badge = open to-dos; "My to-dos" card on Overview; navy toast + chime when a task is assigned to you |
| Notifications (2026-12-07) | Everyone signed in | Bell in the top bar (unread dot, mark read / all read). Only `TASK_ASSIGNED` is produced today |
| Setting | Guard always returns false | Hidden |

Backend-only (no Angular screens found):

- Visitor management (create visit, check-in, check-out, monthly dashboard)
- Active Directory login and user lookup
- Client master data
- Product presets
- Laptop allocation-form PDF (`POST /allocation-form`, no auth, no frontend caller)
- CSV reports: `GET /reports/assets`, `GET /reports/tickets`, `GET /reports/users` (Level 1 and Level 2 with the matching view permission; Level 3 gets 403; no token gets 401). Capped at 5000 rows, with a comment line when truncated. Password is not selected. `ResponseInterceptor` lets `StreamableFile` through so the body stays CSV. `tsconfig.build.json` compiles `src` only so `scripts/seed-satyamev.ts` does not change the emit root.

## Backend / frontend mapping

| Area | Backend | Frontend |
| --- | --- | --- |
| Auth | `src/auth`, `src/active-directory` | `src/app/modules/auth`, `src/app/core/auth` |
| Assets | `src/asset`, `src/exe-agent` | `src/app/modules/asset` |
| Tickets + chat | `src/ticketing` | `src/app/modules/ticket` |
| UAM | `src/user-access-management` | `src/app/modules/uam` |
| Audit + mobile scan API | `src/audit` | `src/app/modules/audit` |
| Org | `src/branch`, `src/department`, `src/vendor`, `src/client` | `modules/branch`, `department`, `vendor` (no client UI) |
| Dashboard | `src/dashboard` | `modules/dashboard` (Level 1), `modules/home` (others) |
| Reports | `src/reports` | `modules/report` (Level 1), export buttons on asset, ticket, and user |
| Visitors | `src/visitor-management-system` | none |
| Mail | `src/nodemailer` | none |
| Tasks | `src/tasks` (Task, TaskCounter, TaskComment) | `modules/task`, `core/task` |
| Notifications | `src/notifications` | `core/notification` (polling, toast, chime), bell in `layout` |
| Theme / shell | — | `core/theme`, `layout`, `custom/components/aside`, `modules/shared/user` (avatar menu) |

## API relationships

- Users belong to a branch and department and may have a manager.
- Assets belong to a branch, optional vendor, optional parent asset (UPS → batteries), and an allocation status. Assignment links `allocationToUserId`.
- Tickets optionally link an asset and a requester/assignee.
- UAM requests are created by a user, assigned through line manager then IT, and keep a transaction log.
- Audits are scoped to a branch and departments, then snapshot matching assets into `AuditAsset` rows that get scanned.
- Scanned hardware (`exe-agent`) is staged per user, then promoted into a real asset (laptop, PC, or server).
- Tasks (`/tasks`, `/task-comments`): `GET /tasks/paginate?scope=all|mine|created&status=OPEN,IN_PROGRESS&search=`, `GET /tasks/my-todos`, `GET|PUT|DELETE /tasks/:id` (GET adds `can {manage, work, delete}`), `PUT /tasks/:id/status`, checklist `POST /tasks/:id/checklist`, `PUT|DELETE /tasks/:id/checklist/:itemId`, attachments `POST /tasks/:id/attachments` (multipart `file`, 10 MB, extension allowlist), `GET|DELETE /tasks/:id/attachments/:itemId` (download streams with `Content-Disposition`), comments `GET /task-comments?taskId=` and `POST /task-comments {task, message}`. Creating a task (or adding assignees) writes `TASK_ASSIGNED` notifications for each assignee except the actor.
- Notifications: `GET /notifications?since=&limit=` (newest first, `since` is exclusive), `GET /notifications/unread-count`, `PUT /notifications/read-all`, `PUT /notifications/:id/read`. JWT + any role; scoped to the caller.
- Assets: `purchaseCost` (number ≥ 0, nullable) and `usefulLifeMonths` (int 1–600, default 36) on the asset schema and create/update DTO. Book value is straight-line from the purchase date; `GET /dashboard` adds `assets.totalPurchaseCost`, `assets.totalBookValue` (excludes SCRAP) and `assets.costedAssets`.
- UAM workflow is now called from Angular: `PUT /user-access-management/assign-uam-number/:id {uamNumber}`, `approval-from-line-manager/:id`, `close-uam/:id {note?}`, `reject-uam/:id {note?}`. They return only `{message}`, so `UamService` re-fetches the request afterwards.
- **UAM UI (2026-12-07):** `modules/uam` restyled to Ownure (`ow-page`, `ow-table`, skeleton/empty/error on list). Detail uses `<ow-stepper>` derived from `transaction[]` + status, `<ow-timeline>` for activity, network-services summary table, and workflow actions (assign number → `UAMNoCreate` + `Created`; approve → `UAMUpdate` + assignee/L1 + `AssignedToLineManager`; close/reject → `UAMUpdate` + assignee/L1, non-terminal). Create/update kept via `createUAM` / `updateAsset`.
- **Asset UI (2026-12-07):** `modules/asset` list uses `ow-page` / `ow-table`, `<ow-asset-status-pill>`, skeleton/empty/error; global top-bar search navigates to `/asset?q=` and `AssetResolver` + `AssetListComponent` pass `q` to `getAssets`. Full detail adds **Cost and value** panel (`purchaseCost`, `usefulLifeMonths`, `straightLineBookValue` from `shared/ui/status.ts` on `IAsset`). Create/edit step 1 adds purchase date, cost, useful life. Timeline maps ITimeline → `<ow-timeline>`. Scanned list, allocation bottom sheet, short-detail dialog, QR tile, spec list (`ow-spec-tile` grid) restyled. `asset-filter` chips UI only (still not wired to API). Legacy `details.component` create dialog and `asset-sub-detail-card` / `simple-timeline` unchanged.

### Asset detail page `/asset/:id` (2026-12-09)

- **Route:** App `path: "asset"` (`app.routing.ts`, `AssetGuard`) → child `path: ":id"` in `modules/asset/asset.routing.ts` with `EditAssetResolver`, lazy-loads `AssetFullDetailModule`.
- **Main component:** `modules/asset/asset-full-detail/asset-full-detail.component.{ts,html,scss}` (`app-asset-full-detail`). Module: `asset-full-detail.module.ts` (child route `""`).
- **Not tabs / no documents:** Single vertical stack of `ow-card` sections (no mat-tab, no attachments/docs UI).
- **Sections:** Header (back, name, status pill, brand/CPU logos) → Asset information → Cost and value → Allocation → Warranty (if any) → Specifications (laptop/pc/server only via `app-spec-card-list`) → QR code (`app-qrcode`) → Timeline (`app-asset-timeline` → `ow-timeline`) → Repair history (if any) → Related tickets table.
- **APIs:** Resolver preloads via `GET /asset/:id` (+ vendors, types, asset list). Page also calls `AssetService.getAssetDetailsById` → same `GET /asset/:id`, and `getAssetTickets` → `GET /ticketing/asset/:assetId?assetCode&serialNumber`. Logos via `BasicService` (CDN brand + local CPU SVGs). QR print via `QrService` (client-side only).
- **Child components:** `app-spec-card-list`, `app-qrcode`, `app-asset-timeline`; Ownure UI: `ow-skeleton`, `ow-error-state`, `ow-empty-state`, `ow-asset-status-pill`, `ow-stat-tile`, `ow-progress`, `ow-spec-tile`, `ow-timeline`, `ow-ticket-status-pill`, `ow-priority-pill`, pipe `owDate`.
- **Legacy:** `modules/asset/details/details.component` (`AssetDetailComponent`) is create/edit form leftover — routes for create/edit use `create-asset` module instead; not the `/asset/:id` page.

## Dashboard → list navigation & list filters (2026-12-09)

- **Admin dashboard** (`/dashboard`, Level 1): `modules/dashboard/dashboard/dashboard.component.html` uses `<ow-stat-tile>` with bare `link="/asset"|/ticket|/user` and **no `queryParams`**. Labels: In pool, Assigned, Down, Scrap → `/asset`; Open tickets → `/ticket`; People → `/user`; Fleet book value → `/asset`. Open-ticket status cells also `routerLink="/ticket"` with no status param. `coverageQuery()` exists in the TS but is unused in the template. Branch table / fleet mix are display-only (no click-through).
- **`ow-stat-tile`** (`modules/shared/ui/recipes.components.ts` `StatTileComponent`) already supports `[routerLink]="link"` and `[queryParams]="queryParams"` — ready for status deep-links once list pages read them.
- **Audit dashboard** (`/audit/dashboard`): four stat tiles (Total / Completed / In progress / Missing assets) with **no links**. Only “Audits” button → `/audit`.
- **Home** (`/home`, non–Level 1): module cards call `navigateToModule` → bare module paths; no query params. No VMS/visitor UI in Angular (backend-only).
- **Only list query-param wiring today:** layout top-bar search → `navigate(["/asset"], { queryParams: { q } })`. `AssetResolver` also understands `expiring` / `expired` / `expiringIn` / `warrantyType` for coverage, but `AssetListComponent.fetchAssets()` only passes `page, limit, searchQuery` and drops coverage on paginate/reload.
- **Asset API already accepts `allocationStatus`** (`getAssets(..., type, allocationStatus, order, sort, coverage?)` → `GET /asset/paginate`) but the list UI never sets it — so dashboard status cards cannot filter today.
- **Working status filters:** tickets (`app-ticket-filter` → `callStatus`), audits (status/branch/department selects), tasks (status + scope). Stub chip filters (not API-wired): `app-asset-filter`, `app-user-filter`. Vendor filter is a disabled placeholder.

## Domain concepts

- **Roles:** `level1` (admin, all permissions), `level2` (customizable “super admin” in the UI; backend register label says “Admin”), `level3` (non-IT employee).
- **Module permissions:** Create / View / Update / Delete per Asset, Ticket, User, UAM, Vendor, Branch, Department, Audit, Task. UI collapses these to Full, Read/Write, Read, or N/A. Extra flag `UAMNoCreate` gates assigning a UAM number.
- **Asset status:** In Pool, Assigned, Scrap, Down (timeline treats Down as repair).
- **Asset types:** laptop, PC, server, printer, monitor, mobile, UPS, battery, bag, headphone, dongle, keyboard, mouse, VC device, smart TV, AP, router, firewall, switches, projector, software, other. Schema also has furniture / online UPS outside the live type enum.
- **Warranty vs AMC:** on-site or off-site, with a 30-day expiry count on the dashboard API.
- **UAM actions:** Created → UAM number assigned → line manager → IT → Closed or Rejected. Request types: Create, Modify, Delete, Deactivate.
- **Ticket status:** Open, Assigned, In Progress, Hold, Vendor Dependency, Closed. Priority Low–Critical. Nature Incident or Request.
- **Audit status:** Open → In Progress (first scan) → Completed/Closed. Force-complete marks unscanned items missing.
- **Task:** code `TASK-0001` from an atomic counter (`task_counters`). Status OPEN → IN_PROGRESS → DONE (sets `completedAt`) or CANCELLED. Priority LOW / MEDIUM / HIGH / CRITICAL. Access: Level 1 or `TaskView` sees all tasks; others see tasks they created or are assigned. Manage (edit fields, assignees) = Level 1, creator, or `TaskView` + `TaskUpdate`. Work (status, checklist ticks) = manage or assignee. Create needs `TaskCreate`, delete needs `TaskDelete` (Level 1 bypasses the permission guard). New Level 3 registrations get `TaskView`, `TaskUpdate` by default — existing users must be granted Task permissions in the user editor (they can still see their own assigned tasks without them).
- **Lifecycle display names:** IN_POOL "In pool", ASSIGNED "Assigned", DOWN "In repair", SCRAP "Retired". The four Ownure logo phases double as status glyphs.

## Testing strategy

- Frontend: Karma/Jasmine (`ng test`). Mostly generated specs; not a product test suite.
- Backend: Jest (`npm test`). Coverage script exists; do not assume broad coverage.
- No e2e suite is wired in the frontend README (needs a runner). Backend has `test:e2e` config.

## Discovered edge cases

- **Paginate 500s (2026-12-07):** Several list services build `{ $or: [], $and: [] }` and Mongo rejects an empty `$and` (`$and argument must be a non-empty array`). `product-presets` never deleted the empty arrays. Others (audit, vendor, branch, client, ticketing, exe-agent) delete them, but still 500 when `page`/`limit` are missing because `(undefined - 1) * +undefined` becomes `NaN` for `$skip` in aggregates. Fix: coerce `page`/`limit` to positive integers (defaults 1/10), only push search `$or` when `searchText` is non-empty, and delete empty `$and`/`$or` before querying. Services hardened: `product-presets`, `audit`, `users`, `asset`.
- **List resolvers and navigation:** Angular cancels the route if a list resolver errors. `AuditResolver` now `catchError`s to `of(null)` so `/audit` still opens and the list’s error state + retry can show. `/dashboard` no longer uses `DashboardResolver` (2026-12-09): waiting on `GET /dashboard` kept the previous page on screen until the payload arrived. Any in-app navigation (not only Overview) covers the content area with `ow-overview-skeleton` from `NavigationStart` until the route finishes — list shape for Assets, Tickets, Tasks, People, and the rest; dashboard or home shape for those two routes. Skeleton fill is `--skeleton` / `--skeleton-shine` (2026-12-09). `--muted` matches `--background` in light mode, so the old fill was invisible until night mode. `GET /dashboard` runs its queries with `Promise.all` instead of awaiting them one by one. Lists also swap the table for row skeletons while `isLoading` is true, including the paginator’s next page. Do not put `DashboardResolver` back on `/dashboard`.
- Local `npm run start` can log "Listening to 8000" and then die with `MongoNetworkError` / TLS alert 80 (`tlsv1 alert internal error`). The URI and cluster are valid when a handshake succeeds. On 2026-12-07 Cloudflare WARP was connected (`104.28.219.91` / `2a09:bac5::`), and Atlas aborted many handshakes with alert 80. Tailscale was disconnected. Disconnect WARP and allow the machine's real public IP in Atlas Network Access, then start the API again.
- Level 3 sees only own tickets, own/assigned UAM, and own profile. Asset detail for another user is blocked.
- Asset delete is Level 1 only. Ticket delete is Level 1 only.
- Mobile audit endpoints are restricted to Level 2 at runtime.
- Web audit controller has JWT but method-level role decorators are absent.
- Allocation-form endpoint has no JWT.
- Exe-agent endpoints are any logged-in user (TODO comment for role checks).
- Ticket chat is any logged-in user who knows the ticket id.
- Assigning a ticket used to `delete` `_id` on the live ticket object, then closing the dialog called `GET /ticketing/undefined`. Update now sends a copy of the allowed fields and keeps `_id`. Cancel does not reload. The assign dialog shows a spinner while `GET /users/paginate` searches IT users. Confirm and form dialogs (`ow-confirm-panel`, `ow-dialog-panel`) share a 24px container inset in `styles/ownure/_material.scss`. Material's negative content/action margins are cleared on those panels so fields and buttons stay inside the inset. The asset assign sheet uses the same 24px on `.mat-bottom-sheet-container`. Close ticket uses 24px on `.ticket-close-dialog`.
- Production `ng build` failed because `layout.component.scss` is 4.31 kB and `anyComponentStyle.maximumError` was 4 kB. The error ceiling is now 6 kB. The 2 kB warning is unchanged. `nest build` succeeds.
- Deploy (2026-12-08): frontend `npm run deploy` builds with `API_BASE_URL` and runs `wrangler pages deploy`. The script publishes to Pages project `ownure` (`https://ownure.pages.dev`) and also to project `lunar`, because Cloudflare cannot rename a Pages project and the live domains `app.ownure.com`, `lunar.satyamev.com`, and `lunar-33o.pages.dev` are attached to `lunar`. Project-name checks must match the name cell, not a substring: `app.ownure.com` contains `ownure`. `set-env.ts` prefers `API_BASE_URL` from the process, then `API_BASE_URL` in `.env`, then `baseUrl`. Both frontend `.env` values are `https://lunar-api-typf.onrender.com`. `https://lunar-api.onrender.com` returns 503 and must not be baked in. Backend service `lunar-api` (`srv-dbrapsec6qcc73dbr6i0`, Singapore, free) serves `https://lunar-api-typf.onrender.com` and `GET /health`. The service name and Atlas database `asset_management_lunar` stay as they are so the live URL and data do not move. `CORS_ORIGIN` on Render is `http://localhost:4200,http://127.0.0.1:4200,https://lunar.satyamev.com,https://lunar-33o.pages.dev,https://*.lunar-33o.pages.dev,https://app.ownure.com,https://ownure.pages.dev,https://*.ownure.pages.dev`. An env-var API update does not start a deploy by itself; `render deploys create` does. A rejected origin gets a 404 on `OPTIONS` with no `Access-Control-Allow-Origin` header. `src/main.ts` allows exact origins and `*` patterns.
- Asset, ticket, and user Export buttons download CSV from `GET /reports/*` for Level 1 and Level 2 with view access. Vendor export stays commented out. CSV is built in the backend without a spreadsheet library.
- UAM emails are prepared; `sendEmail` is commented out. PDF generation still runs.
- Forgot-password UI calls an endpoint that does not exist on the backend. Password reset that does exist is an admin reset for Level 1/2.
- AD login is not on the Angular sign-in form.
- QR encodes the database id, while audit scan accepts asset id or asset code.
- Call-medium values differ in casing between frontend and backend enum.
- Ticket sub-category is on the form; the schema field is commented out.
- Vendor populate path may not match the schema field name (`venderId` vs `vendorId`).
- Default admin user is seeded on startup if missing. Treat credentials as a production risk; do not publish them.
- Laptop, PC, and server short-detail cards used the opposite warranty icon: a future `warranty[0].endAt` showed a red cross, and an expired date showed a green check. Printers and other types, the bottom sheet, and the full detail page already used the correct direction. The icon only looks at the first warranty entry. Latitude 5440 (`AMD-LT-0108`) ends `2026-10-11T04:45:00.000Z`, which is still in force.
- Material typography `$font-family` in `styles.scss` and `theme.scss` must be one quoted string. An unquoted comma list fails the Sass build and blocks the dev server from picking up later template changes.
- Task attachments are stored on local disk under `<backend cwd>/uploads/tasks` (git-ignored). Render's free web service has an ephemeral disk, so attachments disappear on every deploy/restart; the download endpoint then returns 404 "file is no longer available". Use a persistent disk or object storage before relying on attachments in production.
- `AuthInterceptor` used to send the user to `/not-found` on any status-0 error. Background polling marks its requests with the `BACKGROUND_REQUEST` `HttpContextToken` so an API blip doesn't navigate away. Note the interceptor replaces all request headers with just `Authorization` (custom headers are dropped) — use `HttpContext` for flags.
- Notification polling baselines on the first poll (no toasts for old items); if the first poll is empty it uses the epoch as `since`, so the server clock decides what's new.
- The chime uses Web Audio and only arms after the first pointer/key event (autoplay rules). Mute is per user in `localStorage['ownure-mute:<userId>']`.
- `angular.json` no longer includes Material's `indigo-pink.css`, and favicon/manifest assets changed — a running `ng serve` must be restarted to pick that up.
- Focused outline inputs turn into a solid dark box if `.mat-form-field-outline-thick` gets a background. That element covers the whole field. Set `color` for the border and keep `background-color` transparent.

## Regression risks

- Changing role or permission checks affects both guards and the sidebar. Level 1 dashboard vs everyone else’s Home must stay split.
- Asset assignment writes allocation status and a transaction used by the timeline. Skipping the transaction breaks history.
- Promoting a scanned asset deletes the scan and creates a real asset. Partial failure can duplicate or lose the scan.
- Audit complete with force marks everything unscanned as missing. Do not change that default silently.
- UAM status transitions are ordered. Updating a closed/rejected request is blocked for non–Level 1.
- UPS create also creates child battery assets.
- Tailwind runs with `important: true`, and `styles.scss` has a neutral bridge (`.bg-white` → card, `.text-gray-*` → token text, `.shadow*` → none). Removing the bridge before every template is migrated will bring back light-only colours in dark mode.
- `PermissionService` matches permissions by substring of the module token (`TASK`, `USER`, …). A new module name that is a substring of another permission would cross-match.
- `PermissionGuard`/`RolesGuard` deny when their decorator is missing — every new controller method needs `@Roles(...)`.
- The sidebar Tasks item is shown to every signed-in user (`AuthService.checkTask()`); the page itself relies on backend scoping.

## Brochure and local demo data

- Product brochure source is `brochure/index.html` in the Angular repo. The print file is `brochure/AssetHub-Platform-Overview.pdf`. Screenshots live in `brochure/shots/`. Satyamev Infotech Private Limited is illustrated customer data for that brochure, not a tenant in the product.
- Demo load scripts live in the backend and are not started with the API. Both keep the existing administrator login. `scripts/seed-satyamev.ts` is the small brochure set. `scripts/seed-org.ts` (`SEED_CONFIRM=production npm run seed`) writes a large Satyamev organization directly to Mongo. It refuses to run when the URI has no database name, because Mongoose would use `test`.
- Production Render `MONGODB_URI` uses database `asset_management_lunar` on the same Atlas cluster. Local `.env` now uses that same database name. A URI with no path still lands in `test`, which the portal does not read.
- On 2026-11-14 the portal database was filled through `scripts/push-org-api.js` against `https://lunar-api-typf.onrender.com` because this machine could not open a direct Atlas connection. Result visible to the API: 407 users (including admin), 8 branches, 10 departments, 6 vendors, 641 assets, 240 tickets, and one stock-check audit per office. Employee password is `Demo@12345`. Meera Shah’s laptop code is `SIPL-AMD-LT-0108`. Signup sets `createdAt` to now, so the dashboard treats these accounts as this week’s joiners. The local API process keeps the database name it had at startup until it is restarted.
- Laptop, PC, and server memory and disk sizes are stored as whole gigabytes (`mem.total`, `memLayout.size`, `diskLayout.size`). Spec cards append the label “GB”. Storing bytes makes the card show values such as 34359738368 GB.
- `scripts/capture-brochure-shots.js` retakes the screenshots against a running API (`:8000`) and Angular app (`:4200`). Run it with Node 20; the machine default may be newer than Puppeteer 20 supports.
- Level 3 “my allocated assets” compares the signed-in user id with `String(...)`. An object-to-string comparison used to hide that person’s own equipment.

## Historical implementation details

- Online UPS type is commented out of the enum; UPS + battery parent/child remains.
- `audit-assets` verify endpoint is fully commented out.
- Reports used to be an empty controller. CSV export now lives in `src/reports` and is mounted from `app.module.ts`. Ticket number in the CSV is the document id because tickets have no separate number field.
- Product-preset role decorators are commented out.
- Socket.io appears only as a transitive frontend dependency, not as an app feature.

## Visual system (2026-12-07, Ownure)

Replaces the 2026-09-23 "studio" shell. Sidebar 232 px (72 px collapsed, `localStorage['ah-nav-expanded']`), white with a right border, `ow-logo` (22) or `ow-mark` (24) at the top; items 40 px, radius 8, active = ink fill + white 600. Two groups: Overview, Assets (submenu for Level 1: All assets / Scanned), Tickets, Tasks (badge), Access (submenu: All requests / New request), Audits — divider — People, Offices, Departments, Vendors, Reports. Below 1024 px the drawer switches to `over` mode behind a menu button. Top bar 64 px: page title (Space Grotesk 22/600), asset search (→ `/asset?q=`, shown with asset access), notification bell, avatar menu (theme light/dark/system, mute sound, full screen, sign out). Content on `--background`, cards flat (1 px border, radius 16, no shadow), primary buttons ink, indigo for links/data. Toasts are navy (`ow-toast-host`, top right). Field labels and table headers are uppercase with no extra letter-spacing. The `.overline` class is gone; those labels use `uppercase caption font-semibold`. Avatar initials stay uppercase.

## Deploy-readiness audit (2026-09-23)

Not production-ready. Parallel work is split so agents do not edit the same files. See the chat prompts; do not start a second agent on a file another agent owns.

- **Auth (rechecked 2026-10-06):** JWT secret is `requireJwtSecret()` from `process.env.JWT_SECRET` (`src/common/utils/jwt-secret.util.ts`). Boot throws if it is missing, blank, or the literal `JWT_SECRET`. Login has no rate limit. CORS allows `http://localhost:4200` and `http://127.0.0.1:4200` unless `CORS_ORIGIN` is set. Helmet is enabled. `RolesGuard` and `PermissionGuard` deny the request when the decorator is missing (`guards.spec.ts`).
- **Open routes:** `POST /allocation-form` now requires JWT and Level 1 or 2. Exe-agent routes require JWT and Level 1 or 2. AD is commented out of `app.module.ts` but `TicketingModule` still imports `ActiveDirectoryModule`, so AD routes stay mounted. AD login endpoints are public; AD user listing is Level 1/2.
- **Privilege:** `PUT /users/:id` accepts `role`. `PUT /auth/reset-password` lets Level 1/2 set any user’s password. Ticket chat requires ticket view or update; Level 3 is limited to their own ticket in `chat.service.ts`. Web audit routes use JWT and audit permissions. UAM number/approve/close/reject are called from the access request detail page since 2026-12-07.
- **Dashboard (Ownure 2026-12-07):** `/dashboard` uses `ow-stat-tile` KPIs (status counts, open tickets, people, fleet book value), `ow-lifecycle-bar`, assets-by-office table, open-ticket breakdown, new joiners, My to-dos. Removed from layout (widgets still in repo): recent-assets list, user-distribution chart, warranty coverage table. API fields still unused: Closed ticket count, `itUserSpecificDetails`, UAM totals. Clicking Overview (2026-12-09) swaps in `ow-overview-skeleton` immediately (`variant` `dashboard` for Level 1, `home` for everyone else) and fills it when `GET /dashboard` or the home module calls return. Refresh on a loaded dashboard still dims the tiles instead of replacing them with the skeleton.
- **Reports:** Level 1 `/report` downloads the three CSVs (5,000-row cap) and shows warranty and AMC figures. List export buttons call the same endpoints for Level 1 and Level 2 with view permission.
- **Dead UI:** Settings guard always returns false. Forgot-password links to a route and `api/auth/forgot-password` that do not exist. Vendor export stays commented out. Asset edit `routerLink` is a single path segment. UAM delete calls `/uam/:id`; user delete calls `/user/:id`. UAM get-by-id searches the in-memory list. UAM status chips reuse asset statuses. List paginators bind `[length]` to `totalPage`.

## Coverage tracking

| Module | Brochure status | Notes |
| --- | --- | --- |
| Auth / roles | In the brochure | Three roles, module table |
| Dashboard / home | In the brochure | Admin dashboard and employee home, Satyamev data |
| Assets / scan / QR / timeline | In the brochure | Inventory list and Latitude timeline |
| Tickets / chat | In the brochure | Ticket conversation |
| UAM / PDF | In the brochure | Request list; email send still disabled in code |
| Audit / mobile API | In the brochure | Audit dashboard |
| Branch / department / vendor | In the brochure | Five offices and seven departments |
| Client / visitors / presets / allocation PDF | Inventoried as partial | Backend or unwired |
| Reports | Shipped for Level 1 | CSV export; settings still hidden |
| Payments / SMS / IoT | Not present | |
| Ownure brief | `OWNURE_BRIEF.md` (2026-10-06, renamed 2026-12-08) | Brochure source. No AI, no Graph/M365, no time-saved metric in code. |
| Ownure restyle (2026-12-07) | Shipped | See "Visual system". Screens: dashboard/home, assets (+ cost and value), tickets (**done 2026-12-07**), access requests (+ workflow actions), tasks (**done 2026-12-07**), audits (**done 2026-12-07** + mobile scanner), directory, errors |

### Task module (Ownure, 2026-12-07)

- **List:** `ow-page`, scope segments (`mine` / `created` / `all` when `TaskView`), status + search filters, `ow-table` with avatars, due dates, pills, checklist fraction, paginator; skeleton / empty / error.
- **Create:** form with assignee picker (`AutoCompleteService` → `users/dropdown-list` fallback), checklist lines, linked entity from `?assetId|ticketId|uamId`; `TaskCreate` permission on New task.
- **Detail:** status actions from `can.work|manage|delete`, inline edit when `manage`, checklist, attachments (upload progress, blob download), `ow-comment-thread`, `ow-linked-strip`, field grid; `NotificationService.refreshTodos()` after mutations.

### Audit module (Ownure, 2026-12-07)

- **List:** `ow-page`, filters, `ow-status-pill kind="audit"`, progress column, paginator; Level 2 **Scanner** → `/audit/scan`; skeleton / empty / error (already in place).
- **Dashboard / create / detail / report:** Ownure cards, stat tiles, `ow-table`, `owDate`, confirmation dialog for complete (replaces `window.confirm` on detail).
- **Mobile scanner (Level 2):** Routes `audit/scan` (picker via `getAuditsForMobile`) and `audit/:id/scan` (before `:id` in routing). Scanner uses `BarcodeDetector` + `getUserMedia`, manual code fallback, `scanAuditAsset` / `completeAuditFromMobile`, 390px layout, sticky **Complete audit** (44px targets).
- **Regression:** Mobile scan API still Level-2-assigned-only at backend; web complete unchanged (`completeAudit`).

### Ticket module (Ownure, 2026-12-07)

- **List:** `ow-page` + header toolbar (export/create), `app-ticket-filter` (status → `callStatus` query on `GET /ticketing/paginate`), `ow-search`, `ow-table` with `ow-priority-pill` / `ow-ticket-status-pill`, skeleton / empty / error + paginator.
- **Detail:** compact `ow-stepper`, `ow-field-grid`, `ow-linked-strip` when `assetId` present (loads via `AssetService`), `ow-comment-thread` wired to `getTicketChat` / `postTicketChatComment`; optional **Create task** → `/task/create?ticketId=`.
- **Create / assign:** Ownure form + `ow-confirm` assign dialog; permissions and update payloads unchanged.
- **API:** `TicketService.getTickets` accepts optional `callStatus` filter (backend already supports extra query keys).
| Tasks / notifications | Backend + core + shell + `modules/task` list/create/detail (2026-12-07) | — |

### Directory + error pages (Ownure, 2026-12-07)

- **People (`user`):** `ow-page`, toolbar with `app-user-filter` + `ow-search`, `ow-table` list (role `ow-pill`, skeleton / empty / error, paginator). Create/edit `details` keeps full permission matrix including **Task** row; `ow-table` + `app-access-pill` (now `ow-pill` tones).
- **Offices (`branch`):** Card grid (`app-branch-card`) matching brochure layout — spec rows, brand Edit CTA; loading/error/empty states.
- **Departments:** Two-column card grid (`app-department-card`), active/inactive `ow-pill`, edit/delete actions.
- **Vendors:** `ow-page` + table pattern like People; `app-vendor-filter` placeholder (token-styled).
- **Reports:** Download panels + `title-card` → `ow-stat` KPI tiles for warranty/AMC counts.
- **Errors:** Centered shell with `ow-mark`, headline, CTA, `© Ownure` footer (`not-found`, `server-unavailable`; `unauthorized` still redirects in constructor).
- **Shared touched:** `user-filter` (chip filter UI), `title-card`, `theme-toggler` (`ThemeService` segmented), `access-pill`.
- **Left undone (same ownership):** `user-full-detail`, branch/department/vendor create forms still legacy Tailwind/hex in places; vendor `detail` stub; `user-filter` chips not wired to API.

## Final Ownure sweep (2026-12-07)

- Frontend `ngc --noEmit` and backend `tsc --noEmit` both clean.
- Spec-card-list, asset-timeline, vendor list import `OwnureUiModule`; `TicketFilterComponent` exported from `SharedModule`.
- Removed legacy `ops-*` / `metric*` / `spec-*` alias block from `styles.scss`. Remaining create dialogs that still use Tailwind gray utilities are covered by the neutral bridge (`.bg-white` → card, `.text-gray-*` → tokens, shadows stripped).
- Known follow-ups (non-blocking): deeper Ownure pass on create-asset stepper steps beyond step 1, `branch-create` / `department-create` / `vendor/create` forms, `user-full-detail`, unused `asset-filter` API wiring, Level-2 `canActivate` on scan routes (component guard only today), persistent disk for task attachments on Render.

## Backend list / filter / pagination (dashboard drill-down, 2026-12-09)

Shared shape: most list APIs return `IPaginatedResponse` (`limit`, `page`, `totalPage`, `totaldata`, `data`) from `assets-management-backend/src/common/interfaces/paginate.interface.ts`. There is **no shared filter helper** — each module copies the same schema-string-fields + `$and`/`$or` pattern. `PaginatinoDto` (`page`, `limit`) exists but is unused by controllers. Sort is almost always hardcoded `{ createdAt: -1 }` (tasks: `updatedAt`). No `sortBy`/`sortOrder` query params anywhere.

### Asset — `GET /asset/paginate`
- Controller: `src/asset/asset.controller.ts` passes `@Query() query` plus `expiring` / `expiringIn`.
- Filter: `AssetService.assetFilters` in `src/asset/asset.service.ts`.
- Reserved keys (not field filters): `limit`, `page`, `searchText`, `expiring`, `expiringIn`, `warrantyType`, `expired`.
- Any other query key becomes an `$and` predicate: MongoId → ObjectId equality; else case-insensitive `$regex`.
- Useful drill-down keys: `allocationStatus`, `branch`, `type`, `category`, `subCategory`, `location`, `client`, `vendorId`, `allocationToUserId`, `assetCode`, `name`, `sr_no`.
- Status enum `AssetsAllocationStatus`: `IN_POOL`, `ASSIGNED`, `SCRAP`, `DOWN`. There is **no** `AVAILABLE` — pool assets are `IN_POOL`.
- Always excludes children: `parentAssetId: { $eq: null }`. LEVEL3 forced to own `allocationToUserId`.
- Warranty mode (`expiring`/`expired` truthy) **replaces** the whole filter with `_id: { $in: coverageIds }` (optional `warrantyType=WARRANTY|AMC`, `expiringIn` days default 30).

### Tickets — `GET /ticketing/paginate`
- Passes full `query`. Filter field for status is **`callStatus`** (not `status`). Values: `Assigned`, `Closed`, `Hold`, `In Progress`, `Open`, `Vendor Dependency`.
- Also filterable: `priority`, `category`, `subCategory`, `callMedium`, `natureOfCall` (`Incident`|`Request`), `requestFromUserId`, `assignedToUserId`, `description`, `subject`. ObjectIds are regex-matched (unlike assets). LEVEL3 scoped to `requestFromUserId`.

### Users — `GET /users/paginate`
- Controller **only forwards** `page`, `limit`, `searchText` — service can filter arbitrary keys but they never arrive. Gap for branch/role/isActive drill-down unless controller is widened.

### UAM (access requests) — `GET /user-access-management/paginate`
- Role-based visibility only + optional `id`. **No** `status` / `searchText` / branch filter despite dashboard `branchWiseUAM` status counts. Status enum `UAMAction`: `Created`, `UAMNumberCreated`, `AssignedToLineManager`, `ApprovedByLineManager`, `AssignedToITAfterApprovalOfLineManager`, `Closed`, `Rejected`. Page math is 0-indexed internally (inconsistent).

### Audits — `GET /audit/paginate`
- Explicit: `page`, `limit`, `searchText`, `status`, `branchId`, `departmentId`. Status: `OPEN`, `IN_PROGRESS`, `COMPLETED`, `CLOSED`. Stats: `GET /audit/statistics/overview`.

### Visitors — `GET /visitor-management-system/visit/paginate`
- Accepts `searchText` but service ignores all filters (empty filter). No visit status field; check-in/out inferred from `actualVisitFromDateTime` / `actualVisitToDateTime`.

### Tasks — `GET /tasks/paginate`
- Explicit: `page`, `limit`, `scope` (`mine`|`created`), `status` (comma-separated `OPEN,IN_PROGRESS,DONE,CANCELLED`), `search` (not `searchText`).

### Other paginate
- Branch/Vendor controllers strip to `page/limit/searchText` only.
- Client / product-presets / exe-agent: full query passthrough + same generic string-filter pattern.
- Department: no paginate (list all).
- No complaints module. "Requests" ≈ UAM or tickets with `natureOfCall=Request`.

### Dashboard `GET /dashboard`
- Asset cards: `assetStatusCount.{IN_POOL,ASSIGNED,SCRAP,DOWN}` via `$group` on `allocationStatus`. Display labels `['In Pool','Assigned','Scrap','Down']`. Branch cards: `branchWiseAssetAllocationAssets` with same status keys + `_id` branch id → drill with `branch=<id>&allocationStatus=<STATUS>`.
- Ticket cards: `ticketStatusCount` grouped on `callStatus` → drill `callStatus=<value>`.
- IT user: `assignedTickets` (any status for assignee), `ongoingTickets` (`Assigned`|`In Progress`|`Open`), `todaysCompletedTickets` (closed today by `ticketClosedAt`).
- Users: `totalUsers`, `thisWeekNewJoinees`, `branchWiseUsers` (no matching user list status filter).
- UAM: `totalUAM`, `branchWiseUAM` by status — list API cannot filter those today.
- Warranty cards: use asset paginate `expiring=true` / `expired=true` (+ `warrantyType`, `expiringIn`).
- VMS dashboard separate: `GET /visitor-management-system/visit/dashboard` → thisMonthVisitors, dailyAverage, averageVisitHours.

