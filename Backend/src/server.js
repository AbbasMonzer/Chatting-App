import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import connectDB from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import conversationRoutes from './routes/conversationRoutes.js';
import errorHandler from './middleware/errorHandler.js';
import { setupSocket } from './socket.js';

const app = express();
const PORT = process.env.PORT || 5000;
// The addresses our React app is opened from, comma-separated in .env
const CLIENT_URLS = (process.env.CLIENT_URL || 'http://localhost:5173').split(',');
// While developing, also the app on a phone on the same Wi-Fi. It's opened at the computer's local-network
// address (192.168.x.x, 10.x.x.x or 172.16-31.x.x), which the router can change, so .env can't list it.
const LOCAL_NETWORK_APP = /^http:\/\/(192\.168|10|172\.(1[6-9]|2\d|3[01]))(\.\d{1,3}){2,3}:5173$/;
const isProduction = process.env.NODE_ENV === 'production';
// Which pages may call the backend with the login cookie (used by cors and by Socket.IO)
const allowOrigin = (origin, callback) =>
  callback(null, CLIENT_URLS.includes(origin) || (!isProduction && LOCAL_NETWORK_APP.test(origin)));

// Middleware: runs on every request before it reaches a route
app.use(cors({ origin: allowOrigin, credentials: true })); // only our React app, cookies allowed
app.use(express.json()); // parse JSON request bodies into req.body
app.use(cookieParser()); // read cookies into req.cookies

// Health check: a simple route to confirm the server is running
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/conversations', conversationRoutes);

// Must come after all routes: turns thrown errors into JSON responses
app.use(errorHandler);

// Connect to the database first, then start accepting requests
const startServer = async () => {
  await connectDB();
  const server = app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
  setupSocket(server, allowOrigin); // live messages share the same port
};

startServer();
