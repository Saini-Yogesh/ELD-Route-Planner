# ELD Route Planner & HOS Log Generator - Frontend

**Live Demo URL**: [https://eld-route-planner-ten.vercel.app](https://eld-route-planner-ten.vercel.app)

A React-based interactive planning application designed for commercial motor vehicle drivers. It integrates mapping overlays with simulated log sheets to let drivers audit compliance with FMCSA Hours of Service (HOS) rules before starting a journey.

## Features

- **Interactive Map Layers**: Renders full routing paths and marks loading points, rest areas, sleeper berths, and fuel stops.
- **Dynamic Map Skins**: Fast toggling between Dark Mode, Light Mode, Street View (CartoDB Voyager), and high-resolution Satellite View (Esri World Imagery).
- **Chronological Stop Itinerary**: A timeline listing of estimated arrival times, rest durations, and stop status tags.
- **24-Hour Duty Status Grids**: Standard digital logging charts dividing the trip into 24-hour segments from midnight-to-midnight.
- **Print & PDF Exporting**: Layout structures styled for standard paper printing or direct browser-to-PDF compilation.

## Tech Stack

- **Core Library**: React (v18.3)
- **Routing & Views**: React Router (v6.23)
- **Map Renderer**: Leaflet & React-Leaflet (v4.2)
- **Styling**: Vanilla CSS Modules (styled for dark-slate dashboard layouts)
- **HTTP Client**: Axios (configured with base interceptors)

## Folder Structure

```text
frontend/
├── public/                 # Static logo and icon assets
├── src/
│   ├── assets/             # Logo assets
│   ├── components/         # Reusable widgets (Navbar, LogGrid)
│   ├── contexts/           # Authentication state context
│   ├── pages/
│   │   ├── Login/          # Sign-in views
│   │   ├── Planner/        # Main map and HOS logs panel
│   │   └── About/          # Regulatory assumptions page
│   ├── routes/             # AppRoutes and PrivateRoute components
│   ├── services/           # Axios service configurations
│   ├── App.jsx             # Top-level context wrappers
│   ├── index.css           # Global typography and card-glass variables
│   └── main.jsx            # Entry point and dynamic favicon injector
├── package.json
└── vite.config.js
```

## Setup & Running Locally

### 1. Configure Environment Variables
Create a `.env` file in the `frontend/` directory (or use the configured default):
```env
VITE_API_URL=http://localhost:5000
```

### 2. Install Dependencies
Run the installation command:
```bash
npm install
```

### 3. Start Development Server
Launch the local Vite server:
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser to view the app.

## Build & Production Deployment

To compile a production-ready optimized static asset bundle:
```bash
npm run build
```
Vite will output the static assets inside the `dist/` directory, which can be deployed to static hosting providers (such as Vercel, Netlify, or AWS S3).

## Future Improvements

- **Offline Support**: Integrate service workers to support offline map caching for drivers in remote areas.
- **Multi-Route Comparison**: Allow drivers to compare the HOS compliance impact of multiple route options side-by-side.
- **Custom HOS Profiles**: Support driver selections for passenger-carrying or property-carrying exceptions (e.g. short-haul exemptions).

## AI Usage Disclosure

AI-assisted tools were used primarily during the frontend UI design and styling process to speed up development and iterate on layouts. The project architecture, backend implementation, database design, API development, business logic, authentication, and overall system design were designed and implemented by me.
