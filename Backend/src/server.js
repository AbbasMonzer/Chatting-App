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
const CLIENT_URLS = (process.env.CLIENT_URL || 'http://localhost:5173').split(',');
const LOCAL_NETWORK_APP = /^http:\/\/(192\.168|10|172\.(1[6-9]|2\d|3[01]))(\.\d{1,3}){2,3}:5173$/;
const isProduction = process.env.NODE_ENV === 'production';
const allowOrigin = (origin, callback) =>
  callback(null, CLIENT_URLS.includes(origin) || (!isProduction && LOCAL_NETWORK_APP.test(origin)));

app.use(cors({ origin: allowOrigin, credentials: true }));
app.use(express.json());
app.use(cookieParser());

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/conversations', conversationRoutes);

app.use(errorHandler);

const startServer = async () => {
  await connectDB();
  const server = app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
  setupSocket(server, allowOrigin);
};

startServer();
