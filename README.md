# kev-chat

A private chat page between Kev's Raspberry Pi (Shimmer OS → Messages) and one iPhone.

- Open it only from the pairing QR code on Kev's Pi. The secret key is in the link's `#` part,
  which never leaves the phone (it isn't sent to GitHub).
- Messages travel through the free [ntfy.sh](https://ntfy.sh) relay, scrambled on the device
  (HMAC-SHA256 keystream + HMAC tag, see `chatcrypto.js`), so the relay can't read them.
- **Requests tab**: Kev posts requests from the Pi, they show here as cards, and ticking one tells his Pi it's done.
  Kev's photo on the cards is sent from the Pi over the same scrambled link and kept only on the phone.
- Nothing about the conversation, the requests or Kev's photo is stored in this repository.
