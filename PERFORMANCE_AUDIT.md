# Dashboard performance audit

## Executive summary

The dashboard's biggest measured costs are the unpaid Invoice lookup and the two daily patient counts. With 2,000 synthetic patients and 10,000 closed Visits, adding a Visit timestamp index to the existing dashboard query path reduced the median full response from **1,746.6 ms to 22.6 ms**. A Visit-first query reduced the isolated daily count from **5.7 ms to 0.30 ms** with that index already in place. In the separate 5,000-Invoice workload, a payment index reduced the median full response from **2,750.9 ms to 1,006.3 ms** in the follow-up run. Both workloads ran locally on isolated SQLite databases.

The dashboard also repeats unrelated work when staff page a panel or change the chart period. Its one-minute polling repeats the full request for the user's role. Fix the two database paths first, then isolate refreshes and bound the number of rows hydrated for list previews. For first-load performance, the production build identifies about **75 kB of gzipped JavaScript** reachable exclusively through two quick-action form imports on the dashboard's initial module graph.

## Architecture overview

The audit covers the authenticated Dashboard route, its controller and shared Inertia props, the queries behind its six worklists and analytics, and the initial JavaScript dependency graph. Laravel checks `view_dashboard` on the route and gates each group of props in the controller. The controller builds the permitted worklists, calculates their totals, and then slices each list to five preview rows or fifteen expanded rows. The React page renders MUI lists and charts and uses Inertia for navigation, manual refresh, and polling.

