// Kev chat's background worker: shows the notifications Kev's Pi pushes, and opens the right tab when one is tapped.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.title || "Kev", {
    body: d.body || "Sent you a message", tag: d.tag || "kev-chat", renotify: true,
    icon: "icon-192.png", badge: "icon-192.png", data: { open: d.tag === "kev-request" ? "requests" : d.tag === "kev-pool" ? "games" : "chat" },
  }));
});
self.addEventListener("notificationclick", (e) => {          // a request opens the Requests tab, a message the chat
  e.notification.close();
  const open = (e.notification.data && e.notification.data.open) || "chat";
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
    for (const c of list) { if ("focus" in c) { c.postMessage({ open }); return c.focus(); } }
    return self.clients.openWindow("./#open=" + open);
  }));
});
