# Chat App

A small real-time chat website: sign up, search for people by username, chat one to one or in groups with live messages, edit your profile and see other people's. Online status is only shown to people you share a chat with.

Groups: whoever creates a group is its admin, and only the admin can rename it or add and remove people. Anyone can leave; if the admin leaves, the member who joined earliest becomes admin.

Email codes: signing up and logging in both need a 6-digit code that the app emails. The account is only created once the sign-up code is typed, so nobody can sign up with an address that isn't theirs.

- **Backend:** Node.js, Express, MongoDB (Mongoose), Socket.IO, Nodemailer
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

## Emails (the sign-up and login codes)

While you develop, nothing is really sent:
- Emails go to **Ethereal**, a free fake inbox. The backend terminal prints a link to each one.
- Every email is also written to `Backend/dev-emails.log`, so you can find a code there too, even offline.
- Addresses at `example.com` (the tests use them) are never emailed, only written to that file.

To send real emails, for example from a Gmail account: turn on 2-Step Verification for that account, create an App Password, add these lines to `Backend/.env`, then type `rs` in the backend terminal:
```
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=you@gmail.com
# the 16-letter App Password, without spaces
SMTP_PASS=abcdefghijklmnop
```
In production (`NODE_ENV=production`) these settings are required.

## Use it on your phone

Your phone and your computer must be on the same Wi-Fi.

1. Start the frontend so other devices can reach it: `npm run dev -- --host`
2. Find your computer's address on the Wi-Fi: run `ipconfig` and look for the Wi-Fi adapter's **IPv4 Address** (for example `192.168.0.163`). Vite lists it under **Network**, next to addresses of virtual adapters such as VMware's. It can change when you reconnect to the Wi-Fi.
3. On your phone, open `http://<that address>:5173`. If it doesn't load, allow **Node.js** through Windows Firewall on private networks.

While developing, the backend accepts the app from any local-network address on port 5173, so a new address needs no change. In production (`NODE_ENV=production`) it only accepts the addresses listed in `CLIENT_URL` in `Backend/.env`, comma-separated.

The frontend needs no change: it calls the backend on the same address the page was opened from. That matters, because the browser only keeps the login cookie when the page and the backend are on the same host.

## Check the backend

With the backend running: `cd Backend` then `npm test`. (`test/limitFailedAttempts.test.js` needs no server; `test/api.test.js` does, and reads its codes from `dev-emails.log`.) Each run types one wrong code, which counts against the login limit of 10 per 15 minutes: after 10 runs in 15 minutes, restart the backend (`rs`).

## How the code is organized

```
Backend/src/
  server.js        starts Express + Socket.IO
  socket.js        live connection: pushes new messages, chat list changes, online status
  routes/          URL -> controller
  controllers/     reads the request, sends the reply
  services/        the rules (who may read a chat, group admin rights, message checks)
  repositories/    the only place that talks to MongoDB
  models/          User, Session, EmailCode (a code waiting to be typed), Conversation (private or group), Message
  middleware/      requireAuth (must be logged in), limitFailedAttempts (slows password and code guessing), errorHandler
  utils/           sendEmail (Ethereal while developing, real email with SMTP settings), AppError

Frontend/src/
  App.jsx          shows AuthPage or ChatPage
  api/             the only place that calls the backend
  hooks/           useUserSearch (the search box for people)
  pages/           AuthPage, ChatPage (+ their CSS), ProfilePage (opens inside ChatPage)
  components/      forms (CodeForm is the email-code step), Sidebar, ChatWindow, Avatar, NewGroupForm, GroupInfo, UserProfile (someone else's profile), PeoplePicker
  index.css        colors (light and dark), form styles and other global styles
```

## How a message travels

1. You press Send: the frontend calls `POST /api/conversations/:id/messages`.
2. The backend saves it in MongoDB and updates the chat's last message.
3. Socket.IO pushes it to every open tab of everyone in the chat.
4. Their `ChatPage` adds it to the screen.
