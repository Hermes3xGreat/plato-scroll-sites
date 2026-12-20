# plato-scroll.com: site snapshot

A copy of every file served by https://plato-scroll.com on 2026-12-20 (Netlify deploy 6b2816859788e433681b4583).

- It is built output, not source. The original source tree was lost; see the master build guide.
- HTML files are the pages as Netlify serves them (the Cloudflare visit counter snippet is added at deploy time and appears in these copies).
- Not included, because Netlify does not let them be read back: `_headers`, `_redirects` (3,148 rules) and `netlify.toml`. Their effects are recorded in the project notes. They must be kept by hash in any deploy.
- Deploy by Netlify API digest, never by uploading this folder whole, or those three files would be deleted.
