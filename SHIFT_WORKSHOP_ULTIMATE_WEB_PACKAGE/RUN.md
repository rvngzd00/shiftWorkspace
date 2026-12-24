# SHIFT WORKSHOP • private demonstration

Built inside the supplied package. Use the complete directory because both applications read the sibling content folder. Tested with Node 22.23.2 and npm 10.9.8 on macOS. Commands below start in the package root.

## Show the concept

```sh
cd web
npm ci
npm run build
npm run preview
```

Open [the Latvian home page](http://127.0.0.1:4173/lv). English and Russian are at /en and /ru. Use `npm run dev` for editing. No CMS is needed for this preview.

1. Select a photograph, then drag across it or focus the range and press the arrow keys.
2. Open the vehicle explorer. Try Paint, add polishing, then Interior. Switching to motorcycle removes car-only services.
3. Drag the light across the metallic paint photo. Change the beam width. Open the separate simulated samples to compare two finishes with the light held in place.
4. Open the quote, use DEMO as the model and select a condition. Change language or edit the summary. Preview the request and optionally copy the summary to your device. No personal contact fields are requested in this mode. Refresh clears the draft.
5. The dated work entry links to the public source. The call, Instagram and source links are real and initiate external actions only when activated.

## Run the separate editor

In another terminal, from the package root, run the following.

```sh
cd cms
npm ci
npm run setup
npm run build
npm start
```

Use [the editor](http://127.0.0.1:3000) with the generated password printed by setup. Save that password privately. Setup creates a restricted local .env.local containing a salted scrypt hash. Run setup once. To replace the password use `npm run setup -- --rotate` and restart the server. Use the exact loopback hostname shown for origin checks. The local HTTP setup allows a non-Secure cookie only for local testing. The env example defaults to Secure.

The first API call creates shift.sqlite. Node 22 prints an experimental SQLite warning. All imported records start as drafts. Changes persist across restarts without refreshing the seed. Local LV/EN/RU demo JSON is intentionally independent of CMS edits. Do not mark records owner-approved for a demo. Change the language using the top selector. Select a record, edit the labeled fields, and save. Advanced JSON editing is optional. Saving edits as draft also withdraws the record from the approved feed. Quote management reads the database directly through the protected API. There is no email, DM, calendar, or booking integration.

## Run the checks

Install the two apps and build them as above. Leave the web preview running on 4173. The QA tools use installed Google Chrome and Playwright's Chromium and WebKit binaries. Stop the editing dev server before running the CMS test. The preview server can stay open. The CMS test creates a temporary database and password, starts the built CMS and a separate Vite process on 3086 and 5186, then discards its test database. It does not need a configured editor or a live server.

```sh
cd qa
npm ci
npx playwright install chromium webkit
node matrix.mjs
node interactions.mjs
node webkit.mjs
node zoom.mjs
node performance.mjs
node acceptance.mjs
node capture.mjs redesign/final
node cms.mjs
```

All 67 WebP files are included. No media download is required. See [media credits](assets/asset-licenses.md) for optional regeneration. The old art.mjs utility writes only to the archived concept directory.

See [implementation and contracts](architecture/IMPLEMENTATION.md), [QA report](qa/REDESIGN.md), [release checklist](commercial/OWNER-CHECKLIST.md), [asset register](assets/photography.json) and [original execution prompt](CODEX_MASTER_PROMPT.md).
