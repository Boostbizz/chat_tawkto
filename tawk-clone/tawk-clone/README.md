# Tawk.to-style Live Chat — Starter

Visitor chat widget + Agent dashboard, real-time (Socket.io).

## Chalane ka tareeqa

```bash
cd tawk-clone
npm install          # express + socket.io install karein
npm start            # server start: http://localhost:3000
```

Phir 2 tabs kholein:

1. **Visitor**   → http://localhost:3000/demo-site.html  (niche-right bubble)
2. **Agent**     → http://localhost:3000/dashboard.html

Visitor message bheje → dashboard mein turant dikhega → agent reply kare → visitor ko turant milega.

## Files
| File | Kaam |
|------|------|
| `backend/server.js`   | Real-time engine (messages route, presence) |
| `public/widget.js`    | Embeddable widget (visitor ki site par) |
| `public/dashboard.html` | Agent dashboard |
| `public/demo-site.html` | Test site jisme widget laga hai |

## Production ke liye agle qadam (roadmap)
1. **Database**: in-memory ki jagah MongoDB (conversations + messages persist).
2. **Auth**: agents ke liye login (JWT). Har business ka apna `widgetKey`.
3. **Multi-tenant**: ek visitor ID ko sahi business ke agents tak route karna.
4. **Scale**: ek se zyada server ke liye Redis adapter (`@socket.io/redis-adapter`).
5. **Features**: file upload, canned responses, departments, offline email,
   triggers (auto-message), visitor info (location/browser), knowledge base.
6. **Deploy**: backend (Render/Railway/VPS), widget.js ko CDN par.
