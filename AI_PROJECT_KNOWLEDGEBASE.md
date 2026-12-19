# AI Project Knowledge Base

Last updated: 2026-12-19. Source: both open repos (Angular frontend + NestJS backend). This is an internal map, not client copy. Brochure source remains `brochure/`. The product is branded **Ownure**. The silver palette token is `--silver` (it used to be `--lunar`). The live Render service is still `lunar-api` and the Atlas database is still `asset_management_lunar`; those names are the existing resources, not the product name. Changing them would point the app at a new empty service or an empty database.

## Architecture understanding

- **Frontend:** Angular 14 SPA (`asset-management-frontend-angular`). Material + Tailwind. ApexCharts (`ng-apexcharts`) powers the Level 1 Overview insight charts (`insights-charts`). QR codes generated in the browser (`qrcode`).
- **Backend:** NestJS 9 (`assets-management-backend`), Node 18–24. REST controllers under `src/*`. JWT via Passport. MongoDB via Mongoose.
- **PDF:** Puppeteer renders HTML/EJS to PDF for User Access Management forms and the laptop allocation checklist.
- **Email:** Nodemailer over Gmail SMTP. UAM email send is implemented but the call site is commented out.
- **Branding:** Ownure. Title is `Ownure` or `<Page> · Ownure` (set by `LayoutComponent.setPageTitle`). Favicon `src/favicon.svg` (+ PNG fallbacks and icons in `src/assets/brand/`), `src/manifest.webmanifest` (theme `#0B1324`, background `#F6F7FB`). The Rikiel/Lunar/AssetHub logos and names are removed from `src`. UAM and allocation PDFs are still written for APCER (the client organization on the forms).
- **Design system (2026-12-07):** tokens from `design/tokens/globals.css` live in `src/styles/ownure/_tokens.scss` (`:root` + `.dark`). `_base.scss` (type classes), `_components.scss` (`ow-*` recipe classes), `_material.scss` (Material 13 legacy widgets re-themed with CSS vars so dark mode works). Tailwind 3 `tailwind.config.js` maps token colours (`bg-card`, `text-muted-foreground`, …) — opacity modifiers don't work on var colours. Shared Angular kit in `src/app/modules/shared/ui/` (`OwnureUiModule`, exported by `SharedModule`): logo/mark, status pills and phase glyphs, stat tile, lifecycle bar, stepper, timeline, linked strip, progress, avatars, skeleton/empty/error states, comment thread, checklist, attachment row, toast host, pipes `inr`, `inrCompact`, `owDate`, `owRelative`, `statusLabel`, `statusTone`. Lucide icons are a build-time subset sprite: `scripts/build-lucide-sprite.cjs` scans `src` for `lucide:<name>` and writes `src/assets/icons/lucide.svg` (registered as the `lucide` namespace); re-run after adding icons (`npm run icons`, also part of `npm run build`).
- **List filters (2026-12-09, pill row 2026-12-19):** Shared `.ow-list-filters` in `_components.scss` — one wrapping row (gap 10px, padding 16×20), search/`__grow` flexes (`max-width: 320px`), selects `width: auto` (140–200px) so they no longer stack full-width under `.ow-select { width: 100% }`. Inputs, selects, and search fields in that row are 38px pills (`border-radius: 999px`, `--muted` fill). Hints use `__meta` full-width second row. Applied on asset, ticket, user, vendor, UAM, audit, and task lists. Chip filters (`app-asset-filter`, `app-user-filter`) are single-line 38px pill shells with horizontal chip scroll; inner chip inputs stay radius 0 because the shell is the visible control. `app-ticket-filter` / `app-vendor-filter` use `:host { display: contents }` so their selects participate in the row.
- **Theme:** `ThemeService` (`core/theme`) toggles `.dark` on `<html>`; mode light/dark/system in `localStorage['ownure-theme']`; a pre-paint script in `index.html` applies it before Angular boots. Avatar menu in the top bar switches it.
- **No multi-tenant layer, no websocket product feature, no offline mode, no payment gateway.** Notifications are polled (30 s, only while the tab is visible).

## Feature inventory (plain English)

Modules in the web app sidebar:

