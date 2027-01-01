# Bulk CIN & LLPIN Checker (EntityCheck)

## 1. Project Overview and Problem Statement

Chartered accountants, corporate lawyers, and compliance teams routinely handle client spreadsheets containing dozens or thousands of Indian Corporate Identification Numbers (CINs) and Limited Liability Partnership Identification Numbers (LLPINs). Before running regulatory filings, client onboarding, or downstream MCA checks, teams need a reliable way to catch malformed identifiers, spot duplicates, and decode embedded corporate metadata without sending sensitive client lists to third-party servers.

**Bulk CIN & LLPIN Checker (EntityCheck)** is a client-side, deterministic validation and decoding utility built to solve this workflow. It validates newline-separated batches of CINs and LLPINs strictly against structural rules, decodes all embedded CIN segments, flags segment-level errors with non-destructive formatting suggestions, and exports filtered results to spreadsheet-safe CSV.

---

## 2. Live Demo

- **Live URL:** `[Add deployed URL here, e.g., https://cin-llpin-checker.vercel.app]`

---

## 3. Key Features

- **Bulk Input Editor:** Monospace textarea with a synchronized line-number gutter, live identifier and line counters, blank-line skipping with original 1-based line number preservation, and `Ctrl+Enter` / `Cmd+Enter` submission.
- **Quick Actions:** `Check Identifiers`, `Try Sample` (29 representative valid, duplicate, historical, 2026 RoC, and malformed identifiers), and `Clear`.
- **Collapsible Format Guide:** In-header reference breaking down CIN (21-character) and LLPIN (8-character) segments.
- **Deterministic CIN Validation & Decoding:** Segment-by-segment validation across all 6 CIN segments, decoding listing status, 5-digit NIC code, State/RoC jurisdiction, incorporation year, company type, and 6-digit RoC registration number (preserving leading zeros).
- **Deterministic LLPIN Validation:** Enforces canonical `AAA-1234` formatting, extracts prefix and sequence number, and explicitly notes that state, year, and industry are not encoded in LLPINs.
- **Actionable Multi-Error Feedback:** Reports every failing segment on an identifier in one pass and provides correction suggestions without silently altering user input.
- **Duplicate Tracking:** Identifies duplicate normalized identifiers in a single pass using a `Map`, preserving original input order and referencing the first line number.
- **Summary & Filtering:** Live counters for Total Checked, Valid CINs, Valid LLPINs, Invalid, and Duplicates, paired with `All`, `Valid`, `Invalid`, and `Duplicates` filter views.
- **Pagination & Responsive Layout:** Paginates at 25 rows per page; renders an 8-column table on desktop and switches to stacked cards below `960px` to avoid horizontal scrolling.
- **Stale-Result Prevention:** Editing the input immediately clears prior results so outdated outputs cannot be viewed or exported.
- **Filtered CSV Export:** Exports the active filtered view with RFC 4180 escaping, UTF-8 BOM (for Excel compatibility on Windows), and formula-injection protection.
- **Accessibility & Scope Clarity:** Semantic HTML, keyboard-accessible controls, visible focus states, status badges combining icons + text + color, a prominent offline-validation disclaimer, and local-processing privacy notices.

---

## 4. Technology Stack

| Layer | Technology | Rationale |
| :--- | :--- | :--- |
| **UI Library** | React (TypeScript) | Component modularity and declarative state derivation without external state libraries. |
| **Language** | TypeScript (strict mode) | Discriminated unions model `CIN`, `LLPIN`, and `INVALID` row shapes safely at compile time. |
| **Build Tool** | Vite | Fast local dev server, minimal static bundle, native Vitest integration. |
| **Styling** | Plain CSS (`src/styles/global.css`) | Zero CSS-in-JS or UI-library overhead; predictable tokens and responsive breakpoints. |
| **Testing** | Vitest | Fast unit tests for pure TypeScript domain logic and CSV serialization. |
| **Linting** | Oxlint | Existing project linter preserved without introducing ESLint. |
| **Backend / Storage** | None (100% browser-side) | Deterministic rules require no server, database, Redis, or external APIs. |

---

## 5. System Architecture

The application enforces a strict two-layer separation:

