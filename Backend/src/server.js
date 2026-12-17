import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import connectDB from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import errorHandler from './middleware/errorHandler.js';

const app = express();
const PORT = process.env.PORT || 5000;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

// Middleware: runs on every request before it reaches a route
app.use(cors({ origin: CLIENT_URL, credentials: true })); // only our React app, cookies allowed
app.use(express.json()); // parse JSON request bodies into req.body
app.use(cookieParser()); // read cookies into req.cookies

// Health check: a simple route to confirm the server is running
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);

// Must come after all routes: turns thrown errors into JSON responses
app.use(errorHandler);

// Connect to the database first, then start accepting requests
const startServer = async () => {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
};

startServer();