| Module | Who sees it | What it does |
| --- | --- | --- |
| Dashboard | Level 1 only | Ownure `ow-page`: status KPI stat tiles, executive snapshot from `GET /dashboard/insights`, ApexCharts for fleet/money/coverage/desk/access/audit, data-confidence strip, fleet lifecycle bar, fleet book value, offices table with Tickets/100 and Health rank, open ticket counts, new joiners, My to-dos |
| Home | Everyone except Level 1 | Ownure module cards (`ow-card` + `ow-icon-tile` + `ow-pill`), coverage `ow-callout`, Tasks module card, My to-dos, allocated assets |
| Asset | Permission-gated | Register, search, assign, status changes, QR print, timeline. Level 1 also sees Scanned Asset |
| Ticket | Permission-gated | IT helpdesk tickets with chat |
| User | Permission-gated | Employee directory, roles, module permissions |
| U.A.M | Permission-gated | Windows access requests: create, manage, approve |
| Vendor | Permission-gated | Supplier records |
| Branch | Permission-gated | Office/site records. Card opens `/branch/:id` with people, assets, tickets, audits, UAM, and office KPIs. Edit is `/branch/edit/:id`. |
| Department | Permission-gated | Department records. Card opens `/department/:id` with people, assigned assets, tickets, audits, and UAM. Edit is `/department/edit/:id`. |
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
- **Asset preview dialog (2026-12-09):** `shared/asset-short-detail` is an identity card, not a generic “Asset preview” form. The title is the asset name when it differs from the code, otherwise the code (`sr_no` or `assetCode`). The meta line is type · office. The status pill and brand logos sit on the right. The type icon comes from a map (`lucide:printer`, `lucide:laptop`, and the rest; unknown types use `lucide:package`). Facts are a label/value list; the QR sits in its own tile. An asset with no assignee shows “Unassigned” and is not a link. Laptop, PC, and server stay wider (820px) and still show model, serial, warranty, and `app-spec-card-list`. Other types stay at 560px and only add category, location, serial, purchase date, PO, and warranty when those values exist. Delete, Close, More details, QR print, and opening the current user are unchanged. Opened from the asset list and audit detail with `panelClass: "ow-dialog-panel"`.

### Asset detail page `/asset/:id` (2026-12-09)

- **Route:** App `path: "asset"` (`app.routing.ts`, `AssetGuard`) → child `path: ":id"` in `modules/asset/asset.routing.ts` with `EditAssetResolver`, lazy-loads `AssetFullDetailModule`.
- **Main component:** `modules/asset/asset-full-detail/asset-full-detail.component.{ts,html,scss}` (`app-asset-full-detail`). Module: `asset-full-detail.module.ts` (child route `""`).
- **Layout (redesign 2026-12-09):** Layout + visual UX only (no new actions/APIs). Header → KPI strip (status, current user, book value, related ticket count) → task-detail-style two-column body from 1024px (`1.6fr` main + aside). No tabs / no documents / no Edit-Assign header CTAs.
- **Main column:** Asset information (deduped fields) → Specifications (laptop/pc/server via `app-spec-card-list`) → Timeline (`app-asset-timeline` → `ow-timeline`) → Repair history (if any) → Related tickets table.
- **Aside:** Allocation → Cost and value → Warranty (if any) → compact QR (`app-qrcode`).
- **APIs:** Resolver preloads via `GET /asset/:id` (+ vendors, types, asset list). Page also calls `AssetService.getAssetDetailsById` → same `GET /asset/:id`, and `getAssetTickets` → `GET /ticketing/asset/:assetId?assetCode&serialNumber`. Logos via `BasicService` (CDN brand + local CPU SVGs). QR print via `QrService` (client-side only).
- **Child components:** `app-spec-card-list`, `app-qrcode`, `app-asset-timeline`; Ownure UI: `ow-skeleton`, `ow-error-state`, `ow-empty-state`, `ow-asset-status-pill`, `ow-stat-tile`, `ow-progress`, `ow-spec-tile`, `ow-timeline`, `ow-ticket-status-pill`, `ow-priority-pill`, pipe `owDate`. KPI labels use `assetStatusLabel` from `shared/ui/status.ts`.
- **Legacy:** `modules/asset/details/details.component` (`AssetDetailComponent`) is create/edit form leftover — routes for create/edit use `create-asset` module instead; not the `/asset/:id` page.

## Dashboard → list navigation & list filters (2026-12-09)

The URL is the source of truth for every list. Dashboard cards, office cells, ticket status cells, the new-joiner link, and audit tiles open the matching list with the filter already in the query string. Changing a filter, page, or sort writes the same params back with `replaceUrl` and `queryParamsHandling: 'merge'`. Blank values, `page=1`, and `limit=10` are omitted. Changing a filter clears `page`. Search stays debounced. Controls that are filled from the URL use `emitEvent: false` so they do not write a loop. Native `<select>` menus use `[ngModel]` (a `[value]` binding does not keep the selected option). `ngModelChange` handlers ignore a value that already matches the URL.

