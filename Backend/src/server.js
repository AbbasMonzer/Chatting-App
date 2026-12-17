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
// The addresses our React app is opened from, comma-separated in .env (e.g. computer and phone)
const CLIENT_URLS = (process.env.CLIENT_URL || 'http://localhost:5173').split(',');

// Middleware: runs on every request before it reaches a route
app.use(cors({ origin: CLIENT_URLS, credentials: true })); // only our React app, cookies allowed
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
  setupSocket(server, CLIENT_URLS); // live messages share the same port
};

startServer();
