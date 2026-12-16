# لرتوجتي ♡ من حمودي — 3D room (static site)

Host it on any static host (GitHub Pages: push this folder, Settings → Pages → branch root). ES modules need http(s), so for local testing run `python3 -m http.server` here and open http://localhost:8000.

## What's inside
- Intro: the gate (lock + keypad, code in `CONFIG.gateCode`, default 1313) -> the LEGO lily bouquet builds itself (`assets/media/lily.bin`, made from lily_bouquet.py by Lenda Almalki) -> the room. No fake error / hack screen any more. The song (`assets/media/song.mp3`) starts by itself the moment the code is right, at normal volume, and loops; the pill at the top pauses / resumes it.
- iPod: the song is its only track, "صورنا" photos, slideshow, letter / memories / guestbook shortcuts.
- Frames (wall polaroids, floor frame, iPod photos): only photos of the two of you + cute ones. Edit in `js/config.js` (`wall`, `ipodPhotos`).
- "ذكرياتنا" (book on the left wall shelf): chat screenshots, your two drawings, quote pictures and notes. Edit `scrap` in `js/config.js`.
- Letter (envelope on the floor): his letter + the final passage. Edit `letter` / `ps` in `js/config.js`.
- Letter 1 (the sealed note + wax stamp on the table, between the notebook and the iPod): hovering shows the label "1"; tapping it opens the 3D letter: the wax seal cracks, the flap opens, the letter slides out, comes forward and unfolds, then tilts with the mouse / finger / phone gyro. It carries a star sticker (`assets/img/star_sticker.png`) on the envelope and on the letter. The words go in `js/texts.js` -> `note1.text` (new line = new paragraph; title / signature / label / hint are there too). Code: `js/note1.js`, look: `css/style.css` (search "LETTER 1"), markup: `#n1` in `index.html`. Discord gets a message when she breaks the seal. Model in `assets/models/note_stamp.glb`, placed in `js/world.js` (search `note_stamp`).
- Letter 2 (the black airmail envelope lying on the floor in front, near the candle): same system as letter 1 — hovering shows the label "2"; tapping it opens a black airmail-style 3D letter with the same wax-seal / flap / unfold sequence (no star sticker). The words go in `js/texts.js` -> `note2.text` (new line = new paragraph). Model: `assets/models/letter_envelope.glb` (laid flat in `js/world.js`, search `letter_envelope`); markup `#n2` in `index.html`; look: end of `css/style.css` ("LETTER 2"). Discord gets a message when she breaks the seal (labelled 2).
- Letter 3 (the matte black envelope with the black star seal, bottom-left of the table next to the notebook): same system as letters 1 and 2 — hovering shows the label "3"; tapping it opens a black 3D letter (black star wax seal, no sticker) with the same seal / flap / unfold sequence. The words go in `js/texts.js` -> `note3.text` (new line = new paragraph). Model: `assets/models/black_envelope.glb` (already lies flat; placed in `js/world.js`, search `black_envelope`); markup `#n3` in `index.html`; look: end of `css/style.css` ("LETTER 3"). Discord gets a message when she breaks the seal (labelled 3).
- Guestbook (notebook): saved in her browser and sent to Discord.
- Discord webhook (same as the old site, in `js/config.js`): gets a message when she opens the envelope, opens the letter, writes in the guestbook, and the photos she adds from the iPod.

- MP3 player (the silver player lying on the table between the iPod and the vase): hovering shows "اسمعي التسجيل ♡"; tapping it plays / pauses the voice recording. A small pink bar appears under the song pill with play / pause, a tappable progress line and the time; the song keeps playing very quietly underneath and comes back to normal volume when the recording ends or is paused. Tap the player again to replay. **Put your recording at `assets/media/voice.mp3`** (or change `voice.src` in `js/config.js` to e.g. `assets/media/voice.m4a`; any format browsers play works). Until the file exists the bar just says the recording isn't there yet. Discord gets a message the first time she plays it (`makeVoice` in `js/ui.js`; delete the `hook(...)` argument there to turn that off). Model: `assets/models/mp3_player.glb`, placed in `js/world.js` (search `mp3_player`); labels in `js/texts.js` -> `voiceMsg`; look: end of `css/style.css` ("VOICE MESSAGE").

Left out on purpose: Roblox character pictures, quiz/games.

## Credits
- Matcha Latte Cat (hand-painted) by NoodleBaguette, CC-BY 4.0: https://sketchfab.com/3d-models/matcha-latte-cat-hand-painted-27d8f85e90a54e32b29e0449dd9ff243
- Seal and Letter by Loïc (https://sketchfab.com/loichuet1), CC-BY 4.0: https://sketchfab.com/3d-models/seal-and-letter-eb9a88f1b5f9486c90de5da560ba1d87 (only the letter, wax seal and stamp are used; textures downscaled)
- Voxel Lily Bouquet generator by Lenda Almalki (lily_bouquet.py).