Shared reader/writer: `src/app/core/list-query.ts` (`readListQuery`, `writeListQuery`, `sortChoice`, `applySortChoice`).

URL contract (omitted params keep page 1, 10 rows, newest first, no filter):

- `q` search text (API `searchText`; tasks also accept `search`)
- `page` 1-based, `limit`
- `sort` field, `order` `asc` or `desc`
- Assets: `allocationStatus`, `branch`, `departmentId`, `type`, `category`, plus coverage `expiring`, `expired`, `expiringIn`, `warrantyType`
- Tickets: `callStatus` (comma means any of these), `priority`, `category`, `branch`, `departmentId`
- People: `branch`, `departmentId`, `role`, `joinedWithin` (days)
- Audits: `status`, `branchId`, `departmentId`
- Tasks: `status`, `scope`
- UAM: `status`, `branch`, `departmentId`
- Vendors: `q`, `page`, `limit`, `sort`, `order`

Clicks:

- In pool / Assigned / Down / Scrap → `/asset?allocationStatus=IN_POOL|ASSIGNED|DOWN|SCRAP`. The asset page shows a clearable status select. The stub chip filter stays unwired.
- Open tickets → `/ticket?callStatus=Open,Assigned,In Progress,Hold,Vendor Dependency` (`openTicketQuery` in the dashboard component). The ticket status select shows that combination as “Open tickets” via `extraOption` on `app-ticket-filter`.
- Each open-ticket cell → `/ticket?callStatus=<that status>`.
- People → `/user` (full headcount). Fleet book value → `/asset` (whole fleet).
- Offices table name → `/branch/:id`. Count cells still drill into filtered lists: people `/user?branch=`, assets `/asset?branch=&allocationStatus=`, open tickets `/ticket?branch=&callStatus=<open set>`, coverage `/asset?branch=&expiring&expired`. The asset, people, ticket, and UAM pages show “One office” or “One department” with Clear. `OverallBranchAssetDetailTableModule` imports `RouterModule` so those anchors can bind `routerLink`.
- New joiners “View people” → `/user?joinedWithin=7`, with a clearable “Joined in the last N days” caption. `ow-empty-state` accepts `actionQueryParams`.
- Audit dashboard: Total → `/audit`, Completed → `/audit?status=COMPLETED`, In progress → `/audit?status=IN_PROGRESS`. Missing assets stays a count (no list filter matches that number).

Task defaults stay out of the URL: status `OPEN,IN_PROGRESS` and scope `mine` are omitted. Choosing every status writes `status=all`, because an omitted status means the default. Scope `created` and `all` are written. The task list still omits `scope` on the API call when it is `all`.

Top-bar search: on exactly `/asset` it merges `q` and resets `page`, so `allocationStatus` stays. From any other route it opens `/asset` with only `q`.

Lists that read and write the URL: assets, tickets, people, audits, tasks, UAM (status select added), vendors. Resolvers pass the same params into the first fetch. Audit and task subscribe to their reload subject before `queryParamMap`, because that map emits synchronously and the first reload would otherwise be lost.

Verified in the running app (2026-12-09): Assigned opens `/asset?allocationStatus=ASSIGNED` with the status select on Assigned and 601 assets; page 2 keeps the filter; clearing status returns `/asset` and 641 assets; a pasted `page=2&sort=name&order=asc` URL reloads that slice. Open tickets shows 200 with the combined status; the Open cell shows 40; clearing status returns `/ticket` and 240. The AMD assigned cell opens 135 assets for that branch with the office caption. `/user?joinedWithin=7` shows the caption and an empty list (0 joined this week); Clear returns `/user`. Audit in-progress opens with the status select set and “0 audits match your filters”.

## Executive Overview insights (2026-12-19)

Level 1 Overview keeps the original `GET /dashboard` tiles and adds `GET /dashboard/insights` (Level 1 and Level 2). The Angular dashboard loads both with `forkJoin`. If insights fail, the original tiles stay and an error state offers retry.

`InsightsDashboardService` (`src/dashboard/insights-dashboard.service.ts`) returns `{ snapshot, money, fleet, coverage, desk, access, audit, offices, dataQuality }`.

## Visual redesign (2026-12-19)

