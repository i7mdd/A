# لرتوجتي ♡ من حمودي — 3D room (static site)

Host it on any static host (GitHub Pages: push this folder, Settings → Pages → branch root). ES modules need http(s), so for local testing run `python3 -m http.server` here and open http://localhost:8000.

## What's inside
- Intro: the old login (lock + keypad, code in `CONFIG.gateCode`, default 1313) -> fake system error -> fake "hack" screen -> black -> the LEGO lily bouquet builds itself (`assets/media/lily.bin`, made from lily_bouquet.py by Lenda Almalki) -> the room. Song 1 (`assets/media/song1.mp3`) plays in the background from the bouquet on, but is not in the iPod; it fades out while the voice message plays.
- iPod: Hamoodi's voice message (`assets/media/hamoodi_voice.mp3`) is the only track, "صورنا" photos, slideshow, letter / memories / guestbook shortcuts.
- Frames (wall polaroids, floor frame, iPod photos): only photos of the two of you + cute ones. Edit in `js/config.js` (`wall`, `ipodPhotos`).
- "ذكرياتنا" (book on the left wall shelf): chat screenshots, your two drawings, quote pictures and notes. Edit `scrap` in `js/config.js`.
- Letter (envelope on the floor): his letter + the final passage. Edit `letter` / `ps` in `js/config.js`.
- Guestbook (notebook): saved in her browser and sent to Discord.
- Discord webhook (same as the old site, in `js/config.js`): gets a message when she opens the envelope, opens the letter, writes in the guestbook, and the photos she adds from the iPod.

Left out on purpose: voice messages, Roblox character pictures, quiz/games.

## Credits
- Matcha Latte Cat (hand-painted) by NoodleBaguette, CC-BY 4.0: https://sketchfab.com/3d-models/matcha-latte-cat-hand-painted-27d8f85e90a54e32b29e0449dd9ff243
- Voxel Lily Bouquet generator by Lenda Almalki (lily_bouquet.py).