1. **Domain Layer (`src/domain/`):** Pure, stateless TypeScript modules with zero React or DOM dependencies (except the browser download helper in `csvExporter.ts`). All validation rules, code lookup tables, duplicate tracking, and CSV formatting live here.
2. **Presentation Layer (`src/components/` + `src/App.tsx`):** Thin React components that hold minimal UI state (`rawInput`, `batchResult`, `activeFilter`, `currentPage`) and delegate all validation and formatting to the domain layer.

```mermaid
flowchart TD
    User["User Input (Newline-Separated Text)"] --> InputPanel["InputPanel.tsx<br/>Line Gutter + Live Count"]
    InputPanel --> App["App.tsx<br/>UI State: rawInput, batchResult, filter, page"]

    subgraph Domain["Domain Layer (Pure TypeScript, Framework-Agnostic)"]
        Batch["batchProcessor.ts<br/>Split Lines · ASCII Normalize · Classify · Map Dedupe"]
        Config["constants.ts<br/>STATE_ROC_CODES · COMPANY_TYPE_CODES · IST Year"]
        CinVal["cinValidator.ts<br/>6-Segment Validation & Decoding"]
        LlpinVal["llpinValidator.ts<br/>Format, Prefix & Sequence Validation"]
        CsvExp["csvExporter.ts<br/>RFC 4180 Escaping + Formula Protection"]

        Batch --> Config
        Batch --> CinVal
        Batch --> LlpinVal
        CinVal --> Config
        LlpinVal --> Config
    end

    App -->|"processBatch(rawInput)"| Batch
    Batch -->|"BatchProcessingResult"| App

    App --> SummaryBar["SummaryBar.tsx"]
    App --> ResultsToolbar["ResultsToolbar.tsx<br/>Filters + Export Trigger"]
    App --> ResultsTable["ResultsTable.tsx<br/>Desktop Table / Mobile Cards"]
    App --> Pagination["Pagination.tsx<br/>25 Rows per Page"]

    ResultsToolbar -->|"downloadCsv(filteredRows)"| CsvExp
```

---

## 6. Folder Structure

```text
cin-llpin-checker/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── README.md
├── ai-conversations/                # Exported AI development conversations
├── scripts/
│   └── benchmark.mjs                # Reproducible Node.js batch benchmark
└── src/
    ├── main.tsx                     # Application bootstrap
    ├── App.tsx                      # Top-level UI state and layout composition
    ├── styles/
    │   └── global.css               # Design tokens, table/card layouts, focus styles
    ├── domain/
    │   ├── types.ts                 # Shared domain types and discriminated unions
    │   ├── constants.ts             # Configurable lookup tables, ASCII normalizer, IST year
    │   ├── cinValidator.ts          # CIN segment validation, suggestions, and decoding
    │   ├── llpinValidator.ts        # LLPIN validation, suggestions, and decoding
    │   ├── batchProcessor.ts        # Batch orchestration, routing, duplicate Map, summary
    │   ├── csvExporter.ts           # Safe CSV builder and browser download trigger
    │   └── sampleData.ts            # Curated 29-line sample input dataset
    ├── components/
    │   ├── AppHeader.tsx            # Branding, privacy pill, collapsible Format Guide
    │   ├── DisclaimerBanner.tsx     # Structural validation vs. live MCA lookup notice
    │   ├── Icons.tsx                # Inline SVG icons for badges and UI controls
    │   ├── InputPanel.tsx           # Line-numbered textarea and primary action bar
    │   ├── SummaryBar.tsx           # Aggregate count strip
    │   ├── ResultsToolbar.tsx       # All/Valid/Invalid/Duplicates filters + Export CSV
    │   ├── ResultsTable.tsx         # Desktop 8-column table + mobile card layout
    │   └── Pagination.tsx           # Fixed 25-row pagination controls
    └── __tests__/
        ├── cinValidator.test.ts     # CIN positive, negative, boundary, and Unicode tests
        ├── llpinValidator.test.ts   # LLPIN format, dash, length, and Unicode tests
        ├── batchProcessor.test.ts   # Routing, line-number, dedupe, and IST-caching tests
        └── csvExporter.test.ts      # RFC 4180 quoting and formula-injection tests
```

---

## 7. CIN and LLPIN Validation Methodology

### Normalization Policy
- Outer leading/trailing whitespace is trimmed.
- Only ASCII lowercase letters (`a`–`z`) are uppercased (`normalizeIdentifierInput`), preventing Unicode case-folding mutations.
- Internal spaces, missing hyphens, and non-standard dashes are preserved and rejected as `INVALID` with a suggested fix rather than silently corrected.

