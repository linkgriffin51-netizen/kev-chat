// Little sounds for the chat, made on the spot with Web Audio (no sound files):
//   tab(i)    a soft, satisfying click when you switch tabs (each tab a touch higher)
//   send()    a bubble forming and rising as your message goes
//   receive() two quick bubbles when Kev's message arrives
//   key(kind) the keyboard's tick: "char" for letters, "del" a touch deeper, "mod" for shift/space/return
// iPhone rules: sound can only start after a tap in the page, and the ring/silent switch mutes it.
(function (root) {
  "use strict";
  let ctx = null, master = null, noise = null, enabled = true, keys = true, woke = false, lastReceive = 0;

  function context() {
    if (ctx) return ctx;
    const AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return null;
    try { if (navigator.audioSession) navigator.audioSession.type = "ambient"; } catch (e) { }   // mix with music, obey silent mode
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.85;
    const soft = ctx.createBiquadFilter(); soft.type = "lowpass"; soft.frequency.value = 7000;
    master.connect(soft); soft.connect(ctx.destination);
    return ctx;
  }
  function unlock() {                                   // the first tap wakes the audio up
    const c = context(); if (!c) return;
    if (c.state === "running" && woke) return;
    woke = true;
    if (c.state !== "running") c.resume().catch(() => { });
    const b = c.createBuffer(1, 1, 22050), s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0);
  }
  if (typeof document !== "undefined")
    ["pointerdown", "touchend", "keydown"].forEach((ev) => document.addEventListener(ev, unlock, { capture: true, passive: true }));

  function noiseBuffer(c) {
    if (noise && noise.sampleRate === c.sampleRate) return noise;
    const n = Math.floor(c.sampleRate * 0.03), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    let seed = 7;
    for (let i = 0; i < n; i++) { seed = (seed * 16807) % 2147483647; d[i] = seed / 1073741823.5 - 1; }
    return (noise = b);
  }
  function env(g, t, peak, attack, decay) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  }

  // A soft key click: a crisp tick on top, a little wooden "thock" underneath.
  function click(c, out, t, pitch) {
    const n = c.createBufferSource(); n.buffer = noiseBuffer(c);
    const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 3600 * pitch; bp.Q.value = 1.4;
    const gn = c.createGain(); env(gn, t, 0.5, 0.0008, 0.012);
    n.connect(bp); bp.connect(gn); gn.connect(out); n.start(t); n.stop(t + 0.03);
    const o = c.createOscillator(); o.type = "triangle";
    o.frequency.setValueAtTime(1500 * pitch, t); o.frequency.exponentialRampToValueAtTime(820 * pitch, t + 0.02);
    const go = c.createGain(); env(go, t, 0.16, 0.001, 0.028);
    o.connect(go); go.connect(out); o.start(t); o.stop(t + 0.05);
    const b = c.createOscillator(); b.type = "sine";
    b.frequency.setValueAtTime(240 * pitch, t); b.frequency.exponentialRampToValueAtTime(150 * pitch, t + 0.035);
    const gb = c.createGain(); env(gb, t, 0.42, 0.002, 0.045);
    b.connect(gb); gb.connect(out); b.start(t); b.stop(t + 0.07);
  }

  // A bubble: a round tone whose pitch rises quickly as it forms and lifts away.
  function bubble(c, out, t, f0, f1, dur, peak) {
    const o = c.createOscillator(); o.type = "sine";
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.85);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.012);
    g.gain.exponentialRampToValueAtTime(peak * 0.5, t + dur * 0.45);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const h = c.createOscillator(); h.type = "sine";                     // a faint overtone for the glassy edge
    h.frequency.setValueAtTime(f0 * 2.02, t);
    h.frequency.exponentialRampToValueAtTime(f1 * 2.02, t + dur * 0.85);
    const gh = c.createGain(); env(gh, t, peak * 0.12, 0.01, dur * 0.7);
    const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 3200;
    o.connect(g); h.connect(gh); g.connect(lp); gh.connect(lp); lp.connect(out);
    o.start(t); h.start(t); o.stop(t + dur + 0.02); h.stop(t + dur + 0.02);
  }

  // A keyboard tick: the same click, quieter and shorter, so a run of typing stays pleasant.
  function tick(c, out, t, pitch, vol) { const g = c.createGain(); g.gain.value = vol; g.connect(out); click(c, g, t, pitch); }

  const play = {
    tab(c, out, t, i) { click(c, out, t, 1 + 0.07 * (i || 0)); },
    send(c, out, t) { bubble(c, out, t, 360, 1120, 0.17, 0.62); },
    receive(c, out, t) { bubble(c, out, t, 280, 760, 0.13, 0.5); bubble(c, out, t + 0.085, 430, 1260, 0.14, 0.42); },
    key(c, out, t, kind) { tick(c, out, t, kind === "del" ? 0.82 : kind === "mod" ? 1.16 : 1.32, kind === "mod" ? 0.42 : 0.36); },
  };
  function now(kind, arg) {
    if (!enabled) return;
    const c = context(); if (!c || c.state !== "running") return;
    try { play[kind](c, master, c.currentTime + 0.005, arg); } catch (e) { }
  }

  root.Sounds = {
    tab: (i) => now("tab", i),
    send: () => now("send"),
    receive: () => { const t = Date.now(); if (t - lastReceive < 400) return; lastReceive = t; now("receive"); },
    key: (kind) => { if (keys) now("key", kind); },
    set keys(v) { keys = !!v; }, get keys() { return keys; },
    set enabled(v) { enabled = !!v; }, get enabled() { return enabled; },
    play,                                                // (for rendering previews)
  };
})(typeof window !== "undefined" ? window : globalThis);
