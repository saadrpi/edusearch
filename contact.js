// Contact section and live chat.
// LIVE CHAT: create a free account at tawk.to, then paste the "propertyId/widgetId"
// from its embed code (https://embed.tawk.to/<propertyId>/<widgetId>) below.
// While it is empty, the chat panel sends messages by email instead.
const CONTACT = {
  email: ["saadzamanshaon", "gmail.com"].join("@"),
  tawk: "",
};

{
  const $ = s => document.querySelector(s);
  const $$ = s => document.querySelectorAll(s);
  const T = k => (I18N[document.documentElement.lang === "bn" ? "bn" : "en"] || I18N.en)[k];
  const mailto = (subject, body) => `mailto:${CONTACT.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  $$("[data-email]").forEach(a => { a.href = "mailto:" + CONTACT.email; a.textContent = CONTACT.email; });

  $("#ctCopy").addEventListener("click", async e => {
    const b = e.currentTarget;
    try { await navigator.clipboard.writeText(CONTACT.email); } catch { return; }
    b.textContent = T("ctCopied");
    setTimeout(() => { b.textContent = T("ctCopy"); }, 1800);
  });

  $("#ctForm").addEventListener("submit", e => {
    e.preventDefault();
    const f = e.currentTarget, topic = f.topic.selectedOptions[0].textContent, name = f.name.value.trim();
    location.href = mailto(`EduSearch: ${topic}`, f.msg.value.trim() + (name ? `\n\n— ${name}` : ""));
  });

  // Chat
  const box = $("#chatBox"), fab = $(".chatfab");
  let tawkReady = false;
  if (CONTACT.tawk) {
    window.Tawk_API = window.Tawk_API || {};
    window.Tawk_LoadStart = new Date();
    Tawk_API.onLoad = () => { tawkReady = true; fab.hidden = true; };
    const s = document.createElement("script");
    s.async = true; s.src = `https://embed.tawk.to/${CONTACT.tawk}`; s.charset = "UTF-8"; s.setAttribute("crossorigin", "*");
    document.head.appendChild(s);
  }
  const openChat = () => {
    if (tawkReady) { Tawk_API.maximize(); return; }
    box.hidden = false; fab.setAttribute("aria-expanded", "true");
    box.querySelector("textarea").focus();
  };
  const closeChat = () => { box.hidden = true; fab.setAttribute("aria-expanded", "false"); fab.focus(); };
  $$("[data-chat-open]").forEach(b => b.addEventListener("click", openChat));
  $("#chatClose").addEventListener("click", closeChat);
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !box.hidden) closeChat(); });
  $("#chatForm").addEventListener("submit", e => {
    e.preventDefault();
    location.href = mailto(T("chatSubj"), e.currentTarget.msg.value.trim());
  });
}