Layout language only. Color hex values in `_tokens.scss` are unchanged (`--background`, `--card`, `--brand`, status colors, Inter / Space Grotesk, `.dark`). Sidebar and top bar are unchanged. No new trend, sparkline, or week-over-week data.

Shared recipes:
- `.ow-page` padding 28 / gap 20.
- `.ow-card` radius 20, softer border (`color-mix` of `--border` at 80%), lift via `--shadow-card` (ink/black alpha only; light `rgb(11 19 36 / …)`, dark `rgb(0 0 0 / …)`).
- `.ow-stat` radius 18, more padding, icon in `.ow-stat-icon-wrap`. `ow-stat-tile` accepts `size` `default` | `hero` | `compact`. Nested `.ow-card .ow-stat` drops the shadow and uses `--muted` so KPI strips inside cards do not double-lift.
- `.ow-stat-grid--hero` is 3 columns on desktop and 1 column below 900px. `.ow-stat-grid--compact` uses a denser auto-fill.
- `.ow-table` header 42px, body row 52px (computed ~60px with padding), hover `--brand-subtle`.
- Dialogs and `.mat-bottom-sheet-container` use 24px radius. Bottom-sheet radius needs `!important` because Material’s default `4px` otherwise wins.
- Form helpers: `.ow-form-page`, `.ow-form-grid`, `.ow-span-*`, `.ow-form-actions`. Create-asset stepper sits outside `.ow-page`; `app-create-asset` pads the stepper.

Overview (`/dashboard`) is the signed-in landing page (`/` redirects there). Mixed KPI grid — hero Assigned / Open tickets / Fleet book value, then a 4-column compact strip for In pool / Down / Scrap / People, then insight attention tiles at `size="compact"`. Stat grids use `auto-fit` so tiles stretch across the row; `auto-fill` left empty tracks and made the landing strip look unchanged. Hero tiles stay 3-across down to 720px. Charts stay in 2-col cards; Apex colors stay `--chart-*`. `/home` is Level 2/3 only (`ElseAdminGuard`); Level 1 hitting `/home` redirects to `/dashboard`. Home keeps the same module cards, to-dos, and allocated assets with the new card rhythm.

Lists inherit the card, table, and pill-filter recipes. Office and department grids use 20px gap and card hover lift. Detail pages keep existing actions and 1.6fr / aside (asset, task, office, department, user) or stacked flow (ticket, UAM, audit). User detail is on `ow-page` / `ow-card` with a KPI strip. Branch, department, and vendor create/edit, sign-out, vendor detail stub, dialogs, and the asset assign sheet use the same chrome.

Verified 2026-12-19 as Admin: Overview mixed KPIs, `GET` drill-down `/asset?allocationStatus=ASSIGNED` still shows 602 and Status=Assigned, ticket assign dialog, asset assign sheet, asset/ticket/task/office/department/user/audit detail, audit dashboard, branch create, asset/user create. Dark mode keeps the same structure with `--shadow-card` on navy. At 390px, hero tiles stack, lists keep URL filters, detail layout is one column, and there is no page-level horizontal overflow. Theme restored to Light after the pass.

Counting rules:
- Status and money totals include child assets so they match the existing fleet tiles (641 on the demo set).
- Type mix, age buckets, coverage, refresh-due, and asset data-quality use the register only (`parentAssetId` empty).
- Book value is the same straight-line formula as `GET /dashboard`. Scrap contributes 0. Missing purchase date keeps the full purchase cost.
- Coverage buckets are exclusive: expired, then 30 / 60 / 90 days, split by `WARRANTY` vs `AMC`. Coverage at risk is expired + 30-day for both types.
- Ticket aging is the SLA substitute: open tickets bucketed by `createdAt` (under 1 day, 1–3, 3–7, 7–14, 14+). Close time is mean days from `createdAt` to `ticketClosedAt`.
- Open UAM is every status except Closed and Rejected. Overdue deactivations: temporary access date, AD deactivation date, or AD deletion date in the past on a non-terminal request.
- Missing assets count `AuditAsset.isMissing`. Missing value sums book value of those assets that have a purchase cost.
- Overdue tasks: `OPEN` or `IN_PROGRESS` with `deadline` before now.
- Office health score: 40% working %, 20% coverage health, 20% backlog health, 20% audit recency (100 if last completed audit ≤ 180 days, 50 if ≤ 365, 20 if older, 0 if never). Rank 1 is the highest score.

