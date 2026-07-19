const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/db');
const env = require('./config/env');
const authRoutes = require('./routes/authRoutes');
const tripRoutes = require('./routes/tripRoutes');
const { errorHandler } = require('./middlewares/errorMiddleware');

const app = express();

// Connect to Database
connectDB();

// Security Middlewares
app.use(helmet());
app.use(cors({
  origin: env.NODE_ENV === 'development' ? 'http://localhost:3000' : '*', // Restrict in production
  credentials: true
}));

// Request Body Parser
app.use(express.json());

// Morgan Request Logger
app.use(morgan('dev'));

// Rate Limiter
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200, // Limit each IP to 200 requests per 15 minutes
  message: { message: 'Too many requests from this IP, please try again later.' }
});
app.use('/api/', apiLimiter);

// Mount API Routes
app.use('/api/auth', authRoutes);
app.use('/api/trips', tripRoutes);

// Base Route
app.get('/', (req, res) => {
  res.json({ message: 'ELD Route Planner API is running...' });
});

// Global Error Handler
app.use(errorHandler);

const PORT = env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running in ${env.NODE_ENV} mode on port ${PORT}`);
});
