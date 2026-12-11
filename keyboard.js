// The chat's own on-screen keyboard.
// No real text box is ever focused, so the iPhone's keyboard never opens and can't push the page around.
// Sized like the iPhone's: 42pt keys with 6pt gaps, 12pt between rows, the middle row tucked in by half a key,
// shift and delete either side of the bottom letters, then 123 · space · return, and a strip underneath
// with the emoji button and a hide button. Letters, numbers, symbols and emoji; shift, double-tap for caps lock,
// automatic capitals, double-space for a full stop, hold delete to repeat, hold space to move the cursor.
//
//   const kb = Keyboard({ sounds: Sounds });
//   const box = kb.field(div, { placeholder, maxLength, multiline, autocap: "sentences"|"words"|false,
//                               ret: "return"|"done", onInput(v), onReturn(field) -> true if handled });
//   box.value, box.focus(), box.blur(); kb.show(field), kb.hide(), kb.isOpen, kb.height, kb.onChange(open, h, field)
(function (root) {
  "use strict";
  const LETTERS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];
  const NUMS = ["1234567890", "-/:;()$&@\"", ".,?!'"];
  const SYMS = ["[]{}#%^*+=", "_\\|~<>€£¥•", ".,?!'"];
  const EMOJI = [
    ["Smileys & people", "😀", "😀 😃 😄 😁 😆 😅 😂 🤣 🥲 😊 😇 🙂 🙃 😉 😌 😍 🥰 😘 😗 😙 😚 😋 😛 😝 😜 🤪 🤨 🧐 🤓 😎 🥳 😏 😒 😞 😔 😟 😕 🙁 😣 😖 😫 😩 🥺 😢 😭 😤 😠 😡 🤯 😳 🥵 🥶 😱 😨 😰 😥 😓 🤗 🤔 🫡 🤭 🤫 🤥 😶 😐 😑 😬 🙄 😯 😦 😮 😲 🥱 😴 🤤 😪 😵 🤐 🥴 🤢 🤮 🤧 😷 🤒 🤕 🤑 🤠 😈 👻 💀 👽 🤖 🎃 😺 😸 😹 😻 😼 😽 🙀 😿 😾"],
    ["Hearts & hands", "❤️", "❤️ 🧡 💛 💚 💙 💜 🖤 🤍 🤎 💔 ❣️ 💕 💞 💓 💗 💖 💘 💝 ✨ ⭐ 🌟 💫 🔥 💯 👍 👎 👌 ✌️ 🤞 🤟 🤘 🤙 👈 👉 👆 👇 ☝️ 👋 🤚 ✋ 🖖 👏 🙌 🫶 👐 🤲 🙏 💪 🫂"],
    ["Animals & nature", "🦎", "🦎 🐍 🐢 🦖 🦕 🐊 🐸 🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐨 🐯 🦁 🐮 🐷 🐵 🐔 🐧 🐦 🐤 🦉 🦇 🐺 🐗 🐴 🦄 🐝 🐛 🦋 🐌 🐞 🐜 🦂 🐙 🦑 🦐 🦀 🐡 🐠 🐟 🐬 🐳 🦈 🌵 🌲 🌴 🌱 🌿 🍀 🍁 🍄 🌸 🌺 🌻 🌹 🌷 🌼 🌙 ☀️ ⛅ 🌧️ ❄️ 🌈"],
    ["Food & drink", "🍕", "🍕 🍔 🍟 🌭 🍿 🥓 🥚 🧇 🥞 🧀 🍗 🍖 🌮 🌯 🥪 🍜 🍝 🍣 🍱 🥟 🍤 🍙 🍚 🍦 🍩 🍪 🎂 🍰 🧁 🍫 🍬 🍭 🍓 🍒 🍑 🍉 🍇 🍌 🍎 🍋 🥑 ☕ 🧋 🥤 🍵"],
    ["Games & things", "🎮", "🎮 🕹️ 🎲 🃏 🎴 🎯 🎳 🏆 🥇 ⚽ 🏀 🏈 ⚾ 🎾 🏐 🎱 🏓 🎸 🎹 🎧 🎤 🎬 📺 📱 💻 📷 💡 📚 ✏️ 📝 📌 🎁 🎈 🎉 🎊 🪄 🔮 🧸 🛒 🚗 🚀 ✈️ 🏠 💤 💬 💭"],
    ["Symbols", "✅", "✅ ❌ ❓ ❗ ‼️ ⁉️ 💢 💥 💦 💨 🆗 🆒 🆕 🔜 ➕ ➖ ✖️ ➗ ♾️ 💲 🔴 🟠 🟡 🟢 🔵 🟣 ⚫ ⚪"],
  ];
  const IC = {
    shift: '<svg viewBox="0 0 24 24"><path d="M12 3.6 3.4 12.6h4.9v7h7.4v-7h4.9z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
    shiftOn: '<svg viewBox="0 0 24 24"><path d="M12 3.6 3.4 12.6h4.9v7h7.4v-7h4.9z" fill="currentColor" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
    lock: '<svg viewBox="0 0 24 24"><path d="M12 2.4 3.4 11.4h4.9v5.6h7.4v-5.6h4.9z" fill="currentColor" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><rect x="8.3" y="19.2" width="7.4" height="2.1" rx=".6" fill="currentColor"/></svg>',
    del: '<svg viewBox="0 0 26 24"><path d="M9 5h13a1.8 1.8 0 0 1 1.8 1.8v10.4A1.8 1.8 0 0 1 22 19H9l-7-7z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M12.7 9.1l5.8 5.8m0-5.8-5.8 5.8" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
    emoji: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="9.3"/><path d="M7.7 14.1c1 1.8 2.5 2.7 4.3 2.7s3.3-.9 4.3-2.7" stroke-linecap="round"/><circle cx="9" cy="9.6" r="1.15" fill="currentColor" stroke="none"/><circle cx="15" cy="9.6" r="1.15" fill="currentColor" stroke="none"/></svg>',
    hide: '<svg viewBox="0 0 28 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="2.2" width="22" height="13.4" rx="2.3"/><path d="M7.2 6.4h.8M11.1 6.4h.8M15.1 6.4h.8M19.1 6.4h.8M7.2 9.6h.8M11.1 9.6h.8M15.1 9.6h.8M19.1 9.6h.8M9.8 12.6h8.4"/><path d="M10.6 18.8 14 21.9l3.4-3.1"/></svg>',
  };
  const SVGNS = "http://www.w3.org/2000/svg";
  const SEG = typeof Intl !== "undefined" && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;
  const graphemes = (s) => (SEG ? Array.from(SEG.segment(s), (x) => x.segment) : Array.from(s));
  function prevLen(s, i) { if (i <= 0) return 0; const g = graphemes(s.slice(Math.max(0, i - 32), i)); return g.length ? g[g.length - 1].length : 1; }
  function nextLen(s, i) { if (i >= s.length) return 0; const g = graphemes(s.slice(i, i + 32)); return g.length ? g[0].length : 1; }
  const div = (cls) => { const e = document.createElement("div"); e.className = cls; return e; };
  const span = (cls) => { const e = document.createElement("span"); e.className = cls; return e; };
  const button = (cls) => { const e = document.createElement("button"); e.type = "button"; e.className = cls; e.tabIndex = -1; return e; };
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } },
  };

  // ---------- a text field drawn by the page (text, a blinking caret, a placeholder) ----------
  function Field(kb, el, o) {
    this.kb = kb; this.el = el; this.v = ""; this.c = 0;
    this.o = Object.assign({ placeholder: "", maxLength: 1000, multiline: false, autocap: "sentences", ret: "return" }, o || {});
    el.classList.add("kc-in"); if (this.o.multiline) el.classList.add("multi");
    el.setAttribute("role", "textbox"); el.setAttribute("aria-label", this.o.placeholder || "Text");
    if (this.o.multiline) el.setAttribute("aria-multiline", "true");
    el.textContent = "";
    this.a = span("kc-a"); this.k = span("kc-caret"); this.ph = span("kc-ph"); this.b = span("kc-b");
    this.ph.textContent = this.o.placeholder;
    el.append(this.a, this.k, this.ph, this.b);
    this.paint();
    let lp = null, sx = 0, sy = 0, moved = true;
    el.addEventListener("pointerdown", (e) => {
      e.preventDefault(); sx = e.clientX; sy = e.clientY; moved = false; clearTimeout(lp);
      lp = setTimeout(() => { lp = null; moved = true; kb.menu(this, sx, sy); }, 520);     // hold for Copy / Paste / Clear
    });
    el.addEventListener("pointermove", (e) => { if (!moved && Math.hypot(e.clientX - sx, e.clientY - sy) > 10) { moved = true; clearTimeout(lp); } });
    el.addEventListener("pointercancel", () => { moved = true; clearTimeout(lp); });
    el.addEventListener("pointerup", (e) => {
      clearTimeout(lp); if (moved) return; moved = true;
      this.c = this.hit(e.clientX, e.clientY);
      kb.show(this); this.paint(); this.solid(); kb.auto();
    });
  }
  Field.prototype = {
    get value() { return this.v; },
    set value(s) {
      this.v = String(s == null ? "" : s).slice(0, this.o.maxLength); this.c = this.v.length; this.paint();
      if (this.kb.current === this) this.kb.auto();
    },
    focus() { this.kb.show(this); },
    blur() { if (this.kb.current === this) this.kb.hide(); },
    paint() {
      const v = this.v;
      this.a.textContent = v.slice(0, this.c); this.b.textContent = v.slice(this.c);
      this.ph.hidden = !!v; this.el.classList.toggle("kc-empty", !v);
      if (this.kb.current === this && this.kb.isOpen) this.reveal();
    },
    reveal() {                                       // keep the caret in view
      const el = this.el, k = this.k;
      if (this.o.multiline) {
        const top = k.offsetTop, bot = top + k.offsetHeight;
        if (top - 6 < el.scrollTop) el.scrollTop = top - 6;
        else if (bot + 6 > el.scrollTop + el.clientHeight) el.scrollTop = bot + 6 - el.clientHeight;
      } else {
        const x = k.offsetLeft;
        if (x - 14 < el.scrollLeft) el.scrollLeft = Math.max(0, x - 40);
        else if (x + 14 > el.scrollLeft + el.clientWidth) el.scrollLeft = x + 14 - el.clientWidth;
      }
    },
    solid() { this.k.classList.add("solid"); clearTimeout(this.st); this.st = setTimeout(() => this.k.classList.remove("solid"), 650); },
    changed() { this.paint(); this.solid(); if (this.o.onInput) this.o.onInput(this.v); },
    insert(t) {
      if (!this.o.multiline) t = t.replace(/[\r\n]+/g, " ");
      const room = this.o.maxLength - this.v.length;
      if (t.length > room) { let fit = ""; for (const g of graphemes(t)) { if (fit.length + g.length > room) break; fit += g; } t = fit; }
      if (!t) return false;
      this.v = this.v.slice(0, this.c) + t + this.v.slice(this.c); this.c += t.length; this.changed(); return true;
    },
    back(word) {
      if (!this.c) return false;
      let n = prevLen(this.v, this.c);
      if (word) { const s = this.v.slice(0, this.c), m = s.match(/\S+\s*$/) || s.match(/\s+$/); if (m) n = m[0].length; }
      this.v = this.v.slice(0, this.c - n) + this.v.slice(this.c); this.c -= n; this.changed(); return true;
    },
    move(d) {
      while (d < 0 && this.c > 0) { this.c -= prevLen(this.v, this.c); d++; }
      while (d > 0 && this.c < this.v.length) { this.c += nextLen(this.v, this.c); d--; }
      this.paint(); this.solid();
    },
    hit(x, y) {                                      // where in the text a tap landed
      const r = document.createRange(); let best = this.v.length, bd = Infinity;
      for (const [node, base] of [[this.a.firstChild, 0], [this.b.firstChild, this.c]]) {
        if (!node) continue;
        for (let i = 0; i < node.length; i++) {
          r.setStart(node, i); r.setEnd(node, i + 1);
          const q = r.getBoundingClientRect();
          if (!q.width && !q.height) continue;
          const dy = y < q.top ? q.top - y : y > q.bottom ? y - q.bottom : 0;
          if (node.data[i] === "\n") { const d = dy * 4000 + Math.max(0, q.left - x); if (d < bd) { bd = d; best = base + i; } continue; }
          const mid = (q.left + q.right) / 2, d = dy * 4000 + Math.abs(x - mid);
          if (d < bd) { bd = d; best = base + (x < mid ? i : i + 1); }
        }
      }
      let p = 0;                                     // never land inside an emoji
      for (const g of graphemes(this.v)) { if (best > p && best < p + g.length) return p; p += g.length; if (p > best) break; }
      return best;
    },
  };

  // ---------- the keyboard ----------
  root.Keyboard = function (opt) {
    opt = opt || {};
    const S = opt.sounds || null;
    const el = div("kb"), keysEl = div("kb-keys"), strip = div("kb-strip");
    el.setAttribute("aria-hidden", "true");
    const leftB = button("kb-sb kb-left"), hideB = button("kb-sb kb-right");
    hideB.innerHTML = IC.hide; hideB.setAttribute("aria-label", "Hide keyboard");
    strip.append(leftB, hideB);
    const pop = document.createElementNS(SVGNS, "svg"); pop.setAttribute("class", "kb-pop");
    const popPath = document.createElementNS(SVGNS, "path"), popText = document.createElementNS(SVGNS, "text");
    popText.setAttribute("text-anchor", "middle"); pop.append(popPath, popText);
    el.append(keysEl, strip, pop);
    const menuEl = div("kb-menu"); menuEl.hidden = true;
    document.body.append(el, menuEl);

    let page = "abc", shift = "off", lastShift = 0, field = null, isOpen = false, keys = [], lastSpace = 0, builtW = 0;
    let W = 0, X0 = 0, LW = 0, KH = 42, G = 6, RG = 12, M = 3, TOP = 8, BOT = 4, kw = 33, H = 0;
    const active = new Map();

    const cased = (ch) => (page === "abc" && shift !== "off" ? ch.toUpperCase() : ch);
    function sound(kind) { if (S && S.key) S.key(kind); }
    const kindSound = (k) => (k.kind === "char" ? "char" : k.kind === "del" ? "del" : "mod");

    // ----- layout (the iPhone's proportions, scaled to the screen width)
    function rowsFor(p) {
      const ch = (s) => s.split("").map((c) => ({ kind: "char", ch: c }));
      const bottom = (label, to) => [{ kind: "page", to, label }, { kind: "space" }, { kind: "ret" }];
      if (p === "abc") return [ch(LETTERS[0]), ch(LETTERS[1]), [{ kind: "shift" }, ...ch(LETTERS[2]), { kind: "del" }], bottom("123", "123")];
      const set = p === "123" ? NUMS : SYMS;
      return [ch(set[0]), ch(set[1]), [p === "123" ? { kind: "page", to: "sym", label: "#+=" } : { kind: "page", to: "123", label: "123" }, ...ch(set[2]), { kind: "del" }], bottom("ABC", "abc")];
    }
    function addKey(k, x, y, w) {
      k.x = x; k.y = y; k.w = w; k.h = KH;
      const e = div("kb-k " + (k.kind === "char" ? "ch" : k.kind === "space" ? "space" : "mod " + k.kind));
      e.style.cssText = "left:" + x + "px;top:" + y + "px;width:" + w + "px;height:" + KH + "px";
      if (k.kind === "char") e.setAttribute("aria-label", k.ch);
      k.el = e; keysEl.appendChild(e); keys.push(k); paintKey(k);
    }
    function paintKey(k) {
      const e = k.el;
      if (k.kind === "char") e.textContent = cased(k.ch);
      else if (k.kind === "shift") { e.innerHTML = shift === "lock" ? IC.lock : shift === "on" ? IC.shiftOn : IC.shift; e.classList.toggle("on", shift !== "off"); e.setAttribute("aria-label", "Shift"); }
      else if (k.kind === "del") { e.innerHTML = IC.del; e.setAttribute("aria-label", "Delete"); }
      else if (k.kind === "page") e.textContent = k.label;
      else if (k.kind === "space") e.textContent = "space";
      else if (k.kind === "ret") { const r = field ? field.o.ret : "return"; e.textContent = r; e.classList.toggle("accent", r !== "return"); }
    }
    function build() {
      W = el.clientWidth || window.innerWidth; builtW = W;
      LW = Math.min(W, 560); X0 = (W - LW) / 2;
      const land = window.innerHeight < 500 && W > window.innerHeight;
      KH = land ? 33 : LW < 360 ? 39 : 42; RG = land ? 7 : LW < 360 ? 11 : 12; TOP = land ? 5 : 8; BOT = 4; G = 6; M = 3;
      kw = (LW - 2 * M - 9 * G) / 10;
      H = TOP + 4 * KH + 3 * RG + BOT;
      keysEl.textContent = ""; keys = []; hidePop();
      keysEl.style.height = H + "px";
      el.classList.toggle("emoji", page === "emoji");
      if (page === "emoji") buildEmoji();
      else {
        const P = kw + G, y = (r) => TOP + r * (KH + RG), rows = rowsFor(page);
        rows[0].forEach((k, i) => addKey(k, X0 + M + i * P, y(0), kw));
        const in1 = rows[1].length === 9 ? P / 2 : 0;
        rows[1].forEach((k, i) => addKey(k, X0 + M + in1 + i * P, y(1), kw));
        const sw = Math.round(kw * 1.28), mid = rows[2].slice(1, -1), span = 7 * kw + 6 * G;
        addKey(rows[2][0], X0 + M, y(2), sw);
        const w2 = mid.length === 7 ? kw : (span - (mid.length - 1) * G) / mid.length;
        mid.forEach((k, i) => addKey(k, X0 + M + 1.5 * P + i * (w2 + G), y(2), w2));
        addKey(rows[2][rows[2].length - 1], X0 + LW - M - sw, y(2), sw);
        const bw = Math.round(kw * 2.65);
        addKey(rows[3][0], X0 + M, y(3), bw);
        addKey(rows[3][1], X0 + M + bw + G, y(3), LW - 2 * M - 2 * bw - 2 * G);
        addKey(rows[3][2], X0 + LW - M - bw, y(3), bw);
      }
      leftB.innerHTML = page === "emoji" ? '<span class="kb-abc">ABC</span>' : IC.emoji;
      leftB.setAttribute("aria-label", page === "emoji" ? "Letters" : "Emoji");
    }
    function relabel() { for (const k of keys) if (k.kind === "char" || k.kind === "shift" || k.kind === "ret") paintKey(k); }
    function setPage(p) { page = p; build(); auto(); }

    // ----- emoji: a sideways-scrolling grid with a row of section buttons, like the iPhone's
    function buildEmoji() {
      const box = div("kb-emo"), sc = div("kb-emo-sc"), bar = div("kb-emo-bar");
      const recent = store.get("kc_emoji_recent", []);
      const sets = (recent.length ? [["Frequently used", "🕘", recent]] : []).concat(EMOJI.map(([n, icon, s]) => [n, icon, s.split(" ")]));
      const cats = [];
      sets.forEach(([name, icon, list]) => {
        const sec = div("kb-emo-sec"), lab = div("kb-emo-lab"), grid = div("kb-emo-grid");
        lab.textContent = name;
        for (const em of list) { const b = button("kb-em"); b.textContent = em; grid.appendChild(b); }
        sec.append(lab, grid); sc.appendChild(sec);
        const cb = button("kb-cat"); cb.textContent = icon; cb.setAttribute("aria-label", name);
        cb.addEventListener("click", () => { sc.scrollTo({ left: sec.offsetLeft, behavior: "smooth" }); });
        bar.appendChild(cb); cats.push([sec, cb]);
      });
      const del = button("kb-cat kb-edel"); del.innerHTML = IC.del; del.setAttribute("aria-label", "Delete");
      holdDelete(del);
      bar.appendChild(del);
      sc.addEventListener("click", (e) => {
        const b = e.target.closest(".kb-em"); if (!b || !field) return;
        field.insert(b.textContent); sound("char"); lastSpace = 0; remember(b.textContent); auto();
      });
      const mark = () => {
        let on = cats[0];
        for (const c of cats) if (c[0].offsetLeft - 8 <= sc.scrollLeft) on = c;
        cats.forEach((c) => c[1].classList.toggle("on", c === on));
      };
      sc.addEventListener("scroll", mark, { passive: true });
      box.append(sc, bar); keysEl.appendChild(box); mark();
    }
    function remember(em) {
      const r = store.get("kc_emoji_recent", []).filter((x) => x !== em); r.unshift(em); store.set("kc_emoji_recent", r.slice(0, 24));
    }
    function holdDelete(btnEl) {
      let t = null, n = 0;
      const stop = () => { clearTimeout(t); t = null; btnEl.classList.remove("down"); };
      btnEl.addEventListener("pointerdown", (e) => {
        e.preventDefault(); stop(); n = 0; btnEl.classList.add("down"); sound("del"); doDelete(false);
        const tick = () => { n++; doDelete(n > 14); sound("del"); t = setTimeout(tick, n > 14 ? 230 : 90); };
        t = setTimeout(tick, 470);
      });
      ["pointerup", "pointercancel", "pointerleave"].forEach((ev) => btnEl.addEventListener(ev, stop));
    }

    // ----- the balloon that pops up over a pressed letter
    function showPop(k) {
      if (!k || k.kind !== "char") { hidePop(); return; }
      const e = Math.round(kw * 0.3), r = 5, R = 9;
      let eL = e, eR = e;
      if (k.x - eL < X0 + 1) { eR += eL; eL = 0; } else if (k.x + k.w + eR > X0 + LW - 1) { eL += eR; eR = 0; }
      const x0 = k.x, x1 = k.x + k.w, kt = k.y, kb = k.y + k.h, top = kt - 60, side = kt - 10, L = x0 - eL, Rx = x1 + eR;
      popPath.setAttribute("d",
        "M" + (x0 + r) + "," + kb + " Q" + x0 + "," + kb + " " + x0 + "," + (kb - r) + " L" + x0 + "," + (kt + 6) +
        " C" + x0 + "," + (kt - 2) + " " + L + "," + (kt - 2) + " " + L + "," + side + " L" + L + "," + (top + R) +
        " Q" + L + "," + top + " " + (L + R) + "," + top + " L" + (Rx - R) + "," + top + " Q" + Rx + "," + top + " " + Rx + "," + (top + R) +
        " L" + Rx + "," + side + " C" + Rx + "," + (kt - 2) + " " + x1 + "," + (kt - 2) + " " + x1 + "," + (kt + 6) +
        " L" + x1 + "," + (kb - r) + " Q" + x1 + "," + kb + " " + (x1 - r) + "," + kb + " Z");
      popText.setAttribute("x", (L + Rx) / 2); popText.setAttribute("y", top + 38);
      popText.textContent = cased(k.ch);
      pop.style.display = "block";
    }
    function hidePop() { pop.style.display = "none"; }
    function refreshPop() {
      hidePop();
      for (const a of active.values()) if (!a.done && !a.track && a.key && a.key.kind === "char") showPop(a.key);
    }

    // ----- typing
    function auto() {
      if (shift !== "lock") {
        const mode = field && field.o.autocap;
        let cap = false;
        if (mode) {
          const s = field.v.slice(0, field.c);
          cap = mode === "words" ? s === "" || /\s$/.test(s) : s.trim() === "" || /[.!?]["')\]]?\s+$/.test(s) || /\n\s*$/.test(s);
        }
        shift = cap ? "on" : "off";
      }
      relabel();
    }
    function tapShift() {
      const t = Date.now();
      if (shift === "lock") shift = "off";
      else if (t - lastShift < 330) shift = "lock";
      else shift = shift === "on" ? "off" : "on";
      lastShift = t; relabel();
    }
    function doDelete(word) { if (field && field.back(word)) { lastSpace = 0; auto(); } }
    function commit(k) {
      if (!field || !k) return;
      if (k.kind === "char") {
        const c = cased(k.ch);
        field.insert(c); lastSpace = 0;
        if (shift === "on") shift = "off";
        if (page !== "abc" && c === "'") { setPage("abc"); return; }
        auto();
      } else if (k.kind === "space") {
        const t = Date.now(), v = field.v, c = field.c;
        if (t - lastSpace < 700 && c >= 2 && v[c - 1] === " " && /[\p{L}\p{N}]/u.test(v[c - 2])) { field.back(false); field.insert(". "); lastSpace = 0; }
        else { field.insert(" "); lastSpace = t; }
        if (page !== "abc") { setPage("abc"); return; }
        auto();
      } else if (k.kind === "ret") {
        lastSpace = 0;
        if (field.o.onReturn && field.o.onReturn(field) === true) return;
        if (field.o.multiline) field.insert("\n");
        auto();
      }
    }

    // ----- touches on the keys (keys go in when you lift your finger, like the iPhone; slide to change key)
    function local(e) { const r = keysEl.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
    function keyAt(x, y) {
      let best = null, bd = Infinity;
      for (const k of keys) {
        const dx = Math.max(k.x - x, 0, x - k.x - k.w), dy = Math.max(k.y - y, 0, y - k.y - k.h), d = dx * dx + dy * dy * 1.2;
        if (d < bd) { bd = d; best = k; }
      }
      return best;
    }
    function pressLook(k, on) { if (k && k.el && k.kind !== "char") k.el.classList.toggle("down", on); }
    keysEl.addEventListener("pointerdown", (e) => {
      if (page === "emoji" || !isOpen) return;
      e.preventDefault(); menuHide();
      try { keysEl.setPointerCapture(e.pointerId); } catch (x) { }
      for (const a of active.values())                   // fast typing: a second finger lands, the first key goes in
        if (!a.done && !a.track && a.key && (a.key.kind === "char" || a.key.kind === "space" || a.key.kind === "ret")) {
          a.done = true; clearTimeout(a.tp); pressLook(a.key, false); commit(a.key);
        }
      const [x, y] = local(e), k = keyAt(x, y); if (!k) return;
      const a = { key: k, x, y, done: false };
      active.set(e.pointerId, a);
      sound(kindSound(k));
      if (k.kind === "char") showPop(k);
      else if (k.kind === "shift") { a.done = true; pressLook(k, true); tapShift(); }
      else if (k.kind === "del") {
        a.done = true; pressLook(k, true); doDelete(false); a.n = 0;
        const tick = () => { if (active.get(e.pointerId) !== a) return; a.n++; doDelete(a.n > 14); sound("del"); a.rep = setTimeout(tick, a.n > 14 ? 230 : 90); };
        a.rep = setTimeout(tick, 470);
      } else if (k.kind === "page") {                    // switch now; slide onto a key and let go to type it and come back
        a.slideFrom = page; setPage(k.to); a.key = keyAt(x, y); pressLook(a.key, true); a.slide = true;
      } else if (k.kind === "space") {
        pressLook(k, true);
        a.tp = setTimeout(() => { if (active.get(e.pointerId) === a && !a.done) { a.track = true; a.tx = a.x; el.classList.add("track"); hidePop(); } }, 420);
      } else pressLook(k, true);
      if (k.kind !== "char") refreshPop();
    });
    keysEl.addEventListener("pointermove", (e) => {
      const a = active.get(e.pointerId); if (!a || a.done) return;
      const [x, y] = local(e); a.x = x; a.y = y;
      if (a.track) {                                     // hold space: the keys go blank and the bar moves the cursor
        const st = Math.trunc((x - a.tx) / 9);
        if (st && field) { a.tx += st * 9; field.move(st); auto(); }
        return;
      }
      const k = keyAt(x, y); if (k === a.key) return;
      pressLook(a.key, false); clearTimeout(a.tp);
      a.key = k && (k.kind === "char" || k.kind === "space" || k.kind === "ret" || (a.slide && k.kind === "page")) ? k : null;
      if (a.key && a.key.kind !== "char") pressLook(a.key, true);
      refreshPop();
    });
    function end(e, cancel) {
      const a = active.get(e.pointerId); if (!a) return;
      active.delete(e.pointerId); clearTimeout(a.rep); clearTimeout(a.tp);
      pressLook(a.key, false);
      if (a.track) { el.classList.remove("track"); refreshPop(); return; }
      if (cancel || a.done || !a.key) { refreshPop(); return; }
      const k = a.key;
      if (a.slide) { if (k.kind === "char" || k.kind === "space") { commit(k); if (page !== a.slideFrom) setPage(a.slideFrom); } refreshPop(); return; }
      commit(k); refreshPop();
    }
    keysEl.addEventListener("pointerup", (e) => end(e, false));
    keysEl.addEventListener("pointercancel", (e) => end(e, true));
    leftB.addEventListener("pointerdown", (e) => { e.preventDefault(); sound("mod"); setPage(page === "emoji" ? "abc" : "emoji"); });
    hideB.addEventListener("pointerdown", (e) => { e.preventDefault(); sound("mod"); hide(); });
    el.addEventListener("contextmenu", (e) => e.preventDefault());

    // ----- hold a field for Copy / Paste / Clear
    function menu(f, x) {
      menuEl.textContent = "";
      const items = [];
      if (f.v) items.push(["Copy", () => { try { navigator.clipboard.writeText(f.v); } catch (e) { } }]);
      items.push(["Paste", () => {
        try {
          navigator.clipboard.readText().then((t) => { if (!t) return; if (!isOpen || field !== f) show(f); f.insert(t); lastSpace = 0; auto(); }).catch(() => { });
        } catch (e) { }
      }]);
      if (f.v) items.push(["Clear", () => { f.value = ""; if (f.o.onInput) f.o.onInput(""); }]);
      for (const [label, fn] of items) {
        const b = button("kb-mi"); b.textContent = label;
        b.addEventListener("click", (e) => { e.stopPropagation(); menuHide(); fn(); });
        menuEl.appendChild(b);
      }
      menuEl.hidden = false;
      const r = f.el.getBoundingClientRect(), mw = menuEl.offsetWidth, mh = menuEl.offsetHeight;
      menuEl.style.left = Math.max(8, Math.min(window.innerWidth - mw - 8, x - mw / 2)) + "px";
      menuEl.style.top = Math.max(8, r.top - mh - 10) + "px";
    }
    function menuHide() { menuEl.hidden = true; }
    document.addEventListener("pointerdown", (e) => { if (!menuEl.hidden && !menuEl.contains(e.target)) menuHide(); }, true);

    // ----- opening and closing
    function fire() { if (api.onChange) api.onChange(isOpen, isOpen ? el.offsetHeight : 0, field); }
    function show(f) {
      menuHide();
      if (field && field !== f) field.el.classList.remove("focus");
      const fresh = field !== f || !isOpen;
      field = f; f.el.classList.add("focus");
      if (fresh) { page = "abc"; shift = "off"; build(); auto(); }
      if (!isOpen) { isOpen = true; el.classList.add("open"); el.setAttribute("aria-hidden", "false"); fire(); }
      f.paint();
    }
    function hide() {
      menuHide();
      if (!isOpen) return;
      isOpen = false; el.classList.remove("open", "track"); el.setAttribute("aria-hidden", "true");
      for (const a of active.values()) { clearTimeout(a.rep); clearTimeout(a.tp); pressLook(a.key, false); }
      active.clear(); hidePop();
      if (field) field.el.classList.remove("focus");
      fire();
    }
    window.addEventListener("resize", () => {
      const w = el.clientWidth || window.innerWidth;
      if (Math.abs(w - builtW) > 1) { build(); relabel(); if (isOpen) fire(); }
    });
    // a hardware keyboard (or a computer) still works
    document.addEventListener("keydown", (e) => {
      if (!isOpen || !field || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Backspace") doDelete(false);
      else if (e.key === "Enter") commit({ kind: "ret" });
      else if (e.key === "ArrowLeft") { field.move(-1); auto(); }
      else if (e.key === "ArrowRight") { field.move(1); auto(); }
      else if (e.key === "Escape") hide();
      else if (e.key && Array.from(e.key).length === 1) { field.insert(e.key); lastSpace = 0; if (shift === "on") shift = "off"; auto(); }
      else return;
      e.preventDefault();
    });
    document.addEventListener("paste", (e) => {
      if (!isOpen || !field) return;
      const t = e.clipboardData && e.clipboardData.getData("text/plain");
      if (t) { field.insert(t); auto(); e.preventDefault(); }
    });

    build();
    const api = {
      field: (elm, o) => new Field(api, elm, o),
      show, hide, auto, menu,
      get isOpen() { return isOpen; },
      get height() { return isOpen ? el.offsetHeight : 0; },
      get page() { return page; },
      get shift() { return shift; },
      el, onChange: opt.onChange || null,
    };
    Object.defineProperty(api, "current", { get: () => field });
    return api;
  };
})(typeof window !== "undefined" ? window : globalThis);