### CIN Structure (21 Characters)

Example: `L17110MH1973PLC019786`

| Positions (1-indexed) | Length | Rule | Decoded Output |
| :--- | :---: | :--- | :--- |
| **1** | 1 | Must be `L` or `U` | Listing Status (`Listed` / `Unlisted`) |
| **2–6** | 5 | Numeric `[0-9]{5}` (leading zeros preserved; `00000` allowed) | 5-digit NIC Industry Code |
| **7–8** | 2 | Must exist in `STATE_ROC_CODES` (47 codes: 37 State/UT + 5 historical/regional `OR`, `PN`, `TG`, `TZ`, `UR` + 5 Feb 2026 split RoC codes `DC`, `ME`, `MR`, `UW`, `WR`) | State / RoC Name |
| **9–12** | 4 | Numeric `[0-9]{4}` within `[minIncorporationYear, currentIndianYear]` (`1850` to current `Asia/Kolkata` year) | Incorporation Year |
| **13–15** | 3 | Must exist in `COMPANY_TYPE_CODES` (12 recognized codes: `PTC`, `PLC`, `OPC`, `GOI`, `SGC`, `FLC`, `FTC`, `GAP`, `GAT`, `ULL`, `ULT`, `NPL`) | Company Type Name |
| **16–21** | 6 | Numeric `[0-9]{6}` (leading zeros preserved; `000000` not artificially blocked) | RoC Registration Number |

Notable verified mapping: **`FLC`** is mapped to **Public Limited Foreign Company Incorporated in India** per MoSPI's ASI Instruction Manual (§3.3.3) and DCA Circular 12/2000, avoiding a common secondary-blog misconception.

### LLPIN Structure (8 Characters Including Hyphen)

Example: `AAA-1234`

| Positions (1-indexed) | Length | Rule | Decoded Output |
| :--- | :---: | :--- | :--- |
| **1–3** | 3 | Uppercase ASCII letters `[A-Z]{3}` | Series Prefix |
| **4** | 1 | Single standard ASCII hyphen (`-`) | Separator |
| **5–8** | 4 | Numeric `[0-9]{4}` (leading zeros preserved; `0000` not artificially blocked) | Sequence Number |

LLPINs are allocated sequentially and do not encode state, incorporation year, listing status, or industry.

---

## 8. Input-to-Output Data Flow

1. **Line Splitting:** `processBatch(rawText, config)` splits input on `\r?\n` while preserving 1-based line indices and skipping blank/whitespace-only lines.
2. **ASCII Normalization:** Each non-empty line is trimmed and ASCII-uppercased into `normalizedInput`; `rawInput` is retained verbatim.
3. **Separator-Aware Classification:** Candidates are routed to `validateLlpin` (matching compact `AAA1234` or separated LLPIN-like shapes including `AAA - 1234`, `AAA–1234`, `AAA-`, `AAA-1234567`, `ßA-1234`) or `validateCin` (21-character strings or 15–25 compact-length candidates). Unrecognized shapes return `UNKNOWN` with length/format guidance.
4. **Batch-Level Year Resolution:** On the first CIN in a batch (unless overridden in `ValidationConfig`), `getCurrentIndianYear()` resolves the current calendar year in `Asia/Kolkata` once and reuses it across all remaining CINs.
5. **Segment Validation & Suggestion Generation:** Validators inspect all segments, accumulate every error, and attach a `suggestion` only when fixing separators produces a fully valid identifier.
6. **Duplicate Detection & Aggregation:** A `Map<string, number>` tracks the first `rowNumber` seen per `normalizedInput`, tagging later occurrences with `isDuplicate: true` and `duplicateOfRow` while incrementing `BatchSummary` counters in the same $O(N)$ pass.
7. **UI Derivation & Export:** `App.tsx` memoizes the filtered row array (`ALL` / `VALID` / `INVALID` / `DUPLICATES`), slices 25 rows for the active page, and passes `filteredRows` directly to `downloadCsv` on export.

---

## 9. Design Decisions and Engineering Trade-Offs

