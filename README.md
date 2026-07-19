# ELD Route Planner & HOS Log Generator

**Live Application URL**: [https://eld-route-planner-ten.vercel.app](https://eld-route-planner-ten.vercel.app)

A full-stack monorepo application designed to help commercial truck drivers plan routes and automatically simulate FMCSA Hours of Service (HOS) logs. The app takes a start, pickup, and drop-off address, queries routing paths from OSRM, evaluates safety limits (11-hour driving, 14-hour workday, 8-hour driving breaks, and 70-hour rolling cycles), and splits the journey into compliant, print-ready daily log sheets.

## Repository Structure

This project is set up as a monorepo containing both the frontend client and the backend server:

- **[`frontend/`](./frontend/)**: React application using Leaflet maps, dynamic skins, 24-hour log charts, and print-to-PDF views.
- **[`backend/`](./backend/)**: Node.js and Express API server handling geocoding, OSRM route mapping, and the HOS simulation rules engine.
- **[`fullstackdevelopernextstep/`](./fullstackdevelopernextstep/)**: Project specifications, FMCSA HOS reference documents, and sample logs.

## Tech Stack Overview

- **Frontend**: React, React Router, Leaflet, Axios, Vanilla CSS Modules.
- **Backend**: Node.js, Express, MongoDB, Mongoose, Joi, JWT, BcryptJS.
- **Tooling**: Concurrently (to manage multiple parallel processes during local runs).

## Getting Started

### 1. Prerequisites
Make sure you have the following installed on your machine:
- **Node.js** (v18.0.0 or higher)
- **MongoDB** (running locally on `mongodb://localhost:27017` or configured via `.env`)

### 2. Installation
To install all dependencies for the root workspace, the frontend client, and the backend server at once, run:
```bash
npm run install:all
```

### 3. Environment Setup
Configure the environment variables in both directories:
- In `backend/`: Create a `.env` file (see [backend/.env example](./backend/README.md#1-configure-environment-variables))
- In `frontend/`: Create a `.env` file (see [frontend/.env example](./frontend/README.md#1-configure-environment-variables))

### 4. Running Locally
To launch both the backend API server and the Vite frontend dev server concurrently, run:
```bash
npm run dev
```
- The backend server will start on [http://localhost:5000](http://localhost:5000)
- The frontend client will open on [http://localhost:3000](http://localhost:3000)

## Developer Documentation

For specific implementation details, refer to the sub-project guides:
- [Frontend Developer Readme](./frontend/README.md)
- [Backend Developer Readme](./backend/README.md)
- [Git Commit History List](./COMMITS.md)
- [Outreach & Email Templates](./MAIL.md)

## AI Usage Disclosure

AI-assisted tools were used primarily during the frontend UI design and styling process to speed up development and iterate on layouts. The project architecture, backend implementation, database design, API development, business logic, authentication, and overall system design were designed and implemented by me.
