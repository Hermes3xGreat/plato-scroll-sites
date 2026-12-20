# Plato Scroll as a Discord Activity

The reader itself is already Activity-ready: it is a static web app served
from your Netlify site, and this folder adds the Discord handshake and an
optional follow-the-leader mode. Nothing here affects normal web or app use.

## 1. Create the Discord app (once, ~5 minutes)
1. https://discord.com/developers/applications → **New Application** → name it *Plato Scroll*.
2. Left menu → **Activities** → *Enable Activities*.
3. **URL Mappings**: Root Mapping `/` → `plato-scroll.com` (no scheme).
4. **Settings → Activities → Entry point**: `/plato-scroll.html`.
5. Copy the **Application ID** into `activity/config.js` (`clientId`) and redeploy the site.
6. On the app page, **Install** it to your server. In any voice channel,
   the rocket/activity picker now lists Plato Scroll; launching it opens the
   reader for everyone in the call, each on their own page.

## 2. Optional: synchronized reading (follow the leader)
1. `cd activity/worker && npx wrangler deploy` (free Cloudflare account).
2. Put the printed URL into `activity/config.js` as `syncUrl`, with `wss://`.
3. Redeploy. A pill appears bottom-left inside Discord:
   **Read together — tap to lead**. The leader's position (book + Stephanus
   section) is broadcast every couple of seconds; everyone else follows,
   including across translation switches. Tap again to stop leading.
   The room is the voice channel, so parallel groups never collide.

## 3. No-infrastructure group reading (works today, no setup)
Any passage link pasted in a text channel unfurls with the book's share card
and opens the reader at the exact section, e.g.
`https://plato-scroll.com/plato-scroll.html#/read/rep/s514a`.
Pin a reading schedule of such links and you have a book club.

Privacy: the relay carries only anonymous ids and Stephanus positions; no
Discord identity is requested (`sdk.ready()` only, no OAuth scopes).

## 4. Device sync (bookmarks, progress, notes on every device)
The same worker powers cross-device sync. After `wrangler deploy`, open the
bookmarks panel on any device → **⇄ Sync between devices…** → enter one
passphrase and the relay URL (https://…workers.dev) → *Save & sync*. Repeat
with the same passphrase on the phone app, PC build and browser. From then on
bookmarks, reading progress, favourites, encyclopedia pins and annotations
merge automatically (on open, on return to the app, and a few seconds after a
change); the row shows the last sync time and a tap syncs on demand.
Everything is encrypted on-device (AES-GCM, key derived from the passphrase);
the relay stores only an opaque blob under a hashed id. Merging is additive —
a note made offline on the phone and one made on the PC both survive.