- **Pure Client-Side Architecture Over Backend Services:** Deterministic format validation needs no external MCA API, database, authentication, or job queue. Running locally eliminates network latency, rate limits, CAPTCHAs, and server data retention risk.
- **No Silent Auto-Correction:** Silently fixing `AAA1234` to `AAA-1234` hides data-quality issues in source spreadsheets. Flagging malformed rows as `INVALID` with a clear suggestion keeps audit trails intact.
- **ASCII-Only Normalization Over `String.prototype.toUpperCase()`:** JavaScript's `toUpperCase()` performs Unicode case folding (`ß` -> `SS`, `ﬁ` -> `FI`, `ﬂ` -> `FL`, `K` -> `K`), which can silently turn invalid non-ASCII strings into valid IDs or create false duplicate collisions. Iterating character codes `97`–`122` eliminates this class of bug.
- **Batch-Scoped IST Year Resolution & Hoisted `Intl.DateTimeFormat`:** Constructing `Intl.DateTimeFormat` per CIN dominated runtime in benchmarks. Hoisting the formatter to module scope and resolving the year once per batch preserved dynamic IST accuracy while keeping standalone `validateCin()` calls self-contained.
- **Configurable Lookup Tables (`ValidationConfig`):** State/RoC codes, company types, and year bounds are injectable rather than hardcoded inside validators, making future MCA updates a single-file config change and unit tests deterministic.
- **Pagination Over Virtualization:** Fixed 25-row pagination keeps DOM size constant and implementation simple for both desktop tables and responsive mobile cards without adding a virtualization dependency.
- **No Unsupported Restrictions:** All-zero NIC codes (`00000`) and all-zero registration/sequence numbers (`000000`, `0000`) are permitted because official MCA/MoSPI documentation does not prohibit them.

---

## 10. Edge Cases Handled

- **Unicode Case-Folding Traps:** `ßA-1234`, `ﬁA-1234`, `U65990MH2018ﬂC123456`, and `U62011KA2020PTC123456` are rejected without folding into ASCII letters or colliding with valid identifiers in duplicate detection.
- **Non-Standard Dashes & Internal Separators:** En dash (`AAA–1234`), em dash (`AAA—1234`), minus sign (`AAA−1234`), spaced hyphens (`AAA - 1234`), double hyphens (`AAA--1234`), underscores (`AAA_1234`), missing hyphens (`AAA1234`), and spaced/hyphenated CINs (`L 17110 MH 1973 PLC 019786`) receive format-specific error messages and suggestions when the underlying characters are valid.
- **Incomplete or Overlong LLPIN Segments:** `AAA-`, `AAA-1`, `AAA-1234567`, `A-1234`, and `AA-1234` route to LLPIN validation and report exact prefix/sequence digit counts.
- **Multi-Error Identifiers:** Inputs with multiple invalid segments (e.g., `X1711AXX2099ZZZ01978A` or `A - 123`) report all failing segments together.
- **Historical, Regional, and 2026 RoC Codes:** `OR`, `TG`, `UR`, `PN`, `TZ`, `DC`, `ME`, `MR`, `UW`, and `WR` validate cleanly as recognized jurisdictions.
- **Leading Zeros & Line Endings:** Preserves leading zeros in NIC codes (`01110`), CIN registration numbers (`000042`), and LLPIN sequences (`0001`); handles both CRLF (`\r\n`) and LF (`\n`) line endings and blank lines.
- **Case/Whitespace-Insensitive Deduplication:** `aaa-0001` and `  AAA-0001  ` match as duplicates while preserving original row order and raw strings.
- **CSV Formula Injection:** Cells beginning with `=`, `+`, `-`, `@`, tab, or carriage return (including whitespace-prefixed variants) are neutralized with a leading apostrophe (`'`) before RFC 4180 quoting.

---

## 11. Local Installation and Setup

### Prerequisites
- Node.js (v20+ recommended; benchmarked on v24.19.0)
- npm

### Commands (PowerShell / Bash)

```bash
git clone <repository-url>
cd cin-llpin-checker
npm install
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`).

### Production Build & Preview

```bash
npm run build
npm run preview
```

---

## 12. Testing, Linting, and Benchmarking Commands

```bash
# Run all Vitest unit test suites (cinValidator, llpinValidator, batchProcessor, csvExporter)
npm test

# Run tests in watch mode during development
npm run test:watch

# Strict TypeScript type checking
npx tsc -b --noEmit

# Lint with existing Oxlint configuration
npm run lint

# Run reproducible batch performance benchmark (1,000 / 10,000 / 50,000 identifiers)
node scripts/benchmark.mjs
```

