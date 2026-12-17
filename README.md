# Chat App

A small real-time chat website: sign up, search for people by username, and chat with live messages and online status.

- **Backend:** Node.js, Express, MongoDB (Mongoose), Socket.IO
- **Frontend:** React (Vite), plain CSS, axios

## Run it on your computer

You need **Node.js** and **MongoDB** running locally.

1. Create `Backend/.env`:
   ```
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/Chatapp
   ```
2. Start the backend (terminal 1):
   ```
   cd Backend
   npm install
   npm run dev
   ```
3. Start the frontend (terminal 2):
   ```
   cd Frontend
   npm install
   npm run dev
   ```
4. Open http://localhost:5173

To chat with yourself, sign up two users: one in a normal window and one in a private window.

## Use it on your phone

Your phone and your computer must be on the same Wi-Fi.

1. Find your computer's address: run `ipconfig` and look for **IPv4 Address** (for example `192.168.1.102`). It can change when you reconnect to the Wi-Fi.
2. Allow that address in `Backend/.env` (comma-separated), then restart the backend. Nodemon doesn't watch `.env`, so type `rs` in its terminal:
   ```
   CLIENT_URL=http://localhost:5173,http://192.168.1.102:5173
   ```
3. Start the frontend so other devices can reach it: `npm run dev -- --host`
4. On your phone, open `http://192.168.1.102:5173`. If it doesn't load, allow **Node.js** through Windows Firewall on private networks.

The frontend needs no change: it calls the backend on the same address the page was opened from. That matters, because the browser only keeps the login cookie when the page and the backend are on the same host.

## Check the backend

With the backend running: `cd Backend` then `npm test`.

## How the code is organized

```
Backend/src/
  server.js        starts Express + Socket.IO
  socket.js        live connection: pushes new messages, online status
  routes/          URL -> controller
  controllers/     reads the request, sends the reply
  services/        the rules (who may read a chat, message checks)
  repositories/    the only place that talks to MongoDB
  models/          User, Session, Conversation, Message
  middleware/      requireAuth (must be logged in), errorHandler

Frontend/src/
  App.jsx          shows AuthPage or ChatPage
  api/             the only place that calls the backend
  pages/           AuthPage, ChatPage (+ their CSS)
  components/      forms, Sidebar, ChatWindow, Avatar
  index.css        colors (light and dark) and global styles
```

## How a message travels

1. You press Send: the frontend calls `POST /api/conversations/:id/messages`.
2. The backend saves it in MongoDB and updates the chat's last message.
3. Socket.IO pushes it to every open tab of both people.
4. Their `ChatPage` adds it to the screen.
