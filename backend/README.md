# ELD Route Planner & HOS Log Generator - Backend

A Node.js and Express backend service that power the ELD Route Planner. It handles geocoding requests, queries OSRM routing nodes, simulates FMCSA compliance regulations, and compiles daily driver log sheets.

## Architecture & Simulation Engine

The backend uses a modular architecture:
- **Routes & Controllers**: Expose REST endpoints for user authentication, past trip retrieval, and route calculations.
- **HOS Simulation Engine (`backend/services/hosEngine.js`)**: Evaluates a chronological driving path step-by-step (in 5-minute increments), calculating driving limits (11h), workday windows (14h), and rest breaks (30-min break every 8h). If a limit is exceeded, it automatically inserts the appropriate compliance event (e.g. Sleeper rest, Break, or 34-hour restart).
- **Midnight log splitter**: Slices continuous multi-day route schedules into individual midnight-to-midnight daily logs and computes rolling HOS recaps.

## Tech Stack

- **Server Framework**: Node.js & Express (v4.19)
- **Database Connection**: MongoDB & Mongoose ODM (v8.3)
- **Data Validation**: Joi (v17.13)
- **Security Middlewares**: Helmet (security headers), Cors, Express-rate-limit
- **Authentication**: JWT (JSON Web Tokens) & BcryptJS (password hashing)
- **HTTP Logger**: Morgan

## API Endpoints

### Authentication Routes (`/api/auth`)
- `POST /register`: Create a driver profile.
- `POST /login`: Log in and return a JWT token (never-expiring profile sessions).
- `GET /profile`: Retrieve current authenticated user profile attributes.

### Trip Planning Routes (`/api/trips`)
- `POST /plan`: Accept start, pickup, drop-off locations and starting cycle hours. Queries geocoding/routes, runs simulation, and saves logs.
- `GET /`: Retrieve chronological list of past trips planned by user.
- `GET /:tripId/logs`: Fetch daily log sheets and HOS recaps for a planned trip.

## Database Schemas

- **User**: Stores login credentials, carrier details, terminal address, truck, and trailer identification numbers.
- **Trip**: Stores locations, total miles, trip duration, route path coordinates, stop markers, and final clock balances.
- **DailyLog**: Represents a single calendar day (24 hours). Tracks total miles driven, shipping manifest numbers, status events (OFF_DUTY, SLEEPER, DRIVING, ON_DUTY_ND), and HOS recap values.

## Folder Structure

```text
backend/
├── config/             # Database connection and environment configurations
├── controllers/        # Request handlers (authController, tripController)
├── middlewares/        # Authentication checks and global error boundaries
├── models/             # Mongoose schemas (User, Trip, DailyLog)
├── routes/             # Express routing blueprints (authRoutes, tripRoutes)
├── services/           # External APIs (OSRM) and HOS rules logic
├── validations/        # Request payloads validations (Joi schemas)
├── server.js           # Server initializer
└── .env                # Local config file
```

## Setup & Running Locally

### 1. Configure Environment Variables
Create a `.env` file in the `backend/` directory:
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/eld_route_planner
JWT_SECRET=your_super_secret_jwt_key
JWT_EXPIRES_IN=           # Leave empty for never-expiring user sessions
NODE_ENV=development
```

### 2. Install Dependencies
Run the installation command:
```bash
npm install
```

### 3. Start Server
Run in development mode (with nodemon auto-restart):
```bash
npm run dev
```
The API server will listen on [http://localhost:5000](http://localhost:5000).

## Deployment Notes

- **Database Hosting**: Use MongoDB Atlas for a managed database cluster.
- **Application Server**: Deploy to Heroku, Render, AWS Elastic Beanstalk, or a VPS (e.g. DigitalOcean) running Node.js.
- **Production Build**: Keep `NODE_ENV=production` to enable secure cookies and route restrictions.

## AI Usage Disclosure

AI-assisted tools were used primarily during the frontend UI design and styling process to speed up development and iterate on layouts. The project architecture, backend implementation, database design, API development, business logic, authentication, and overall system design were designed and implemented by me.
