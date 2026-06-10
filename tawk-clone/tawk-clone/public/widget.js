// ============================================================
//  widget.js  —  Embeddable chat widget
//  Visitor ki website par ek hi line se lagta hai:
//  <script src="http://localhost:3000/widget.js"></script>
//  Yeh khud chat bubble + window bana leta hai.
// ============================================================
(function () {
  // ---- Socket.io client load karein (CDN se) ----
  function loadSocketIO(cb) {
    if (window.io) return cb();
    var s = document.createElement("script");
    s.src = "https://cdn.socket.io/4.7.5/socket.io.min.js";
    s.onload = cb;
    document.head.appendChild(s);
  }

  // ---- Visitor ki permanent ID (browser mein save) ----
  var visitorId = localStorage.getItem("chat_visitor_id");
  if (!visitorId) {
    visitorId = "v_" + Math.random().toString(36).slice(2) + Date.now().toString(36);
    localStorage.setItem("chat_visitor_id", visitorId);
  }

  var SERVER = "http://localhost:3000"; // production: apna domain

  // ---- Styles inject karein ----
  var css = `
    #cw-bubble{position:fixed;bottom:24px;right:24px;width:60px;height:60px;border-radius:50%;
      background:#1f6feb;color:#fff;display:flex;align-items:center;justify-content:center;
      cursor:pointer;box-shadow:0 6px 24px rgba(0,0,0,.25);z-index:99998;transition:transform .15s}
    #cw-bubble:hover{transform:scale(1.06)}
    #cw-bubble svg{width:28px;height:28px}
    #cw-panel{position:fixed;bottom:96px;right:24px;width:340px;max-width:calc(100vw - 32px);
      height:460px;max-height:calc(100vh - 130px);background:#fff;border-radius:14px;
      box-shadow:0 12px 48px rgba(0,0,0,.25);display:none;flex-direction:column;overflow:hidden;
      z-index:99999;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
    #cw-panel.open{display:flex}
    #cw-head{background:#1f6feb;color:#fff;padding:16px;font-weight:600}
    #cw-head small{display:block;font-weight:400;opacity:.85;font-size:12px;margin-top:2px}
    #cw-msgs{flex:1;overflow-y:auto;padding:14px;background:#f6f8fa;display:flex;flex-direction:column;gap:8px}
    .cw-msg{max-width:80%;padding:9px 12px;border-radius:12px;font-size:14px;line-height:1.4;word-wrap:break-word}
    .cw-msg.visitor{align-self:flex-end;background:#1f6feb;color:#fff;border-bottom-right-radius:3px}
    .cw-msg.agent{align-self:flex-start;background:#fff;color:#111;border:1px solid #e4e8ec;border-bottom-left-radius:3px}
    #cw-typing{font-size:12px;color:#888;padding:0 14px 6px;height:16px}
    #cw-input{display:flex;border-top:1px solid #eee;padding:8px}
    #cw-input input{flex:1;border:none;outline:none;padding:10px;font-size:14px}
    #cw-input button{background:#1f6feb;color:#fff;border:none;border-radius:8px;padding:0 14px;cursor:pointer;font-size:14px}
  `;
  var style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  // ---- DOM banayein ----
  var bubble = document.createElement("div");
  bubble.id = "cw-bubble";
  bubble.innerHTML =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>';

  var panel = document.createElement("div");
  panel.id = "cw-panel";
  panel.innerHTML =
    '<div id="cw-head">Support se baat karein<small>Hum yahan madad ke liye hain</small></div>' +
    '<div id="cw-msgs"></div>' +
    '<div id="cw-typing"></div>' +
    '<div id="cw-input"><input id="cw-text" placeholder="Apna message likhein..." autocomplete="off"/><button id="cw-send">Send</button></div>';

  document.body.appendChild(bubble);
  document.body.appendChild(panel);

  var msgsEl = panel.querySelector("#cw-msgs");
  var inputEl = panel.querySelector("#cw-text");
  var typingEl = panel.querySelector("#cw-typing");

  function addMsg(text, from) {
    var d = document.createElement("div");
    d.className = "cw-msg " + from;
    d.textContent = text;
    msgsEl.appendChild(d);
    msgsEl.scrollTop = msgsEl.scrollHeight;
  }

  bubble.onclick = function () {
    panel.classList.toggle("open");
    if (panel.classList.contains("open")) inputEl.focus();
  };

  // ---- Connect ----
  loadSocketIO(function () {
    var socket = io(SERVER, {
      query: { role: "visitor", visitorId: visitorId, page: location.pathname },
    });

    socket.on("history", function (msgs) {
      msgsEl.innerHTML = "";
      msgs.forEach(function (m) { addMsg(m.text, m.from); });
    });

    socket.on("message:new", function (m) {
      addMsg(m.text, m.from);
    });

    socket.on("typing", function (d) {
      typingEl.textContent = d.isTyping ? "Agent type kar raha hai..." : "";
    });

    function send() {
      var text = inputEl.value.trim();
      if (!text) return;
      socket.emit("message:send", { visitorId: visitorId, text: text, from: "visitor" });
      inputEl.value = "";
    }
    panel.querySelector("#cw-send").onclick = send;
    inputEl.addEventListener("keydown", function (e) {
      if (e.key === "Enter") send();
    });

    var typingTimer;
    inputEl.addEventListener("input", function () {
      socket.emit("typing", { visitorId: visitorId, from: "visitor", isTyping: true });
      clearTimeout(typingTimer);
      typingTimer = setTimeout(function () {
        socket.emit("typing", { visitorId: visitorId, from: "visitor", isTyping: false });
      }, 1200);
    });
  });
})();