Overview cards (`insights-charts`) were slimmed on 2026-12-19 because the full insight wall duplicated fleet tiles and filled the page with empty money charts. Visible now: attention tiles for coverage at risk, critical open, overdue tasks, and joiners without kit; charts for fleet status, asset types, coverage horizon, and open-ticket age. Hidden from Overview (API and chart builders remain): working %, open access, missing assets, refresh due, money tiles, book value by office/type, fleet age, ticket backlog, category mix, office backlog, UAM funnel, days since last audit, data confidence, and the fleet-mix lifecycle bar (status tiles + fleet-status donut already cover that mix). Chart click-through uses existing list query params. Ticket list now reads `category` and shows a clearable caption. Offices table adds Tickets / 100 and Health (`score · #rank`).

Verified on `/dashboard` (2026-12-19, Admin): 641 assets, 407 people, 200 open tickets, working 100%, coverage at risk 16, overdue tasks 1, 0% costed register, 207 assets without warranty or serial, UAM empty, missing assets 0. Coverage tile opens `/asset?expiring=true&expired=true&expiringIn=30`. Type donut opens `/asset?type=laptop`. Category bar opens `/ticket?category=O365&callStatus=...`. Overdue tasks opens `/task?status=OPEN,IN_PROGRESS&scope=all`. Dark mode and a 390px viewport keep the tiles and charts readable. Apex `chart.events` must always be set; leaving it undefined threw `beforeMount` and left Fleet age blank.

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
- Visual redesign (2026-12-19) was browser-checked on Overview, asset/ticket lists, asset/ticket/task/office/department/user/audit details, ticket assign dialog, asset assign sheet, create forms, dark mode, and a 390px viewport. Level 1 cannot open `/home`.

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
- Overview insights depend on `GET /dashboard/insights`. Changing book-value, coverage, or office snapshot math in one place without the other will make tiles and charts disagree.
- Money tiles show `—` when no asset has `purchaseCost > 0`. The current demo register is fully uncosted, so book-value charts are empty until costs are entered.
- Ticket aging uses `createdAt` only. There is still no SLA due date.
- ApexCharts cards must keep `chart.events` defined or the chart mount throws and the card stays empty.
- Nested KPI tiles inside `.ow-card` must keep `box-shadow: none`. Restoring the card shadow on those tiles double-lifts the strip.
- `.mat-bottom-sheet-container` radius needs `!important`; Material’s 4px default otherwise overrides the 24px Ownure recipe even when padding applies.
- Level 1 cannot open `/home`. Employee Home verification needs a Level 2/3 session; Admin is redirected to `/dashboard`.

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

## Visual system (2026-12-07, Ownure; layout refresh 2026-12-19)

Replaces the 2026-09-23 "studio" shell. Sidebar 232 px (72 px collapsed, `localStorage['ah-nav-expanded']`), white with a right border, `ow-logo` (22) or `ow-mark` (24) at the top; items 40 px, radius 8, active = ink fill + white 600. Two groups: Overview, Assets (submenu for Level 1: All assets / Scanned), Tickets, Tasks (badge), Access (submenu: All requests / New request), Audits — divider — People, Offices, Departments, Vendors, Reports. Below 1024 px the drawer switches to `over` mode behind a menu button. Top bar 64 px: page title (Space Grotesk 22/600), asset search (→ `/asset?q=`, shown with asset access), notification bell, avatar menu (theme light/dark/system, mute sound, full screen, sign out). Content on `--background`. From 2026-12-19, cards use a 20px radius, a softer 1px border, and `--shadow-card`; primary buttons stay ink, indigo for links/data. Color tokens are unchanged. Toasts are navy (`ow-toast-host`, top right). Field labels and table headers are uppercase with no extra letter-spacing. The `.overline` class is gone; those labels use `uppercase caption font-semibold`. Avatar initials stay uppercase. See "Visual redesign (2026-12-19)".

## Deploy-readiness audit (2026-09-23)

Not production-ready. Parallel work is split so agents do not edit the same files. See the chat prompts; do not start a second agent on a file another agent owns.

