// ============================================================
//  Tawk.to-style Live Chat - Backend (Express + Socket.io)
//  Yeh core real-time engine hai. Visitor aur Agent ke beech
//  messages route karta hai, presence track karta hai.
//  Demo ke liye storage in-memory hai (production mein MongoDB).
// ============================================================

const path = require("path");
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" }, // production mein apne domain tak limit karein
});

// ---- public folder serve karein (widget + dashboard + demo site) ----
app.use(express.static(path.join(__dirname, "..", "public")));

// ============================================================
//  IN-MEMORY "DATABASE" (demo only)
//  Production mein yeh MongoDB collections honge.
// ============================================================
const conversations = {}; // { visitorId: { id, name, page, messages:[], online, lastSeen } }
const agents = {};         // { socketId: { name } }

function getConversationList() {
  return Object.values(conversations)
    .sort((a, b) => b.lastSeen - a.lastSeen)
    .map((c) => ({
      id: c.id,
      name: c.name,
      page: c.page,
      online: c.online,
      lastMessage: c.messages[c.messages.length - 1]?.text || "",
      unread: c.unread || 0,
      lastSeen: c.lastSeen,
    }));
}

// ============================================================
//  SOCKET.IO REAL-TIME LOGIC
// ============================================================
io.on("connection", (socket) => {
  // ---- role connection ke waqt bataya jata hai ----
  const role = socket.handshake.query.role; // "visitor" | "agent"

  // -------------------------------------------------------
  //  VISITOR connect
  // -------------------------------------------------------
  if (role === "visitor") {
    const visitorId = socket.handshake.query.visitorId;
    const page = socket.handshake.query.page || "/";

    if (!conversations[visitorId]) {
      conversations[visitorId] = {
        id: visitorId,
        name: "Visitor " + visitorId.slice(-4),
        page,
        messages: [],
        online: true,
        unread: 0,
        lastSeen: Date.now(),
      };
    } else {
      conversations[visitorId].online = true;
      conversations[visitorId].page = page;
    }

    socket.join(visitorId);      // har visitor apne room mein
    socket.data.visitorId = visitorId;

    // visitor ko purani history bhejein
    socket.emit("history", conversations[visitorId].messages);

    // sab agents ko updated list bhejein
    io.to("agents").emit("conversation:list", getConversationList());
  }

  // -------------------------------------------------------
  //  AGENT connect
  // -------------------------------------------------------
  if (role === "agent") {
    agents[socket.id] = { name: socket.handshake.query.name || "Agent" };
    socket.join("agents");
    socket.emit("conversation:list", getConversationList());
  }

  // -------------------------------------------------------
  //  Agent ne ek conversation open ki -> uski history do
  // -------------------------------------------------------
  socket.on("conversation:open", (visitorId) => {
    const convo = conversations[visitorId];
    if (!convo) return;
    convo.unread = 0;
    socket.emit("conversation:history", {
      id: visitorId,
      messages: convo.messages,
    });
    io.to("agents").emit("conversation:list", getConversationList());
  });

  // -------------------------------------------------------
  //  MESSAGE bhejna (dono taraf se)
  // -------------------------------------------------------
  socket.on("message:send", ({ visitorId, text, from }) => {
    const convo = conversations[visitorId];
    if (!convo) return;

    const msg = {
      id: Date.now() + "-" + Math.random().toString(36).slice(2, 7),
      text,
      from,            // "visitor" | "agent"
      ts: Date.now(),
    };
    convo.messages.push(msg);
    convo.lastSeen = Date.now();

    // visitor ke room mein bhejein (visitor ko milega)
    io.to(visitorId).emit("message:new", msg);
    // sab agents ko bhejein
    io.to("agents").emit("message:new", { visitorId, ...msg });

    if (from === "visitor") convo.unread = (convo.unread || 0) + 1;

    io.to("agents").emit("conversation:list", getConversationList());
  });

  // -------------------------------------------------------
  //  TYPING indicator
  // -------------------------------------------------------
  socket.on("typing", ({ visitorId, from, isTyping }) => {
    if (from === "agent") {
      io.to(visitorId).emit("typing", { from, isTyping });
    } else {
      io.to("agents").emit("typing", { visitorId, from, isTyping });
    }
  });

  // -------------------------------------------------------
  //  DISCONNECT
  // -------------------------------------------------------
  socket.on("disconnect", () => {
    if (role === "agent") {
      delete agents[socket.id];
    }
    if (role === "visitor" && socket.data.visitorId) {
      const convo = conversations[socket.data.visitorId];
      if (convo) {
        convo.online = false;
        convo.lastSeen = Date.now();
      }
      io.to("agents").emit("conversation:list", getConversationList());
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`\n  Live chat server chal raha hai: http://localhost:${PORT}`);
  console.log(`  Demo site:  http://localhost:${PORT}/demo-site.html`);
  console.log(`  Dashboard:  http://localhost:${PORT}/dashboard.html\n`);
});
