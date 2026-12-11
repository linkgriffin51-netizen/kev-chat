# kev-chat

A private chat page between Kev's Raspberry Pi (Shimmer OS → Messages) and one iPhone.

- Open it only from the pairing QR code on Kev's Pi. The secret key is in the link's `#` part,
  which never leaves the phone (it isn't sent to GitHub).
- Messages travel through the free [ntfy.sh](https://ntfy.sh) relay, scrambled on the device
  (HMAC-SHA256 keystream + HMAC tag, see `chatcrypto.js`), so the relay can't read them.
- **Requests tab**: Kev posts requests from the Pi, they show here as cards, and ticking one tells his Pi it's done.
  Kev's photo on the cards is sent from the Pi over the same scrambled link and kept only on the phone.
- **Games tab**: 8-ball pool with Kev, a shot at a time (like the iMessage game apps). `pool.js` holds the
  table physics and rules, a line-for-line twin of `pool_engine.py` on the Pi; each move travels scrambled like
  everything else, with the shot and its result, and the other side replays it.
- **Sounds** (`sounds.js`): a soft click when you switch tabs, and a rising bubble when a message goes or
  arrives, all made on the spot with Web Audio. "Sounds: on/off" is in the bell sheet. The iPhone's silent
  switch mutes them, and they start after your first tap in the app (an iPhone rule).
- **Its own keyboard** (`keyboard.js`): typing uses an on-page keyboard laid out like the iPhone's (same key sizes and
  rows, letters / 123 / #+= / emoji, shift and caps lock, automatic capitals, double-space full stop, hold delete,
  hold space to move the cursor, hold the text box for Copy / Paste / Clear), in the chat's colours. The iPhone's keyboard
  never opens, so the page stays pinned to the screen. "Keyboard clicks: on/off" is in the bell sheet.
- Nothing about the conversation, the requests, the games or Kev's photo is stored in this repository.
