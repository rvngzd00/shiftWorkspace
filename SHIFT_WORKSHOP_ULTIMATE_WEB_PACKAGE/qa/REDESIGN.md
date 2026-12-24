# SHIFT Workshop • 18 December 2026

**Private demo verified locally. Public release blocked.** Open [Latvian](http://127.0.0.1:4173/lv), [English](http://127.0.0.1:4173/en) or [Russian](http://127.0.0.1:4173/ru) with the [preview server](../RUN.md). This package has no Git metadata. Earlier evidence and the 16 December report remain available for comparison.

## Design and verification passes

1. **Reconstruction.** The [baseline audit](visual-redesign-audit.md) identified a moving generated sedan, duplicate luminous controls, narrow thumbnail strips, weak type contrast and repeated link arrows. [Pass one](evidence/redesign/pass1/) replaced these with a fixed silver bodywork close-up, local Oswald and Onest typography, graphite, warm paper and a safety-orange accent. A manual strip changes photographs. Dragging or using the range changes the light while the camera remains still.
2. **Refinement.** The [first header](evidence/redesign/pass1/lv1440-hero.png) crossed the headlamp. The mobile crop touched the text. Reframed each breakpoint, spaced the buttons and added photo choices on the small-screen request form. The first mobile full-page capture missed a lazy photo while routing through a trailing slash. Verified loading on scroll, waited for the resolved route and image decoding, then [recaptured](evidence/redesign/pass2/lv390-home.png).
3. **Acceptance.** Corrected the wordmark link bounds, removed a rotating plus that overran its row during interaction, restored Instagram inside the mobile drawer, and shortened the Latvian progress label to the chosen vehicle after spotting a single-letter wrap at 320. Rebuilt, reran the suites and reviewed [final captures](evidence/redesign/final/).

## What to inspect

| Area | Source | Evidence |
| --- | --- | --- |
| Inspection bay | [HeroInspection.jsx](../web/src/features/HeroInspection.jsx), [styles](../web/src/styles/) | [Desktop](evidence/redesign/final/lv1440-hero.png), [wide](evidence/redesign/final/lv1920-hero.png), [mobile](evidence/redesign/final/lv390-hero.png), [tablet](evidence/redesign/final/lv820-hero.png), [320 RU](evidence/redesign/final/ru320-hero.png), [polishing](evidence/redesign/final/1440-photo-2.png) |
| Full page and languages | [Copy](../content/), [shell and navigation](../web/src/components/Shell.jsx) | [LV](evidence/redesign/final/lv1440-home.png), [mobile LV](evidence/redesign/final/lv390-home.png), [EN](evidence/redesign/final/en1440-home.png), [RU](evidence/redesign/final/ru1440-home.png), [drawer](evidence/redesign/final/320-menu.png) |
| Services and case | [ServiceIndex.jsx](../web/src/features/ServiceIndex.jsx), [case data](../content/projects.json) | [Open service](evidence/redesign/final/1440-service-open.png), [mobile service](evidence/redesign/final/390-service-open.png), [workshop note](evidence/redesign/final/lv1440-projects.png) |
| Surface inspection | [PaintLab.jsx](../web/src/features/PaintLab.jsx) | [Photo](evidence/redesign/final/lv1440-lab.png), [mobile](evidence/redesign/final/lv390-lab.png), [simulation A](evidence/redesign/final/wide-marked.png), [simulation B](evidence/redesign/final/wide-clean.png) |
| Care selection and request | [Studio.jsx](../web/src/features/Studio.jsx), [QuoteWizard.jsx](../web/src/features/QuoteWizard.jsx) | [Areas](evidence/redesign/final/lv1440-explorer.png), [selected services](evidence/redesign/final/1440-choices.png), [320](evidence/redesign/final/320-choices.png), [review](evidence/redesign/final/touch-review-ru.png), [preview](evidence/redesign/final/desktop-preview-en.png) |

## Checks

All commands below exited zero on the final run. See [RUN.md](../RUN.md) for reproduction. Neither application supplies a lint script.

| Gate | Result | Scope |
| --- | --- | --- |
| G1 Authenticity | Pass for private demo | Seven advertised services, car and motorcycle restrictions, street and hours caveats, no price or review claims. No authorized project photos available. The [public listing](https://www.autoyas.com/LV/Riga/108949584731916/Shift-Workshop) was accessible. |
| G2 Visual | Pass for private demo | [16 illustrative photos, 67 local WebP files](../assets/photography.json), [license record](../assets/asset-licenses.md) and local font subsets. No generated vehicles, pins, car drawings or GLB in the UI. The former vehicle scenes were raster files. |
| G3 Interaction | Pass | [Chrome](evidence/redesign/interactions.log), [WebKit](evidence/redesign/webkit.log), [additional journeys](evidence/redesign/acceptance.log). Photo switching, native ranges, pointer and emulated touch drag, beam widths, labeled simulations, reset, keyboard selection, service eligibility, deduplication, editable summary, draft persistence, validation, history, Escape, fallback and restart. Demo submission made zero external requests or writes. The copy payload was tested with an in-page clipboard substitute. |
| G4 Localization | Pass for implementation | All 144 keys per language populated. Verified titles, descriptions, font subset loading, all navigation routes, seven service details and form errors and preview in LV, EN and RU. Instagram and source popups were intercepted to check destinations. The phone URI was checked without dialing. Direct Instagram access was unavailable. |
| G5 Responsive | Pass | [234 checks](evidence/redesign/matrix.json) across 320, 360, 375, 390, 414, 480, 768, 820, 1024, 1280, 1440, 1920 and landscape 844×390, five routes plus 404 and three languages. No document overflow, failed assets or console errors in the normal matrix. [200% native Chromium zoom](evidence/redesign/zoom.log) on 15 routes. Reduced motion and WebGL-disabled checks included. |
| G6 Technical | Pass locally | [Vite build](evidence/redesign/build.log), [Next.js build](evidence/redesign/cms-build.log), [isolated CMS test](evidence/redesign/cms.log). Tested CRUD, publication checks, login, persistence, invalid input, idempotency, throttling, client error recovery and real local 201 using synthetic data. The first integration run encountered a Vite dev-server lock. Stopped the editing server and reran successfully. Node 22 reports experimental SQLite. |
| G7 Visual QA | Pass | Reviewed the before, reconstruction, refinement and final states linked above. |
| G8 Public release | Blocked | See the [owner checklist](../commercial/OWNER-CHECKLIST.md). Official art, project rights, premises, business and native copy review, privacy, infrastructure, operating details and permission to launch remain outstanding. |

[Performance measurements](evidence/redesign/performance.log) cover one cold-cache Chrome run per profile against the local production preview. At 1440×900 DPR 1 unthrottled, LCP was 120 ms and CLS 0 with 692,932 resource bytes. At 390×844 DPR 2, 4 Mbps, 80 ms latency and 4× CPU slowdown, LCP was 1,224 ms and CLS 0.0011 with 566,170 resource bytes and one 106 ms long task. The sampled events reached 40 ms on each profile. Field INP, physical devices, screen reader, public hosting and live business intake were not tested.

The site remains noindex and defaults to local JSON. The separate Next.js and SQLite CMS, original APIs, approval gates and quote adapter remain in place. See [implementation notes](../architecture/IMPLEMENTATION.md) for older translation records. No outreach or deployment occurred.
