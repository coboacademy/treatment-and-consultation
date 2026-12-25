---
name: codebase-performance-audit
description: Audit a codebase end to end for frontend, backend, database, and infrastructure performance bottlenecks. Use for a comprehensive performance review that produces PERFORMANCE_AUDIT.md with evidence, proposed fixes, and an implementation roadmap.
---

# Codebase Performance Audit

Analyze the repository end to end and write `PERFORMANCE_AUDIT.md` at its root. Keep application source and configuration unchanged. Put proposed code in the report and wait for the user to review the audit before implementing any optimization.

## Audit workflow

1. Read `AGENTS.md` and relevant project skills first. Read the architecture and development guides, dependency manifests and lockfiles, and build and runtime configuration. Inventory application code, tests, jobs, data access, and deployment files. Record coverage and gaps so the report shows how much of the repository was examined.
2. Systematically scan the relevant source and trace representative and suspected costly flows across routes, middleware, controllers, services, models, queries, serialization, and UI rendering. Include background jobs, imports, exports, and other paths outside HTTP. Check what grows with record count, request rate, or concurrency. Confirm suspected duplicate work against callers, framework behavior, and existing caching or batching.
3. Validate findings with available profiling, benchmarking, or analysis tools when feasible. Work autonomously on routine non-destructive checks. Use synthetic data and local or isolated environments for measurements. Keep temporary scripts and generated artifacts outside the working tree or in an isolated copy. Avoid using live clinic records or including personal data or secrets in traces or the report.
4. Record measurement commands, environment, workload and dataset size, sample count, and cache state where relevant. Capture metrics that match the claim, such as query counts, elapsed time, memory, response size, render counts, or compressed asset size. Explain limits of the measurement and compare like-for-like workloads. A query plan can confirm an access pattern. A timing measurement is needed to claim a latency result.
5. In this repository, use `docs/developer-guide.md` for the architecture and `docs/dev.md` for commands. Inspect Inertia shared, partial, and deferred props for unnecessary work or extra requests. Trace MUI DataGrid pagination and rendering through the server query. Compare Eloquent filters, joins, and sort order with indexes defined by migrations, and use SQLite `EXPLAIN QUERY PLAN` against an isolated database when available. Inspect Vite chunk sizes with an isolated production build if practical. Run builds and feature tests sequentially when they share an asset manifest.

## Coverage

- **Frontend.** Check avoidable re-renders, expensive computations, state update scope, redundant requests, caching, dependency and bundle weight, lazy loading and code splitting, large-list rendering, and resource cleanup.
- **Backend.** Check algorithmic complexity, N+1 and duplicate queries, unbounded reads, expensive request processing, serialization, synchronous work suited to queues, caching opportunities, and CPU, memory, and I/O use.
- **Database.** Check index coverage and selectivity, joins, filters, sort order, projections, query plans, connection usage and lifetime, and behavior at realistic cardinalities.
- **Infrastructure.** Check build and production configuration, network requests and payload overhead, resource utilization, and runtime and build dependency overhead. Identify any deployment behavior that cannot be verified from the available environment.

## Evidence and severity

Label each finding **Measured** or **Static analysis**. Cite reproducible observations for measured claims and concrete code paths, query plans, or dependency relationships for static findings. State the conditions under which a static issue would manifest and how to verify it. Keep measured facts separate from inferred production impact. Omit guesses that lack evidence and document meaningful checks you could not complete.

Assign **Critical**, **High**, **Medium**, or **Low** based on impact and exposure. Reserve Critical for evidence of severe service degradation or resource exhaustion in a core workflow. Explain the basis for severity and confidence. Describe expected improvements in concrete terms, such as reduced query growth or fewer bytes transferred. Give percentages or numeric forecasts only when the evidence supports them.

## Report

Include these sections in `PERFORMANCE_AUDIT.md`:

1. **Executive summary** with the highest-impact findings and overall evidence quality.
2. **Architecture overview** with key layers, data flows, and audited scope.
3. **Performance findings** with one entry per issue. Include the issue title, severity, evidence label, repository-relative file paths and line numbers, current implementation, performance problem and trigger conditions, supporting evidence, recommended solution, actionable code or configuration snippet, expected improvement, implementation effort, and confidence level.
4. **Benchmark results** with available measurements and reproduction details. If none were available, state the reason.
5. **Prioritized optimization recommendations** ranked by expected impact, effort, and risk. Reference the corresponding findings.
6. **Implementation roadmap** with sequencing, dependencies, and checks for validating each proposed change after review.
7. **Analysis limitations and unverified findings** with coverage gaps, missing telemetry or representative data, and the measurements needed to resolve uncertainty.

Verify that the report contains every required section, references the inspected source accurately, and consistently labels the evidence. Check the working tree for audit-created changes and ensure the report is the only repository deliverable.