---

## 13. Performance Results (Verified Measurements)

Benchmarked locally using `node scripts/benchmark.mjs` on **Node v24.19.0** (`7` timed runs + `1` warmup pass per dataset size). Prior to hoisting `Intl.DateTimeFormat` and resolving the IST year once per batch, independent benchmarking of 10,000 CINs measured **715–1,059 ms**. After optimization:

### 100% CINs (Dynamic IST Year)

| Identifiers | Min (ms) | Median (ms) | Max (ms) | Throughput (IDs/s) |
| ---: | ---: | ---: | ---: | ---: |
| 1,000 | 1.13 | 1.17 | 1.36 | 856,164 |
| 10,000 | 9.78 | 10.22 | 12.90 | 978,770 |
| 50,000 | 59.61 | 62.37 | 85.55 | 801,712 |

### 100% CINs (Overridden Fixed Year Baseline)

| Identifiers | Min (ms) | Median (ms) | Max (ms) | Throughput (IDs/s) |
| ---: | ---: | ---: | ---: | ---: |
| 1,000 | 1.10 | 1.12 | 1.18 | 896,700 |
| 10,000 | 10.08 | 10.19 | 33.10 | 981,325 |
| 50,000 | 52.01 | 58.84 | 70.94 | 849,735 |

### Mixed Workload (Valid CINs, Valid LLPINs, Duplicates, Malformed Entries — Dynamic IST Year)

| Identifiers | Min (ms) | Median (ms) | Max (ms) | Throughput (IDs/s) |
| ---: | ---: | ---: | ---: | ---: |
| 1,000 | 1.06 | 1.12 | 1.42 | 891,663 |
| 10,000 | 9.80 | 10.66 | 19.52 | 938,104 |
| 50,000 | 49.61 | 58.63 | 65.73 | 852,804 |

**Complexity:** $O(M)$ time and $O(M + N)$ space, where $N$ is the number of non-empty lines and $M$ is total input character length ($O(N)$ for fixed-length CIN/LLPIN records).

---

## 14. Privacy and Security Considerations

- **Local-Only Execution:** All parsing, validation, deduplication, and CSV generation occur strictly in browser memory. Zero network requests are made with user input.
- **No Client-Side Persistence:** Inputs are not written to `localStorage`, `sessionStorage`, cookies, or IndexedDB; refreshing or clicking `Clear` removes all data from memory.
- **Spreadsheet Formula Injection Protection:** Exported CSV cells starting with `=`, `+`, `-`, `@`, `\t`, or `\r` (including whitespace-prefixed strings) are prefixed with `'` so malicious or accidental spreadsheet formulas do not execute when opened in Excel or LibreOffice Calc.
- **Safe Rendering:** React renders all raw user inputs as escaped text nodes with no `dangerouslySetInnerHTML`.

---

## 15. Assumptions and Limitations

### Limitations
- **Structural Validation Only (No Live MCA21 Verification):** Neither CIN nor LLPIN contains a checksum/check digit. A syntactically valid but fabricated string (e.g., `U62011MH2025PTC123456` or `ZZZ-9999`) or a superseded historical CIN will pass structural validation. The tool does not verify legal existence, entity name, active/strike-off status, or filing compliance.
- **Out-of-Scope Identifiers:** Foreign entity identifiers (`FCRN` and `FLLPIN`) are intentionally outside scope and are reported as unrecognized formats.
- **No Industry Description Lookup:** The 5-digit NIC code is validated and extracted verbatim without mapping to text descriptions, avoiding cross-version ambiguity between NIC-1998, NIC-2004, and NIC-2008.

### Documented Assumptions (Configurable in `src/domain/constants.ts`)
- **Minimum Incorporation Year (`1850`):** Anchored to India's Joint Stock Companies Act, 1850 so heritage entities are not rejected.
- **2026 Split RoC Two-Letter Codes (`DC`, `ME`, `MR`, `UW`, `WR`):** The split RoC offices effective 16 February 2026 are verified via the Gazette of India; the specific two-letter CIN strings are empirically corroborated from MCA's `data.gov.in` register because MCA has not published a consolidated public regex specification.
- **Unverified Third-Party State Variants Excluded by Default:** Non-standard third-party guesses (`LA` for Ladakh, `CG` for Chhattisgarh) are excluded in favor of MCA-observed `LH` and `CT`, but can be added via `ValidationConfig`.

