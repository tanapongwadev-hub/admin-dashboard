# Responsive browser review — 2026-11-27

Reviewed the current working tree through authenticated Chrome at
`http://127.0.0.1:3000`. The Workers address uses a separate `next start` build
on port 3010; it does not yet include these source changes.

## Coverage

All 49 destinations exposed by the signed-in account's menu hub were opened at
320 × 740, 390 × 844, 768 × 1024 and 1440 × 900 CSS pixels. At each width,
checked the main content's scroll width against its client width. Wide tables
may scroll inside their own containers; they must not widen the main surface.
No main-surface horizontal overflow remained in this route set at these widths.
This is viewport emulation in desktop Chrome, not a physical-device test.

The route set includes dashboard, QR scan, material registry/receiving/issues,
both job-order lists, material processing, both production-plan lists, both
production-order lists, product overview/registry, engineering setup, sales
process/orders/job orders, six reports, master-data hub and all 16 master-data
resources, seven system pages, and both manual indexes.

Additionally opened representative create forms at 320px: material wizard
(PCS steps 1 and 2), receiving, disbursement, product wizard step 1, production
plan, sales order, units (shared generic master-data form), and user creation.
Checked dialog and input/button horizontal bounds. Opened the material filter
drawer and searchable selector; opened mobile command search and navigation;
verified selecting Receiving closes the navigation drawer. Opened real Product
production order PO-20261127-0001 at 320px without main-surface overflow.
Visual spot checks covered the dashboard/manual page and material wizard.

## Findings fixed

- Shared sales date range overflowed the 320px main surface by 11px. Date fields
  now stack with visible start/end labels below `sm`, keep paired desktop layout,
  and shrink within their container. After the change, `/sales/orders` main
  scroll/client widths matched at 320, 390, 768 and 1440px. The shared bar also
  serves the other sales/report screens.
- Material wizard footer mixed primary and secondary actions on wrapped rows.
  Mobile now uses a two-column grid: Next spans the first row at step 1;
  Back/Next or Back/Save share the first row on later steps; Cancel/Save draft
  share the second row. Buttons are at least 44px high. Verified measured
  positions at step 2 on 320px and dialog bounds at 768 and 1440px.

## Limits

No business documents, stock movements, drafts or users were saved. No permission
changes, destructive operations, camera access, printing or exports were performed.
Login creates an ordinary session. Later wizard steps requiring completed data,
every record-specific modal and every deep-linked detail were not exhaustively
exercised. Native mobile keyboards, touch input, iOS Safari and Android hardware
remain untested. No lint, unit tests, build or typecheck was run, per AGENTS R0.
The current-code dev preview remains available on port 3000; the running Workers
production build was not rebuilt, restarted or deployed.
