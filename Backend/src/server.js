import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import connectDB from './config/db.js';

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware: runs on every request before it reaches a route
app.use(cors()); // allow the React app (a different address) to call this API
app.use(express.json()); // parse JSON request bodies into req.body

// Health check: a simple route to confirm the server is running
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Connect to the database first, then start accepting requests
const startServer = async () => {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
};

startServer();