- **Auth (rechecked 2026-10-06):** JWT secret is `requireJwtSecret()` from `process.env.JWT_SECRET` (`src/common/utils/jwt-secret.util.ts`). Boot throws if it is missing, blank, or the literal `JWT_SECRET`. Login has no rate limit. CORS allows `http://localhost:4200` and `http://127.0.0.1:4200` unless `CORS_ORIGIN` is set. Helmet is enabled. `RolesGuard` and `PermissionGuard` deny the request when the decorator is missing (`guards.spec.ts`).
- **Open routes:** `POST /allocation-form` now requires JWT and Level 1 or 2. Exe-agent routes require JWT and Level 1 or 2. AD is commented out of `app.module.ts` but `TicketingModule` still imports `ActiveDirectoryModule`, so AD routes stay mounted. AD login endpoints are public; AD user listing is Level 1/2.
- **Privilege:** `PUT /users/:id` accepts `role`. `PUT /auth/reset-password` lets Level 1/2 set any user’s password. Ticket chat requires ticket view or update; Level 3 is limited to their own ticket in `chat.service.ts`. Web audit routes use JWT and audit permissions. UAM number/approve/close/reject are called from the access request detail page since 2026-12-07.
- **Dashboard (Ownure 2026-12-07, insights 2026-12-19, mixed KPI layout 2026-12-19, slimmed 2026-12-19):** `/dashboard` uses mixed `ow-stat-tile` KPIs (hero Assigned / Open tickets / Fleet book value, compact remaining status and people tiles), a short attention strip, four ApexCharts from `GET /dashboard/insights`, assets-by-office table (now with Tickets / 100 and Health), open-ticket breakdown, new joiners, My to-dos. Removed from layout (widgets still in repo): recent-assets list, user-distribution chart, warranty coverage table, fleet-mix lifecycle bar, and the extra insight tiles/charts listed under Executive Overview insights. `itUserSpecificDetails` stays unused on Overview. Clicking Overview (2026-12-09) swaps in `ow-overview-skeleton` immediately (`variant` `dashboard` for Level 1, `home` for everyone else) and fills it when `GET /dashboard` or the home module calls return. Refresh on a loaded dashboard still dims the tiles instead of replacing them with the skeleton.
- **Reports:** Level 1 `/report` downloads the three CSVs (5,000-row cap) and shows warranty and AMC figures. List export buttons call the same endpoints for Level 1 and Level 2 with view permission.
- **Dead UI:** Settings guard always returns false. Forgot-password links to a route and `api/auth/forgot-password` that do not exist. Vendor export stays commented out. Asset edit `routerLink` is a single path segment. UAM delete calls `/uam/:id`; user delete calls `/user/:id`. UAM get-by-id searches the in-memory list. UAM status chips reuse asset statuses. List paginators bind `[length]` to `totalPage`.

## Coverage tracking

| Module | Brochure status | Notes |
| --- | --- | --- |
| Auth / roles | In the brochure | Three roles, module table |
| Dashboard / home | In the brochure | Admin dashboard (executive insights + charts, mixed KPI layout 2026-12-19) and employee home, Satyamev data |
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
| Visual redesign (2026-12-19) | Shipped | Layout only; colors unchanged. See "Visual redesign (2026-12-19)". |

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
- **Offices (`branch`):** Card grid (`app-branch-card`). Card click opens `/branch/:id`. Edit goes to `/branch/edit/:id`. Detail uses `GET /branch/:id/overview`.
- **Departments:** Two-column card grid (`app-department-card`). Card click opens `/department/:id`. Edit goes to `/department/edit/:id`. Detail uses `GET /department/:id/overview`.
- **Vendors:** `ow-page` + table pattern like People; `app-vendor-filter` placeholder (token-styled).
- **Reports:** Download panels + `title-card` → `ow-stat` KPI tiles for warranty/AMC counts.
- **Errors:** Centered shell with `ow-mark`, headline, CTA, `© Ownure` footer (`not-found`, `server-unavailable`; `unauthorized` still redirects in constructor).
- **Shared touched:** `user-filter` (chip filter UI), `title-card`, `theme-toggler` (`ThemeService` segmented), `access-pill`.
- **Left undone (same ownership, restyled 2026-12-19):** `user-full-detail`, branch/department/vendor create forms, and the vendor `detail` stub now use Ownure chrome. `user-filter` chips still not wired to API. Unused asset `details` dialog (`asset/details`, routing commented out) still uses legacy gray utilities.

## Final Ownure sweep (2026-12-07)