---

## 16. Research References

### Official Government & Statutory Sources
- **MoSPI — Annual Survey of Industries (ASI) Instruction Manual** (§3.3.3, pp. 21–22; authoritative CIN layout and company type code definitions including `FLC`): [Government PDF](https://cdnbbsr.s3waas.gov.in/s32b0f658cbffd284984fb11d90254081f/uploads/2024/01/202401041958674827.pdf)
- **Department of Company Affairs — General Circular No. 12/2000** (25 Oct 2000, Annexure-III; CIN ownership codes): [Circular Archive](https://groups.google.com/g/csmysore/c/IJXKiKugJII)
- **Gazette of India — MCA Notification (31 Dec 2025)** (deferral of S.O. 4850(E) RoC restructuring effective date to 16 Feb 2026): [Official eGazette PDF](https://egazette.gov.in/WriteReadData/2025/268954.pdf)
- **FIU-IND (Ministry of Finance) — FINGate 2.0 User Manual** (LLPIN alphanumeric specification): [Official PDF](https://fiuindia.gov.in/pdfs/quicklinks/User_Manual_Reports_FINGate_Portal.pdf)
- **DPIIT — Business Entry FAQs** (21-character CIN overview): [Official PDF](https://apps.dpiit.gov.in/b-ready/assets/FAQ-Bussiness%20Entry.pdf)

### Regulatory & Empirical MCA Master Data References
- **IBC Laws — Full Text of MCA Notification S.O. 4850(E) (23 Oct 2025):** [Notification Text](https://ibclaw.in/establishment-of-rocs-under-companies-act-2013-mca-notification-no-so-4850e-dated-23-10-2025/)
- **DCA General Circular No. 9/2001 (15 May 2001)** (historical `00000` NIC allocation precedent): [Circular Text](https://taxguru.in/company-law/allocation-specific-economic-activity-based-main-object-clause-company-allocating-corporate-identity-number-cin-entering-code-00000.html)
- **FalconEbiz — Empirical MCA Master Data Analysis of CIN State/RoC Codes:** [Reference Guide](https://www.falconebiz.com/blogs/cin-number-meaning-format-and-state-codes-explained.html)
- **LegalJini — MCA `data.gov.in` Register Index:** [CIN Reference](https://legaljini.com/tools/cin-search/)

---

## 17. How AI Was Used During Development

AI (Gemini) was used as a collaborative engineering assistant across research, domain modeling, test authoring, and UI implementation, with all architectural decisions, factual verification, and edge-case reviews owned by the developer:

- **Scope & Research Verification:** The initial AI draft over-scoped the assignment (proposing external MCA APIs, Redis, databases, and background queues) and contained two factual errors (`A-1234` as a valid LLPIN format and `FLC` as "Financial Lease Company"). Manual review and cross-checking against MoSPI's ASI Instruction Manual corrected both mappings and reduced the architecture to a stateless client-side validator fitting the 3-hour scope.
- **Incremental Implementation & Test-Driven Fixes:** AI assisted in drafting the TypeScript domain layer, Vitest suites, CSV exporter, benchmark script, and React/CSS components.
- **Independent Testing & Defect Resolution:** Independent Node-based testing and benchmarking exposed three issues in the initial generated code—Unicode case folding via `toUpperCase()` (`ßA-1234` -> `SSA-1234`), routing gaps for malformed LLPINs (`AAA - 1234`, `AAA-1`, `AAA–1234`, `AAA-`, `AAA-1234567`), and per-CIN `Intl.DateTimeFormat` instantiation (~715–1,059 ms for 10,000 CINs). Regression tests were added for each defect before applying minimal fixes and re-benchmarking (~10.22 ms median for 10,000 CINs).

---

## 18. AI Conversation Exports

Full, unedited conversation exports documenting the research corrections, architectural review, domain test iterations, performance optimization, and UI implementation are stored in:

```text
ai-conversations/
```

Include exported transcripts (e.g., Markdown or PDF files) in this directory so reviewers can trace prompt iterations and technical decision-making directly alongside the commit history.

