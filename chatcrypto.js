// The phone's half of the private link: identical to msg_crypto.py on Kev's Pi.
(function (G) {
  const enc = new TextEncoder(), dec = new TextDecoder();
  const subtle = G.crypto.subtle;
  function cat(...a) { let n = 0; for (const x of a) n += x.length; const o = new Uint8Array(n); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; }
  function b64u(b) { let s = ""; for (const x of b) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function unb64u(s) { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; const bin = atob(s); return Uint8Array.from(bin, c => c.charCodeAt(0)); }
  function b32(b, n) {
    const A = "abcdefghijklmnopqrstuvwxyz234567"; let bits = 0, val = 0, out = "";
    for (const x of b) { val = (val << 8) | x; bits += 8; while (bits >= 5) { out += A[(val >>> (bits - 5)) & 31]; bits -= 5; } }
    if (bits > 0) out += A[(val << (5 - bits)) & 31];
    return out.slice(0, n);
  }
  const keyCache = new Map();
  async function hk(raw) {
    const id = b64u(raw); if (keyCache.has(id)) return keyCache.get(id);
    const k = await subtle.importKey("raw", raw, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    keyCache.set(id, k); return k;
  }
  async function hmac(raw, data) { return new Uint8Array(await subtle.sign("HMAC", await hk(raw), data)); }
  async function mac(key, label, data) { return hmac(key, cat(enc.encode(label), data || new Uint8Array())); }
  async function topics(key) { return ["kevchat-" + b32(await mac(key, "topic"), 26), "kevalert-" + b32(await mac(key, "alert"), 26)]; }
  async function keystream(ek, nonce, n) {
    const parts = []; let got = 0;
    for (let i = 0; got < n; i++) { const c = new Uint8Array(4); new DataView(c.buffer).setUint32(0, i); const blk = await hmac(ek, cat(nonce, c)); parts.push(blk); got += blk.length; }
    return cat(...parts).slice(0, n);
  }
  async function seal(key, obj) {
    const pt = enc.encode(JSON.stringify(obj)); const nonce = G.crypto.getRandomValues(new Uint8Array(16));
    const ek = await mac(key, "enc"), mk = await mac(key, "mac");
    const ks = await keystream(ek, nonce, pt.length); const ct = pt.map((x, i) => x ^ ks[i]);
    const tag = (await hmac(mk, cat(nonce, ct))).slice(0, 16);
    return "s1." + b64u(cat(nonce, ct, tag));
  }
  async function unseal(key, text) {
    if (typeof text !== "string" || !text.startsWith("s1.")) return null;
    let raw; try { raw = unb64u(text.slice(3)); } catch (e) { return null; }
    if (raw.length < 33) return null;
    const nonce = raw.slice(0, 16), ct = raw.slice(16, raw.length - 16), tag = raw.slice(raw.length - 16);
    const ek = await mac(key, "enc"), mk = await mac(key, "mac");
    const want = (await hmac(mk, cat(nonce, ct))).slice(0, 16);
    let diff = 0; for (let i = 0; i < 16; i++) diff |= want[i] ^ tag[i]; if (diff) return null;
    const ks = await keystream(ek, nonce, ct.length);
    try { const o = JSON.parse(dec.decode(ct.map((x, i) => x ^ ks[i]))); return o && typeof o === "object" ? o : null; } catch (e) { return null; }
  }
  G.KC = { b64u, unb64u, topics, seal, unseal };
})(globalThis);