- Frontend `ngc --noEmit` and backend `tsc --noEmit` both clean.
- Spec-card-list, asset-timeline, vendor list import `OwnureUiModule`; `TicketFilterComponent` exported from `SharedModule`.
- Removed legacy `ops-*` / `metric*` / `spec-*` alias block from `styles.scss`. Remaining create dialogs that still use Tailwind gray utilities are covered by the neutral bridge (`.bg-white` → card, `.text-gray-*` → tokens, shadows stripped).
- Known follow-ups (non-blocking): deeper Ownure pass on create-asset stepper steps beyond step 1 (shell and cards already Ownure), unused `asset-filter` API wiring, Level-2 `canActivate` on scan routes (component guard only today), persistent disk for task attachments on Render. Branch/department/vendor create and `user-full-detail` were brought onto Ownure chrome on 2026-12-19.

## Backend list / filter / pagination (dashboard drill-down, 2026-12-09)

Shared shape: list APIs return `IPaginatedResponse` (`limit`, `page`, `totalPage`, `totaldata`, `data`) from `assets-management-backend/src/common/interfaces/paginate.interface.ts`. Shared query helper: `src/common/utils/list-query.util.ts` (spec alongside it).

- `listPageLimit` coerces `page` ≥ 1 and `limit` (default 10, max 100). Empty `$and` / `$or` are still deleted (`dropEmptyClauses`); Mongo rejects an empty `$and`.
- `listSort(query, allowlist, fallback)` reads `sort` + `order` (`asc`|`desc`). Unknown fields fall back. Default fallback is `{ createdAt: -1 }`. Tasks fall back to `{ updatedAt: -1 }` when `sort` is absent.
- Enum fields (`allocationStatus`, `callStatus`, `status`, `priority`, `role`) match exactly. A comma list becomes `$in`. Split on comma so `In Progress` and `Vendor Dependency` stay one value each.
- ObjectId fields match as ObjectIds. An invalid id on an ObjectId field becomes `{ $in: [] }` (match nothing).
- Free-text fields stay case-insensitive escaped regex. `searchTextOf` reads `searchText`, then `q`, then `search`.

### Asset — `GET /asset/paginate`
- `assetFilters` uses the helper. Enums: `allocationStatus` (`IN_POOL`, `ASSIGNED`, `SCRAP`, `DOWN`; there is no `AVAILABLE`), `type`, `category`. ObjectIds: `branch`, `venderId`, `vendorId`, `allocationToUserId`, `location`, `client`, `parentAssetId`.
- Always excludes children: `parentAssetId: { $eq: null }`. LEVEL3 forced to own `allocationToUserId`.
- Sort allowlist: `createdAt`, `name`, `assetCode`, `allocationStatus`, `type`, `category`, `sr_no`. The aggregate `$group` copies those with `$first`, and `.sort()` runs before `.skip()` / `.limit()`.
- Warranty mode (`expiring`/`expired` truthy) **replaces** the whole filter with `_id: { $in: coverageIds }` (optional `warrantyType=WARRANTY|AMC`, `expiringIn` days default 30). A status param sent together with coverage is dropped. When `branch` or `departmentId` is also present, those office/department constraints stay on the coverage query so branch and department coverage drill-down stays scoped.

### Tickets — `GET /ticketing/paginate`
- Status field is **`callStatus`** (not `status`): `Assigned`, `Closed`, `Hold`, `In Progress`, `Open`, `Vendor Dependency`. `priority` is exact/`$in`. `category` is a case-insensitive string match, used by Overview category drill-down.
- ObjectIds: `requestFromUserId`, `assignedToUserId`, `assetId`. Other non-enum fields stay regex. LEVEL3 still forces `requestFromUserId` after the filters.
- Sort allowlist: `createdAt`, `callStatus`, `priority`, `subject`. There is no `ticketNumber` field.

### Users — `GET /users/paginate`
- Controller forwards the full `@Query()`. Service applies `role` (enum), ObjectIds `branch` / `departmentId` / `manager`, and `joinedWithin` (days → `createdAt: { $gte }` for the new-joiner link).
- Sort allowlist: `createdAt`, `firstName`, `lastName`, `email`, `role`, `mobileNumber`. Sort runs before skip on the aggregate.

### UAM — `GET /user-access-management/paginate`
- Level 2 / Level 3 role `$or` stays top-level. `status`, `searchText`, and `branch` go in `$and` so they AND with that scope.
- `status` is exact/`$in` on `UAMAction`: `Created`, `UAMNumberCreated`, `AssignedToLineManager`, `ApprovedByLineManager`, `AssignedToITAfterApprovalOfLineManager`, `Closed`, `Rejected`.
- UAM has no branch field. `branch` looks up users in that branch via `userAccessManagementModel.db.model('User')` and filters `createdBy: { $in }`.
- Search fields: `uamNumber`, `requestTypeAction`, `status`, `priority`, `uamType`, nested windows user name/email.
- Sort allowlist: `createdAt`, `uamNumber`, `status`, `priority`. The response `page` is **1-based** (it used to be 0-based, and the frontend subtracted 1).