- Entry and permissions. [Route](routes/web.php#L47), [controller](app/Http/Controllers/DashboardController.php#L31), [shared props](app/Http/Middleware/HandleInertiaRequests.php#L23)
- Data paths. [Worklists and chart orchestration](app/Http/Controllers/DashboardController.php#L54), [billing service](app/Services/BillingService.php#L333), [patient alert logic](app/Models/Patient.php#L152), [stock scopes](app/Models/Medicine.php#L85)
- Browser and assets. [Dashboard](resources/js/pages/dashboard/index.tsx#L38), [list rendering](resources/js/pages/dashboard/partials/dashboard-section.tsx#L37), [lazy page resolver](resources/js/app.tsx#L46), [production prefetch](app/Providers/AppServiceProvider.php#L23)

The existing pagination bounds the worklist DOM and JSON payload. Eager loading and the existing dashboard query-count tests cover common N+1 regressions. A constant query count can still hide growing scans and object allocation, as the invoice benchmark demonstrates.

## Performance findings

### D1. The unpaid invoice query repeatedly scans payments

**Severity** High · **Evidence** Measured · **Effort** Low · **Confidence** High

**Current implementation and impact.** The unpaid query filters non-void invoices using a correlated sum over non-void payments. The SQLite schema has no payments index starting with `invoice_id`. SQLite scans payments inside the correlated subquery for each candidate invoice, including invoices later excluded as fully paid. Admins and staff with billing access pay this cost on each full refresh. [Invoice query](app/Services/BillingService.php#L333), [payments migration](database/migrations/2026_12_24_000007_create_payments_table.php#L11)

**Supporting evidence.** SQLite reports `SCAN payments` under the correlated subquery. With the candidate index it reports a search using the Invoice ID and void status. At 5,000 Invoices and 5,000 Payments, the median full request dropped from 2,750.9 ms to 1,006.3 ms in the follow-up run. Query count and response size stayed the same. The original probe also found no change in peak PHP memory, consistent with the code still hydrating all unpaid Invoices.

**Recommendation and expected improvement.** Add a composite index in a new migration. Both the sum and the eager-load lookup can use the leading invoice ID. Expect fewer payment rows examined per invoice, with modest index storage and payment-write overhead. Evaluate a separate `(voided_at, date)` index only if short-range payment analytics is independently costly. The daily analytics query performs a payment scan in the audited plan. [Payment analytics query](app/Services/BillingService.php#L358)

```php
Schema::table('payments', function (Blueprint $table) {
    $table->index(['invoice_id', 'voided_at']);
});
```

### D2. Daily patient counts scan Visit history twice

**Severity** High · **Evidence** Measured · **Effort** Low to medium · **Confidence** High

**Current implementation and impact.** Today and yesterday each count patients through a correlated `EXISTS` against Visits, with a clinic-local time window converted to application time. The partial active-Visit index cannot serve these queries because both active and closed Visits count. This runs for roles that see the Visit summary, including on dashboard refreshes. The separate Visit trend also scans Visits by date and hydrates a model for every match. [Dashboard counts](app/Http/Controllers/DashboardController.php#L145), [patient scope](app/Models/Patient.php#L100), [existing index](database/migrations/2026_07_03_000010_create_visits_table.php#L25), [Visit trend](app/Http/Controllers/DashboardController.php#L291)

**Supporting evidence.** The current daily query plan scans patients and then scans Visits in the correlated lookup. The follow-up probe measured a median 853.16 ms for one daily count and 1,746.6 ms for the full dashboard. The `(created_at, patient_id)` index alone reduced those medians to 5.70 ms and 22.6 ms. The Visit-first distinct count took 0.30 ms with the same index, searched the timestamp range with a covering lookup, and used the patient primary key to apply the patient scope. All count variants returned 20. The full response held at 12 queries and 4,771 raw JSON bytes.

**Recommendation and expected improvement.** Add a `visits(created_at, patient_id)` index and count distinct patient IDs from Visits. The timestamp-first index also serves the date-range Visit trend. A `(patient_id, created_at)` index performed well with the current daily count and is an alternative if keeping that query shape is a priority. Keep the patient scope, clinic-time bounds, and yesterday's same-time cutoff. If long chart periods still hydrate enough Visits to be costly, group by clinic-local day and Visit type in the database after verifying the timezone conversion.

```php
$count = fn (Carbon $until) => Visit::query()
    ->whereHas('patient')
    ->whereBetween('created_at', [
        $until->copy()->startOfDay()->setTimezone(config('app.timezone')),
        $until->copy()->setTimezone(config('app.timezone')),
    ])
    ->distinct()
    ->count('patient_id');
```

### D3. Polling and filter changes recompute unrelated dashboard data

**Severity** Medium · **Evidence** Measured · **Effort** Medium · **Confidence** High

**Current implementation and impact.** The dashboard polls the full page every 60 seconds in the foreground. Manual refresh also reloads all props. Paging a panel and changing the chart period use the same unrestricted GET. The controller eagerly builds worklists, summaries, and analytics before Inertia filters the response. Adding a frontend `only` option alone therefore leaves the server cost in place. The installed Inertia hook already throttles background activity and cleans up on unmount. [Polling and filters](resources/js/pages/dashboard/index.tsx#L30), [manual refresh](resources/js/pages/dashboard/index.tsx#L114), [controller work](app/Http/Controllers/DashboardController.php#L54)

**Supporting evidence.** A partial request for `visitTrend,period` reduced the raw JSON from 28,850 to 13,806 bytes on the follow-up 500-Invoice fixture. Both requests executed 14 queries, including the unrelated Invoice query. Their median response times were 131.1 ms and 131.8 ms, respectively.

**Recommendation and expected improvement.** Wrap expensive groups in lazy props, with request-local memoization for rows and totals that share input. Request chart props on period changes. A panel switch should request both the previously expanded and newly expanded row sets, so the previous panel returns to its five-row preview. Keep live worklists on their operational cadence and decide separately how often to refresh analytics and doctor options. Preserve the manual full refresh and define how midnight refreshes update chart and list data together. Properly scoped requests skip unrelated queries as well as their response bytes. Policy and freshness checks should remain server-side. [Permission gates and props](app/Http/Controllers/DashboardController.php#L43)

```php
'visitTrend' => fn () => $showVisits ? $this->visitTrend($firstDay, $now) : null,
```

```tsx
filter(
  { period: event.target.value },
  { only: ['period', 'visitTrend', 'dailyPayments'] },
);
```

The UI example assumes `filter` accepts Inertia visit options and that `dailyPayments` also resolves lazily.

### D4. Worklist previews hydrate every matching row before slicing

**Severity** Medium · **Evidence** Measured for invoices and SQLite access paths · **Effort** Medium · **Confidence** High

**Current implementation and impact.** Appointments, open Visits, medicine doses due, unpaid invoices, and Stock Warnings are fetched and mapped in full to build totals and then sliced in PHP. Invoice rows also eager load payments and sum them again in PHP. Today's Appointments use `whereDate` so SQLite applies `strftime` to the column, and the migration provides no date index. These paths make PHP object allocation grow with the match set even when the browser receives five rows. [Slicing and summaries](app/Http/Controllers/DashboardController.php#L63), [Appointments, Visits, and doses](app/Http/Controllers/DashboardController.php#L153), [invoice hydration](app/Services/BillingService.php#L335), [Appointments migration](database/migrations/2026_07_03_000024_create_appointments_table.php#L11)

**Supporting evidence.** The recorded peak PHP memory delta grew from 2.98 MiB at 500 invoices to 28.06 MiB at 5,000 while the preview stayed at five. SQLite scans and sorts Appointments. It uses the existing status and schedule index for medicine doses, which still hydrates all matching rows in PHP.

**Recommendation and expected improvement.** Start with invoices. Derive each balance and status from active payment totals, aggregate the resulting unpaid count and balance from the same query definition, and apply the existing order and SQL limit before loading patient names. For Appointments, add a date index and use a direct date comparison for canonical date-only values, or a half-open range if historical values include times. Use SQL aggregates and limited row data for open Visits and doses next. Preserve eligibility, summaries, ordering, and page clamping. These changes cap model and relation allocation to the requested page while SQL still counts the full match set.

```php
$rows = (clone $eligibleAppointments)
    ->with(['patient' => fn ($query) => $query->select(Patient::NAME_FIELDS)])
    ->orderByRaw('appointment_time is null')
    ->orderBy('appointment_time')
    ->orderBy('id')
    ->offset($offset)
    ->limit($limit)
    ->get(['id', 'patient_id', 'appointment_time', 'type', 'status']);
```

### D5. Vaccination Due Alerts load all candidate history together

**Severity** Medium · **Evidence** Static analysis with verified query plan · **Effort** Medium · **Confidence** High for growth, medium for runtime impact

**Current implementation and impact.** The dashboard finds patients through three relationship predicates, eagerly loads their complete related vaccination and Vaccine Course history, then evaluates age rules per patient and vaccine. It sorts all alerts before rendering the preview. The candidate predicate starts from patients. Even with a stable query count, the retained object graph and rule calculations grow with the candidate population, histories, and vaccine catalog. [Dashboard Vaccination Due Alerts](app/Http/Controllers/DashboardController.php#L225), [patient alert and dose rules](app/Models/Patient.php#L152)

**Supporting evidence.** SQLite reports `SCAN patients` with indexed relationship probes. The eager-load call has no row bound. The code sorts age rules inside `nextDoseForVaccine` for each patient and vaccine evaluated. The feature test checks query-count stability as patients are added. [Vaccine Alert test](tests/Feature/VaccineAlertTest.php#L127)

**Recommendation and expected improvement.** Profile a synthetic mixture of legacy vaccinations and Vaccine Courses. If the object graph dominates memory, process candidate patients in ID batches with the same eager loads and preserve the existing alert ordering and totals. Benchmark larger batches to balance memory against additional SQL round trips. If rule evaluation dominates, prepare reusable, ordered age-rule lists once per request. Patient batching bounds hydrated histories in memory while the collected alerts still scale with the result count.

```php
$candidates
    ->with(['vaccinations', 'vaccineCourses.doses'])
    ->chunkById(250, function ($patients) use ($vaccines, $until, $consumeAlert) {
        foreach ($patients as $patient) {
            foreach ($patient->vaccineAlerts($vaccines, $until) as $alert) {
                $consumeAlert($patient, $alert);
            }
        }
    });
```

### D6. Stock Warnings repeat work over the same batches

**Severity** Medium · **Evidence** Measured query plan · **Effort** Medium · **Confidence** High for the access pattern, medium for impact

**Current implementation and impact.** The dashboard calculates the same types of stock totals and flags for projection and filtering through separate correlated subqueries. The batch date scopes use `whereDate`, which wraps `expiry_date` in SQLite. Each probe can use the medicine ID portion of the existing composite index. Its expiry date portion is absent from the search plan. This matters when medicines have many historical batches. [Dashboard Stock Warnings](app/Http/Controllers/DashboardController.php#L264), [stock warning scopes](app/Models/Medicine.php#L85), [batch date scopes](app/Models/MedicineBatch.php#L39), [batch index](database/migrations/2026_12_24_000017_create_medicine_batches_and_stock_movements.php#L20)

**Supporting evidence.** SQLite reports six correlated subqueries and searches the batch index by `medicine_id` alone. Runtime impact with realistic stock history remains unmeasured.

**Recommendation and expected improvement.** Compare direct comparisons on normalized dates and a grouped batch query that evaluates each warning once per medicine. Left join so medicines without batches can still qualify as low stock. Preserve null expiry handling, decimal rounding, active quantities, urgency order, and permission gating. Expect simpler indexable predicates or fewer repeated batch probes, depending on the chosen query and data distribution. The following projection illustrates the three values for a grouped query with a dashboard date and a 90-day cutoff.

```sql
SELECT medicine_id,
       SUM(CASE WHEN expiry_date IS NULL OR expiry_date >= :today
                THEN remaining_quantity ELSE 0 END) AS stock_quantity,
       SUM(CASE WHEN expiry_date < :today
                THEN remaining_quantity ELSE 0 END) AS expired_quantity,
       MAX(CASE WHEN expiry_date BETWEEN :today AND :expiry_cutoff
                    AND remaining_quantity > 0
                THEN 1 ELSE 0 END) AS has_expiring_stock
FROM medicine_batches
GROUP BY medicine_id
```

### D7. Quick-action forms add to the initial dashboard module graph

**Severity** Medium · **Evidence** Measured build artifacts · **Effort** Low to medium · **Confidence** High for bundle composition

**Current implementation and impact.** Quick Actions statically imports the Patient and Appointment forms, though they render only after a permitted user opens a modal. Their dependencies enter the dashboard's initial module graph even for users who cannot open those forms. [Quick Actions imports](resources/js/pages/dashboard/partials/quick-actions.tsx#L16), [modal click handlers](resources/js/pages/dashboard/partials/quick-actions.tsx#L107)

**Supporting evidence.** In the isolated production build, the dashboard adds 42 static JavaScript files beyond the app entry graph. Sixteen files totaling 230,027 raw bytes and 75,418 gzipped bytes were reachable through the two forms only. This measures the existing graph. A candidate build and browser trace are needed to quantify a change in initial transfer.

**Recommendation and expected improvement.** Load the modal content when the relevant quick action opens, with a visible loading state. An intent-based preload can limit the first-open delay if needed. Verify permission-specific cold loads and first modal open after addressing global prefetch in D8. Expect fewer JavaScript bytes on the dashboard's initial module graph and less parsing before a form is needed.

```tsx
const PatientForm = lazy(() => import('@/components/patients/patient-form'));

openModal({
  title: 'New Patient',
  content: (
    <Suspense fallback={<LinearProgress aria-label="Loading patient form" />}>
      <PatientForm />
    </Suspense>
  ),
  config: { preventClickAway: true, maxWidth: '4xl' },
});
```

### D8. Global Vite prefetch queues unrelated page assets at load

**Severity** Medium · **Evidence** Measured build inventory · **Effort** Low · **Confidence** High for configured scope, medium for network impact

**Current implementation and impact.** The base Blade view uses the app entry, and global Vite prefetch queues dynamic imports and their dependencies after the window load event with concurrency three. The app's page glob covers partials across modules. On cold visits, the browser can fetch assets for unrelated pages. How much work overlaps with dashboard interaction depends on browser scheduling and cache state. [Prefetch setting](app/Providers/AppServiceProvider.php#L23), [base template](resources/views/app.blade.php#L14), [page resolver](resources/js/app.tsx#L46)

**Supporting evidence.** The isolated manifest's dynamic graph contains 186 JavaScript files outside the app and dashboard initial static graphs, totaling 849,977 raw bytes and 313,097 gzipped bytes. Laravel's production prefetch code traverses dynamic and static edges from those entries. These are eligible asset bytes. Browser transfer and cache hit rates were unmeasured.

**Recommendation and expected improvement.** Compare a build with the global prefetch call removed against the current build on a throttled cold connection. If the dashboard improves and common next-page navigation is acceptable, remove the blanket call and consider prefetching individual modules on user intent. This removes the unrelated prefetch queue while preserving normal Vite route imports.

```tsx
const preloadPatientIndex = () => import('@/pages/patients/index');

<Link
  href={route('patients.index')}
  onPointerEnter={preloadPatientIndex}
  onFocus={preloadPatientIndex}
>
  Patients
</Link>
```

### D9. Chart interaction rebuilds stable chart content

**Severity** Low · **Evidence** Static analysis · **Effort** Low to medium · **Confidence** High for recomputation, low for user-visible impact

**Current implementation and impact.** When the visit chart's active day changes, it recomputes both SVG series and rebuilds the formatted rows for the visually hidden accessible table. The Payments chart also renders a MUI Tooltip and bar for each day, including zero-total days, when there is any activity in the period. The year view can contain up to 366 days. [Visit pointer state](resources/js/pages/dashboard/partials/visit-trend-chart.tsx#L58), [visit table and paths](resources/js/pages/dashboard/partials/visit-trend-chart.tsx#L113), [payment bars](resources/js/pages/dashboard/partials/payments-chart.tsx#L46), [accessible rows](resources/js/pages/dashboard/partials/chart-panel.tsx#L73)

**Supporting evidence.** The visit chart builds its rows and paths in the same component as pointer state. Both charts map all days the server returns. The list panels are already bounded. React commit duration and pointer frame timing remain unmeasured.

**Recommendation and expected improvement.** Profile pointer movement on the year chart before changing it. If repeated work is visible, memoize stable paths and move the accessible table to a memoized child with stable rows. If the Payments chart is costly, test a single shared hover overlay for the bars while retaining all per-day values in the accessible table. This reduces repeated formatting and subtree reconciliation on active-day changes.

```tsx
const paths = useMemo(
  () => SERIES.map(({ key }) => getStepPath(days.map((day) => day[key]), top)),
  [days, top],
);
```

## Benchmark results

### Original SQLite probes

The probes ran in-process through PHPUnit with PHP 8.5.4, Laravel 13.18.1, and SQLite 3.46.1 on a migrated `:memory:` database. Each timing cell is the median of five runs after a warm-up request or query. Indexes were created only in the isolated memory database. Query counts and plans were captured on separate iterations from response timings. Peak memory is PHP's peak allocated usage above the start of each request, with the peak reset immediately before each sample.

| Workload | Current median | Candidate median | Other observed results |
| --- | ---: | ---: | --- |
| Full Inertia Dashboard, 500 invoices and 500 payments | 95.5 ms | 76.4 ms | Both 14 queries, 2.98 MiB peak delta, 28,927 raw JSON bytes |
| Full Inertia Dashboard, 5,000 invoices and 5,000 payments | 1,430.3 ms | 533.3 ms | Both 14 queries, 28.06 MiB peak delta, 28,930 raw JSON bytes |
| One daily patient-count query, 2,000 patients and 10,000 Visits | 621.18 ms | 0.18 ms | Both counted 20 patients. Candidate included query rewrite and range index. |
| Chart-only partial request, 500 invoices and 500 payments | Timing omitted | Timing omitted | 13,806 raw JSON bytes, 14 queries, invoice lookup still executed |

### Invoice index and partial request follow-up

The follow-up used the same SQLite setup and five timed requests after a warm-up for each variant. Absolute timings varied between runs. Both 5,000-Invoice runs switched from a payment-table scan to an indexed lookup after adding the index.

| Inertia workload | Median | Queries | Raw JSON bytes |
| --- | ---: | ---: | ---: |
| 500 Invoices, full dashboard | 131.08 ms | 14 | 28,850 |
| 500 Invoices, chart-only partial | 131.82 ms | 14 | 13,806 |
| 5,000 Invoices, full dashboard | 2,750.95 ms | 14 | 28,853 |
| 5,000 Invoices, full dashboard with Payment index | 1,006.26 ms | 14 | 28,853 |

To reproduce, run a temporary PHPUnit feature test with `RefreshDatabase` via `vendor/bin/phpunit --do-not-cache-result /path/to/DashboardInvoiceProbeTest.php`. Freeze the app clock at `2026-12-24 12:00:00`, authenticate an Admin, and seed one patient, Invoice totals of 10, and one active cash Payment of 5 per Invoice, all dated `2026-12-20`. Request `/dashboard?period=year` with `X-Inertia: true` and the `X-Inertia-Version` returned by `HandleInertiaRequests::version`. Repeat after creating `payments(invoice_id, voided_at)`. For the partial comparison, send `X-Inertia-Partial-Component: dashboard/index` and `X-Inertia-Partial-Data: visitTrend,period`. Use the logged SQL and bindings with `EXPLAIN QUERY PLAN`.

### Visit index follow-up

On the same PHP and SQLite versions, the follow-up used a fresh in-memory database with 2,000 patients, 10,000 closed Visits, and no Invoices. Each cell is the median of five samples after a warm-up. The 30-day Inertia dashboard response was requested as Admin. Its query count and raw JSON size stayed at 12 and 4,771 bytes in all three full-request variants. All isolated count variants returned 20 patients.

| Schema and query | One daily count | Full dashboard |
| --- | ---: | ---: |
| Current schema and queries | 853.16 ms | 1,746.63 ms |
| `(created_at, patient_id)` with current queries | 5.70 ms | 22.57 ms |
| `(patient_id, created_at)` with current queries | 1.42 ms | 19.26 ms |
| `(created_at, patient_id)` with Visit-first distinct count | 0.30 ms | Not measured |

For reproduction, freeze application time at `2026-12-24 12:00:00` and derive `$now` in the clinic timezone. Seed five closed Visits per patient. Give one out of every hundred patients one Visit at `2026-12-24 04:00:00` application time and date all remaining Visits `2026-11-01 08:00:00`. Use the same Inertia request headers as the Invoice probe with `period=30`. Compare `Patient::query()->withVisitStartedOn($now)->count()` with the D2 query. Test each index independently and drop it before adding the next one. Time with `hrtime(true)` and collect query plans separately. The timestamp-first index constrains the inner search to the day's range. The patient-first index can constrain both the patient and the date range in the correlated lookup. The Visit-first rewrite avoids the outer patient scan entirely.

### Production build

Ran `npm run build -- --outDir /tmp/dashboard-audit.2xPx3n/vite-build` with Node 26.15.1 and Vite 8.2.0. Sizes come from recursively walking the generated manifest and summing file bytes and per-file gzip bytes using Node's `gzipSync` defaults. The prefetch inventory follows dynamic imports and their dependencies, subtracting the app and dashboard static graphs. The form inventory subtracts the static graph reached when skipping the two emitted form chunks and excludes modules already reachable from the app entry. The groups overlap where noted by their descriptions and should be read independently.

| JavaScript graph | Files | Raw bytes | Gzip bytes |
| --- | ---: | ---: | ---: |
| App entry and static dependencies | 74 | 655,897 | 222,568 |
| Additional dashboard static dependencies | 42 | 396,982 | 136,703 |
| Dashboard files reachable exclusively through the two quick-action forms | 16 | 230,027 | 75,418 |
| Prefetch-eligible assets beyond the initial app and dashboard graphs | 186 | 849,977 | 313,097 |

### Existing verification

Ran `vendor/bin/phpunit --do-not-cache-result tests/Feature/DashboardTest.php tests/Feature/VaccineAlertTest.php tests/Feature/PageDataPermissionTest.php tests/Unit/AgentDocsTest.php`. All 42 tests and 837 assertions passed. Both follow-up probes and the isolated production build also passed.

## Prioritized optimization recommendations

| Priority | Work | Impact and trade-off |
| --- | --- | --- |
| 1 | D1 payment index and D2 Visit range index and count | Largest measured gains. Verify financial parity, clinic-day boundaries, and index write costs. |
| 2 | D3 lazy props and targeted requests, then D4 billing and worklist limits | Addresses repeated query work and the remaining PHP memory growth. Preserve panel collapse, page clamping, and freshness across partial responses. |
| 3 | D7 lazy modal content and D8 scoped prefetch | Reduces eligible cold-load bytes. Measure first modal open and navigation to common modules before choosing prefetch behavior. |
| 4 | D5 Vaccination Due Alerts and D6 Stock Warnings | Benchmark realistic distributions first. Preserve clinical alert and Stock Warning rules during any rewrite. |
| 5 | D9 chart interaction | Confirm costly commits before introducing memoization or changing tooltip behavior. |

## Implementation roadmap

1. After review, add the two verified indexes in new migrations and revise the patient-count query. Re-run both profiles with current and historical data distributions. Compare returned totals for soft-deleted patients, multiple Visits per day, voided payments, and payments recorded exactly at the reporting boundary.
2. Make dashboard prop groups lazy, scope period and pagination requests, and move invoice and other worklist pagination to SQL. Assert that a chart-only request skips worklist SQL and that a panel transition returns correct previews. Measure query time and peak memory across several roles and while staff have multiple tabs open.
3. Test lazy quick-action forms and the prefetch change with browser network and React performance traces. Compare initial JavaScript, first modal open, common next-page navigation, and year-chart interactions on a cold throttled connection.
4. Collect synthetic high-volume baselines for vaccination and stock. Change those paths only where the profiles justify it and compare exact alerts, date boundaries, counts, and priority ordering.

## Analysis limitations and unverified findings

- Timings used an in-memory SQLite database, an in-process request, an Admin, and synthetic fixtures. They exclude production network, PHP worker contention, storage I/O, concurrent writes, and the live mix of roles and records. The 5,000-invoice test deliberately makes every invoice partially paid and belong to one patient.
- The report includes query plans for vaccination, stock, Appointments, and medicine doses. Populated timing comparisons for those sections remain open. The dashboard was measured with the indexes alone. The Visit-first rewrite was measured as a standalone query.
- Manifest sizes represent generated files and a gzip calculation. HTTP compression, browser scheduling, caching, runtime parsing, chart responsiveness, and production connection management remain unverified. No production profiles or browser traces were collected.
- Application code, configuration, and the clinic database were left untouched. Candidate indexes were tested only in temporary in-memory databases.

# Patient list performance

The patient list now looks up the day's Visits once per SQL statement and uses an index for newest-first paging. The changes preserve substring search across Khmer and English names and phone numbers, exact totals, 20 patients per page, and the permission and clinic-time window for Today's patients.

## Query changes

- **Today's patients. High impact, measured.** The correlated Visit lookup repeated its date-range search for each candidate patient. The shared scope now selects patient IDs from the existing `visits(created_at, patient_id)` index and uses those IDs to look up patients by primary key. Multiple Visits still produce one patient row, and the outer query still excludes soft-deleted patients. The dashboard's patient counts use the same scope. [Patient scope](app/Models/Patient.php#L100), [Visit index](database/migrations/2026_12_25_154201_add_dashboard_date_index_to_visits_table.php)
- **Numbered pages. Medium impact, measured.** The page query now reads newest-first from `patients(created_at, id)` instead of sorting matching records in a temporary B-tree. Descending ID resolves ties between equal creation timestamps. Testing a candidate index led by `deleted_at` caused SQLite to scan undeleted patients for Today's patients, so the migration uses only the sort columns. [Patient list query](app/Http/Controllers/PatientController.php#L44), [Patient index](database/migrations/2026_12_25_154203_add_list_order_index_to_patients_table.php)

## SQLite benchmark

Median of seven warm samples on SQLite 3.46.1 with 50,000 synthetic patients and 250,000 closed Visits in memory. Each sample includes the exact count and the 20-row page query.

| Workload | Before | After |
| --- | ---: | ---: |
| All patients, first page | 11.14 ms | 4.25 ms |
| All patients, offset 25,000 | 85.68 ms | 11.57 ms |
| Search matching 500 patients | 31.29 ms | 16.27 ms |
| Today's patients, 200 matches | 3,787.47 ms | 0.45 ms |
| Today's patients with search, 100 matches | 69.44 ms | 0.48 ms |

To reproduce, seed five closed Visits per patient and mark every 25th patient as deleted. Use shared patient creation timestamps in 5,000-row batches. Give every patient whose ID ends in `01` the same English first name. Give every 250th patient starting with ID 1 two Visits in the clinic-day window and place all other Visits outside it. Time the count and page queries together on this fixture before and after the changes, and inspect each plan with `EXPLAIN QUERY PLAN`.

The count and result sizes agreed for all workloads. The measurements exclude PHP, network, browser, disk I/O, and concurrent activity. Leading-wildcard search still scans candidate names and numbers, and numbered paging still requires an exact count and an offset. The new index uses disk space and is maintained on patient writes. The migration was exercised on PHPUnit's in-memory database. All 519 PHPUnit tests passed.
