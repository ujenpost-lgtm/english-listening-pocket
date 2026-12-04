# English Pocket 36.1.0 — Indigo

UI/UX update on top of 36.0. Today ends at the three weekly metrics. Chart, language profile, academy analytics, book/course blocks and footer are removed from Today only. No learning or backup schema changes. Indigo replaces the former Warm Paper app palette, including the night theme; independent reader modes remain available. Existing CSS layers remain for compatibility.

Install: export Data Vault, extract the archive, copy the folder contents into the existing GitHub Pages repository and commit/push. Private book package remains separate. Keep the same origin/browser to preserve local data. Do not clear site data to refresh the PWA.

Tests: five existing Node test suites; Chromium mobile UI with inlined CSS/JS and test localStorage, navigation across five tabs, last dashboard child, three weekly metrics, no chart, light/night toggle, no page errors. Live HTTP/PWA/IndexedDB not verified (environment blocked navigation).