### Audits — `GET /audit/paginate`
- Full query. `status` exact/`$in` (`OPEN`, `IN_PROGRESS`, `COMPLETED`, `CLOSED`). `branchId` and `departmentId` (stored as `departmentIds`) are ObjectIds. Sort: `createdAt`, `name`, `status`. Stats: `GET /audit/statistics/overview`.

### Tasks — `GET /tasks/paginate`
- `page`/`limit` coerced (max 100). Sort allowlist: `updatedAt`, `createdAt`, `title`, `code`, `status`, `priority`, `deadline`. Search accepts `search`, `searchText`, or `q`. Existing comma `status` logic and `scope` (`mine`|`created`|`all`) stay.

### Visitors — `GET /visitor-management-system/visit/paginate`
- Honors `searchText` on firstName, lastName, email, company, contactNo, purposeOfVisit, `vehileNo` (schema typo kept). Sort: `createdAt`, `firstName`, `lastName`, `company`, `fromDateTime`. No visit status field; check-in/out is still inferred from actual from/to datetimes. No Angular screen yet.

### Other paginate
- Vendor sort: `createdAt`, `name`, `city`, `email`. Branch sort: `createdAt`, `name`, `branchCode`, `city` (before skip). Client: `createdAt`, `name`, `email`. Product presets: `createdAt`, `name`, `make`, `productCode`, `type`. Scanned assets (`exe-agent`): helper filters, ObjectId `user`, sort `createdAt`/`type`; non-level1 still forces `filter.user`.
- Department: no paginate (list all). No complaints module. "Requests" ≈ UAM or tickets with `natureOfCall=Request`.

### Dashboard `GET /dashboard`
- Asset cards: `assetStatusCount.{IN_POOL,ASSIGNED,SCRAP,DOWN}`. `branches[]` is the shared office snapshot from `BranchAnalyticsService`: people, asset status, open tickets, coverage, book value, working %. Office name opens `/branch/:id`. Count cells still drill into filtered lists.
- Open tickets sum the five non-closed statuses. Each cell links its own `callStatus`. People is `totalUsers` with no filter. `thisWeekNewJoinees` matches `/user?joinedWithin=7`.
- Warranty cards still use `expiring=true` / `expired=true`. VMS dashboard stays `GET /visitor-management-system/visit/dashboard`.
- `GET /dashboard/insights` is the executive aggregate. It does not replace `GET /dashboard`. A 404 means the API process is still an older build.

### Dashboard `GET /dashboard/insights`
- Roles: Level 1 and Level 2. Unauthenticated calls return 401.
- Loads assets, tickets, users, UAM, missing audit rows, overdue task count, branch snapshots, and this week’s joiners in parallel.
- Response shape is documented in “Executive Overview insights (2026-12-19)”.

### Branch and department overview (2026-12-19)
- `GET /branch/:id/overview` (BranchView) returns `{ branch, snapshot }`. `GET /department/:id/overview` (DepartmentView, Level 1/2) returns `{ department, snapshot }`.
- Ticket belongs to a branch when the requester’s branch matches **or** the linked asset’s branch matches. Counted once per branch. Ticket belongs to a department when the requester’s department matches **or** the linked asset is assigned to someone in that department.
- Department assets are assets assigned to people in that department. Unassigned pool stock stays on the office, not the department.
- UAM still attributes through `createdBy.branch` / `createdBy.departmentId`. Audits use `branchId` / `departmentIds`.
- Asset counts on a branch exclude child assets (`parentAssetId` set), matching `GET /asset/paginate`.
- `GET /ticketing/paginate` accepts `branch` and `departmentId`. `GET /asset/paginate` accepts `departmentId` (assignee’s department). `GET /users/paginate` already accepted `departmentId`. `GET /user-access-management/paginate` accepts `departmentId`.
- Frontend `getBranchById` now calls `GET /branch/:id` instead of searching the in-memory paginate list.
- Layout host classes `nav-open` / `nav-collapsed` depend on drawer mode and `navExpanded` only. Reading `drawer.opened` during the first check threw NG0100 when the rail opened.
- A 404 on `GET /branch/:id/overview` means the API process is still an older build. The route is registered in `branch.controller.ts` before `GET /branch/:id`.

