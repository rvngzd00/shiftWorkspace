# Implementation notes • 18 December 2026

The original research and planning documents describe the incoming package. This file documents the resulting implementation. No Git repository was present.

## Frontend

Vite, React Router and JavaScript. The browser reads the supplied JSON through web/src/content/data.js. The localized site includes home, /services, /experience, /projects, /contact and a localized missing-page view. The default route respects only a valid stored language. Localized content has 144 keys per language. Contact, project and service provenance is retained separately from UI strings.

The inspection bay uses three manually selected, fixed photographic crops. Pointer capture and native ranges drive CSS image masks. On the services route, focus, hover and opening a row update the preview. The care explorer uses accessible area buttons in place of pins. The separate PaintLab offers a photographic reveal with two beam widths and an optional educational simulation with the four original maps. The preview can copy a summary to the local clipboard on demand. No WebGL, parallax, scroll interception, animation runtime or external media request is involved.

The strict CMS translation schema follows the content dictionaries. An older installation seeded with the 16 December dictionaries should merge missing keys and review changed copy in the translation records before publishing. Keep customized text and use the advanced JSON editor if adding keys. Never delete an existing database to reseed it. There was no existing database in the supplied project.

## Content and publishing

The original API proposals are superseded by the implementation below. Runtime validation lives in cms/lib/schema.js, SQL migration and queries in cms/lib/store.js, and HTTP handlers in cms/app/api/[...path]/route.js. Next.js App Router runs on Node. SQLite requires a persistent, writable single-host volume. Database version 1 seeds once inside a transaction.

| Route | Contract |
|---|---|
| GET /api/health | Basic database readiness |
| GET /api/session | Boolean for the current browser session |
| POST /api/login and /api/logout | Local single administrator, eight-hour random bearer cookie, HttpOnly and SameSite Strict. Only token digests persist. Password changes invalidate the old identity. |
| GET /api/admin/content | Authenticated records, including drafts and revision numbers |
| GET, PUT, DELETE /api/admin/content/{collection}/{id} | PUT sends data, ownerApproved, approved and version. Use version 0 for creation. DELETE sends version. A stale revision yields 409. |
| GET /api/admin/audit | Latest 100 actions, subject identifiers and timestamps |
| GET /api/public/content?locale=lv | Approved, owner-confirmed content only. Price verification notes and rights documentation remain private. Contact requires approved hours. |
| POST /api/quotes | Disabled by default. Requires the exact configured web origin, JSON, UUID Idempotency-Key, compatible approved service IDs and a validated payload. |
| GET /api/admin/quotes | Private list of IDs, timestamps and status |
| GET, PATCH /api/admin/quotes/{id} | Private detail, or status change to received, contacted or closed |

Collections include services, gallery, projects, translations, contact, hours and seo. Translation IDs are lv, en and ru. Contact, hours and SEO each use main. Other IDs are lowercase slugs. A verified price consists of positive cents, currency EUR, verified true and a proof string. The public UI displays a price only from an approved record. Source IDs must be recorded for services. New services need an editorial decision about explorer mapping before launch. The seven advertised services already have mappings.

Gallery records describe rights, source, kind, localized alt, cleared flag and local /media/name.webp or .avif path. Store any future authorized binaries in web/public/media during packaging. The editor manages metadata and ordered project asset IDs. It does not upload files or independently verify rights. Publication requires a cleared, approved record for every linked asset. Only the sourced interior entry is seeded. The simulator and poster-only services remain in the original evidence.

Quote fields are vehicleType, makeModel, condition, unique serviceIds, optional notes, optional preferredDate, contact, locale and consent. The contact object needs name and a method with its matching phone or email. Dates use the Riga calendar. Intake returns 201 with a received ID only after insertion, 400 on validation, 403 on origin mismatch, 409 for conflicting idempotency reuse, 429 for throttling and 503 for disabled intake or storage failure. Identical accepted replays reuse the ID. Limits per minute are 10 login attempts globally, 30 intake attempts globally and 4 accepted requests per hashed contact. Reassess these local limits before public use.

## Isolation and future operation

Default VITE_PUBLIC_DEMO_MODE=true keeps submissions local. With explicit false the frontend fetches localized CMS data from VITE_CMS_URL. A usable dataset requires approved translations, services, hours and contact. Quotes separately require QUOTES_ENABLED=true on the server. WEB_ORIGIN and ADMIN_ORIGIN are exact origins. The QA harness exercises both flags only on isolated loopback ports. No production host was authorized.

Set DB_PATH to durable private storage, keep SECURE_COOKIE=true under HTTPS and provision the administrator hash securely. RETENTION_DAYS defaults to 30 for a local example. Expired quotes, sessions, rate buckets and 90-day action records are cleaned on API access. Scheduled expiry and backup retention must be arranged before real intake. Production needs a reviewed access model, restore tests, throttling at the edge, private logs, appropriate consent text and named staff to handle requests. The local implementation has a single administrator, without role delegation or password recovery by email.

Both apps remain noindex even in integration mode. Production metadata, canonical URLs, hreflang, indexing, schema and sitemap remain disabled pending the release checklist. Keep the demo bound to loopback. A remote preview would need authentication and SPA route rewrites at the host.
