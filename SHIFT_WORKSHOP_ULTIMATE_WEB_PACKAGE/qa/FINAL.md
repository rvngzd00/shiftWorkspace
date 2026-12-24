> Historical reference. See the [18 December redesign report](../qa/REDESIGN.md) for the current implementation.

# Private demonstration report • 16 December 2026

The Vite preview runs at http://127.0.0.1:4173/lv. The standalone Next.js editor defaults to http://127.0.0.1:3000. The automated integration suite used temporary loopback ports 3086 and 5186. No repository commit ID was available. No public deployment, real customer submission, or outreach occurred.

## Acceptance

| Gate | Result | Evidence and scope |
|---|---|---|
| G1 Authenticity | PASS for private concept | Seven supplied advertised services, motorcycle washing only, building and hours caveats, textual brand treatment, generated art labeled, text-only public case. No independent re-verification of the supplied business research. |
| G2 Visual | PASS for private concept | Original desktop and 4:3 mobile car scenes, matched explorer angle, seven service details and motorcycle. The image register identifies 11 concept originals and 32 local WebP derivatives. Real brand and case originals remain unapproved. |
| G3 Interaction | PASS | [Chrome interactions](evidence/interactions.log), [WebKit](evidence/webkit.log), [CMS integration](evidence/cms.log). Both signatures, shared selection, validation and preview tested. |
| G4 Localization | PASS for implementation | All 126 keys present and nonempty per locale, eligible service content, route metadata, Cyrillic and extended Latin rendering. Native owner sign-off pending. |
| G5 Responsive | PASS | [234 checks](evidence/matrix.json) on 12 required widths plus 844×390, three languages, five pages and localized 404. [Native zoom](evidence/zoom.log) at 200% on 15 pages. |
| G6 Technical | PASS locally | [Web build](evidence/build.log), [CMS build](evidence/cms-build.log), [integration test](evidence/cms.log), demo network interception. SQLite emits its Node 22 experimental warning. |
| G7 Visual QA | PASS | [First captures](evidence/first/) and [final captures](evidence/final/). Reviewed both rounds and made the changes below. |
| G8 Commercial release | BLOCKED | Private walkthrough available. Owner approval, genuine brand media, verified premises, rights, legal review and production infrastructure remain outstanding. See the [approval checklist](../commercial/OWNER-CHECKLIST.md). |

## What changed after review

The first hero had cramped spacing, a gap above the ceiling lights, and controls too close to the mobile buttons. Looser headline tracking, top-aligned art, a dedicated mobile instrument row and smaller mid-width actions improved the composition. At 1920 the photograph ended short of the viewport, so the final stage now extends to the edge. The home route also highlights correctly with a trailing slash. The last two non-photographic service rows received distinct original concept details.

The first automated check caught tight wordmark bounds and overlapping touch boxes at 320 and 360. The link area now includes its italic lettering and the calibrated pins are separated. Dragging the light moves a mask over fixed scratches. The editor initially required JSON for everyday edits. The second version exposes labeled fields plus advanced JSON. A test uncovered a cleared receipt on successful submission. The state update now retains the receipt. The final reruns passed.

An initial CSS root zoom experiment overflowed because it enlarged the document without switching viewport breakpoints. The diagnostic remains in evidence/first/css-zoom-experiment. The site does not set root zoom. The replacement test uses a temporary Chromium extension with tabs.setZoom(2), verifies the reported browser zoom and confirms a 720 CSS pixel viewport inside a 1440 pixel window. It passed across all languages and routes.

## Checks and boundaries

- Node 22.23.2, npm 10.9.8, macOS, Chrome 159.0.8154.107 and Playwright WebKit 27.2. npm install in web, cms and qa, then npm run build in both applications returned exit code 0. [Run commands](../RUN.md) use npm ci for lockfile reproduction.
- The [matrix log](evidence/matrix.log) covers 320, 360, 375, 390, 414, 480, 768, 820, 1024, 1280, 1440 and 1920 plus landscape. Assertions cover document overflow, control bounds, clipped text containers, missing images, language, titles, pin targets and raw translation keys. Chrome ran with WebGL disabled and motion reduced. Screenshot inspection sampled the states listed below.
- Chrome keyboard, pointer, emulated touch drag, Escape and focus return, back/forward, locale switch, paint reset, failed image and static fallback, compatibility filtering, error focus, date rejection, edit and preview passed. During the normal demo journeys the interceptor observed zero non-GET or external requests and no page or console errors. The failure test separately blocks images and disables masking deliberately.
- The CMS suite used synthetic inputs with a temporary SQLite file. It checked anonymous denial, bad credentials, session attributes, origin rejection, disabled intake, draft visibility, approval controls, rights and price validation, CRUD, stale revisions, restart persistence, local request creation, idempotency, throttling, private status updates and logout. The client handled mocked 400/429/503 responses, then an actual isolated 201 and a double click. No actual workshop endpoints were contacted.
- [Performance log](evidence/performance.log) records one cold-cache run per profile against the local Vite build. Desktop 1440×900 DPR 1 unthrottled had LCP 88 ms, CLS 0 and 579,922 resource bytes. Mobile 390×844 DPR 2, 4 Mbps down, 80 ms latency and 4× CPU slowdown had LCP 1,608 ms, CLS 0, one 85 ms long task and 597,948 resource bytes. Observed Event Timing samples reached 48 ms desktop and 40 ms mobile. These are limited interactions. Real-user INP and a field distribution are unavailable.
- Physical phone testing, screen-reader audit, Lighthouse, live hosting, backup recovery, production security assessment and native translation review were NOT RUN. No public launch authorization or rights clearance is implied.

## Screenshot guide

[Desktop hero](evidence/final/lv1440-hero.png) · [Full home](evidence/final/lv1440-home.png) · [Mobile hero](evidence/final/lv390-hero.png) · [Full mobile](evidence/final/lv390-home.png) · [Wide](evidence/final/lv1920-hero.png) · [Tablet](evidence/final/lv820-hero.png) · [EN](evidence/final/en1280-hero.png) · [RU](evidence/final/ru320-hero.png) · [Zoom](evidence/final/zoom200.png)

[Explorer](evidence/final/lv1440-explorer.png) · [Paint selection](evidence/final/touch-paint.png) · [Lab](evidence/final/lv1440-lab.png) · [Marked](evidence/final/wide-marked.png) · [Clearer](evidence/final/wide-clean.png) · [Services](evidence/final/lv390-services.png) · [Work](evidence/final/lv1440-projects.png) · [Contact](evidence/final/lv1440-contact.png) · [Review](evidence/final/touch-review-ru.png) · [Preview](evidence/final/desktop-preview-en.png) · [CMS](evidence/final/cms.png)

