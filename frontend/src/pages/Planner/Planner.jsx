import React, { useState, useContext, useEffect, useRef } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css"; // Load Leaflet CSS to enable coordinate markers layout

import { AuthContext } from "../../contexts/AuthContext";
import { api } from "../../services/api";
import Navbar from "../../components/Navbar/Navbar";
import LogGrid from "../../components/LogGrid/LogGrid";
import styles from "./Planner.module.css";

// Fix for Leaflet custom marker SVG pins (color-coded by stop type with detailed visual vector icons)
const createMarkerIcon = (type) => {
  let color = '#3b82f6'; // default blue
  let iconHtml = '';
  if (type === 'START') { 
    color = '#10b981'; 
    iconHtml = `<polygon points="6 3 20 12 6 21 6 3" fill="#111827" stroke="#111827" stroke-width="1.5" stroke-linejoin="round"/>`;
  }
  else if (type === 'PICKUP') { 
    color = '#06b6d4'; 
    iconHtml = `<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" fill="none" stroke="#111827" stroke-width="2" stroke-linejoin="round"/>`;
  }
  else if (type === 'DROPOFF') { 
    color = '#ef4444'; 
    iconHtml = `<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z M4 22v-7" fill="none" stroke="#111827" stroke-width="2" stroke-linejoin="round"/>`;
  }
  else if (type === 'BREAK') { 
    color = '#f59e0b'; 
    iconHtml = `<path d="M17 8h1a4 4 0 1 1 0 8h-1 M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z M6 2v2 M10 2v2 M14 2v2" fill="none" stroke="#111827" stroke-width="2" stroke-linejoin="round"/>`;
  }
  else if (type === 'RESTART') { 
    color = '#8b5cf6'; 
    iconHtml = `<path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8 M3 3v5h5 M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16 M16 16h5v5" fill="none" stroke="#ffffff" stroke-width="2" stroke-linejoin="round"/>`;
  }
  else if (type === 'REST') { 
    color = '#eab308'; 
    iconHtml = `<path d="M2 4v16M2 8h18a2 2 0 0 1 2 2v10M2 14h20M6 8v4" fill="none" stroke="#111827" stroke-width="2" stroke-linejoin="round"/>`;
  }
  else if (type === 'FUEL') { 
    color = '#f59e0b'; 
    iconHtml = `<path d="M3 22V6a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16 M14 22h-11 M6 8h4 M14 9.5a2.5 2.5 0 0 1 2.5 2.5v5.5a2.5 2.5 0 0 0 5 0v-7" fill="none" stroke="#111827" stroke-width="2" stroke-linejoin="round"/>`;
  }

  return L.divIcon({
    html: `
      <div style="position: relative; filter: drop-shadow(0 2px 5px rgba(0,0,0,0.5));">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${color}" width="40" height="40" stroke="#ffffff" stroke-width="1.2">
          <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/>
          <circle cx="12" cy="9" r="6.5" fill="${type === 'RESTART' ? 'none' : '#ffffff'}"/>
        </svg>
        <div style="position: absolute; top: 4px; left: 0; width: 40px; display: flex; align-items: center; justify-content: center; height: 20px;">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="16" height="16" style="display: block;">
            ${iconHtml}
          </svg>
        </div>
      </div>
    `,
    className: '',
    iconSize: [40, 40],
    iconAnchor: [20, 40],
    popupAnchor: [0, -36]
  });
};

// Adjusts the map view bounds to contain the entire route coordinates
const ChangeMapBounds = ({ coordinates, setMap }) => {
  const map = useMap();

  useEffect(() => {
    if (setMap) {
      setMap(map);
    }
  }, [map, setMap]);

  useEffect(() => {
    if (coordinates && coordinates.length > 0) {
      // Small delay to allow Leaflet container to size and paint in the DOM before fitting bounds
      const timer = setTimeout(() => {
        const bounds = L.latLngBounds(coordinates.map((c) => [c[1], c[0]]));
        map.fitBounds(bounds, { padding: [50, 50], animate: true });
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [coordinates, map]);
  return null;
};

const Planner = () => {
  const { user } = useContext(AuthContext);

  // Form Inputs
  const [currentLocation, setCurrentLocation] = useState("Richmond, VA");
  const [pickupLocation, setPickupLocation] = useState("Baltimore, MD");
  const [dropoffLocation, setDropoffLocation] = useState("Newark, NJ");
  const [currentCycleUsedHrs, setCurrentCycleUsedHrs] = useState(15.5);

  // Autosuggest States
  const [startSuggestions, setStartSuggestions] = useState([]);
  const [pickupSuggestions, setPickupSuggestions] = useState([]);
  const [dropoffSuggestions, setDropoffSuggestions] = useState([]);
  const [activeField, setActiveField] = useState(null); // 'start' | 'pickup' | 'dropoff'
  const typingTimeoutsRef = useRef({});

  // Trip History State
  const [pastTrips, setPastTrips] = useState([]);
  const [mapRef, setMapRef] = useState(null);

  // States
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [error, setError] = useState("");
  const [tripResult, setTripResult] = useState(null);
  const [selectedDayIdx, setSelectedDayIdx] = useState(0);
  const [isPrintingAll, setIsPrintingAll] = useState(false);

  // Helper to render matching legend icons
  const renderLegendIcon = (type) => {
    let color = '#3b82f6';
    let icon = null;
    if (type === 'START') {
      color = '#10b981';
      icon = <polygon points="6 3 20 12 6 21 6 3" fill="#111827" stroke="#111827" strokeWidth="1.5" strokeLinejoin="round"/>;
    } else if (type === 'PICKUP') {
      color = '#06b6d4';
      icon = <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" fill="none" stroke="#111827" strokeWidth="2" strokeLinejoin="round"/>;
    } else if (type === 'DROPOFF') {
      color = '#ef4444';
      icon = <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z M4 22v-7" fill="none" stroke="#111827" strokeWidth="2" strokeLinejoin="round"/>;
    } else if (type === 'BREAK') {
      color = '#f59e0b';
      icon = <path d="M17 8h1a4 4 0 1 1 0 8h-1 M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z M6 2v2 M10 2v2 M14 2v2" fill="none" stroke="#111827" strokeWidth="2" strokeLinejoin="round"/>;
    } else if (type === 'RESTART') {
      color = '#8b5cf6';
      icon = <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8 M3 3v5h5 M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16 M16 16h5v5" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinejoin="round"/>;
    } else if (type === 'REST') {
      color = '#eab308';
      icon = <path d="M2 4v16M2 8h18a2 2 0 0 1 2 2v10M2 14h20M6 8v4" fill="none" stroke="#111827" strokeWidth="2" strokeLinejoin="round"/>;
    } else if (type === 'FUEL') {
      color = '#f59e0b';
      icon = <path d="M3 22V6a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16 M14 22h-11 M6 8h4 M14 9.5a2.5 2.5 0 0 1 2.5 2.5v5.5a2.5 2.5 0 0 0 5 0v-7" fill="none" stroke="#111827" strokeWidth="2" strokeLinejoin="round"/>;
    }

    return (
      <span className={styles.legendBadge} style={{ background: color, border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '18px', height: '18px', borderRadius: '50%' }}>
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="12" height="12" style={{ display: 'block' }}>
          {icon}
        </svg>
      </span>
    );
  };

  // Default map center (US Center)
  const defaultCenter = [39.8283, -98.5795];
  const defaultZoom = 4;

  // Fetch past trips planned by user
  const fetchPastTrips = async () => {
    setHistoryLoading(true);
    try {
      const data = await api.get("/api/trips");
      setPastTrips(data);
    } catch (err) {
      console.error("Failed to load past trips:", err.message);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    fetchPastTrips();
  }, []);

  // Debounced geocoding search suggestions fetcher (600ms delay)
  const handleLocationChange = (val, setter, setSuggestions, fieldKey) => {
    setter(val);
    if (typingTimeoutsRef.current[fieldKey]) {
      clearTimeout(typingTimeoutsRef.current[fieldKey]);
    }

    if (!val || val.trim().length < 3) {
      setSuggestions([]);
      return;
    }

    typingTimeoutsRef.current[fieldKey] = setTimeout(async () => {
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(val)}&format=json&limit=5`,
          {
            headers: {
              "User-Agent": "ELDRoutePlannerClient/1.0",
            },
          },
        );
        if (res.ok) {
          const data = await res.json();
          setSuggestions(
            data.map((item) => ({
              displayName: item.display_name,
              lat: item.lat,
              lon: item.lon,
            })),
          );
        }
      } catch (err) {
        console.error("Error fetching suggestions:", err.message);
      }
    }, 600);
  };

  const renderSuggestions = (suggestions, setter, setSuggestions) => {
    if (suggestions.length === 0) return null;
    return (
      <div className={styles.suggestionsContainer}>
        {suggestions.map((sug, idx) => (
          <div
            key={`sug-${idx}`}
            className={styles.suggestionItem}
            onMouseDown={() => {
              setter(sug.displayName);
              setSuggestions([]);
              setActiveField(null);
            }}
          >
            {sug.displayName}
          </div>
        ))}
      </div>
    );
  };

  // Load HOS logs and path for a past trip
  const loadPastTrip = async (trip) => {
    setLoading(true);
    setError("");
    try {
      // Sync form input fields to match loaded trip parameters
      setCurrentLocation(trip.startLocationName);
      setPickupLocation(trip.pickupLocationName);
      setDropoffLocation(trip.dropoffLocationName);
      setCurrentCycleUsedHrs(trip.startCycleUsedHrs || 0);

      const logs = await api.get(`/api/trips/${trip._id}/logs`);

      let stops = trip.stops || [];
      // Reconstruct stops array from duty logs if loading older trip profiles lacking coordinates
      if (stops.length === 0 && logs.length > 0) {
        const reconstructed = [];
        const allEvents = [];

        logs.forEach((log) => {
          if (log.dutyStatusEvents) {
            allEvents.push(...log.dutyStatusEvents);
          }
        });

        // Sort events chronologically
        allEvents.sort((a, b) => new Date(a.startTime) - new Date(b.startTime));

        if (allEvents.length > 0) {
          const hasCoords =
            trip.routeCoordinates && trip.routeCoordinates.length > 0;
          const startCoords = hasCoords ? trip.routeCoordinates[0] : null;
          const endCoords = hasCoords
            ? trip.routeCoordinates[trip.routeCoordinates.length - 1]
            : null;
          const midCoords = hasCoords
            ? trip.routeCoordinates[
                Math.floor(trip.routeCoordinates.length / 3)
              ]
            : null;

          // Add Start Stop
          reconstructed.push({
            type: "START",
            name: trip.startLocationName,
            time: allEvents[0].startTime,
            coordinates: startCoords,
          });

          allEvents.forEach((evt) => {
            const remark = (evt.remarkText || "").toLowerCase();
            const status = evt.status;

            if (remark.includes("loading cargo")) {
              reconstructed.push({
                type: "PICKUP",
                name: evt.locationName,
                time: evt.startTime,
                coordinates: midCoords,
              });
            } else if (remark.includes("unloading cargo")) {
              reconstructed.push({
                type: "DROPOFF",
                name: evt.locationName,
                time: evt.startTime,
                coordinates: endCoords,
              });
            } else if (remark.includes("30-minute rest break")) {
              reconstructed.push({
                type: "BREAK",
                name: evt.locationName,
                time: evt.startTime,
                coordinates: null,
              });
            } else if (
              remark.includes("10-hour daily rest") ||
              status === "SLEEPER"
            ) {
              // Prevent duplicate sleeps
              if (
                !reconstructed.some(
                  (r) =>
                    r.type === "REST" &&
                    Math.abs(new Date(r.time) - new Date(evt.startTime)) <
                      60000,
                )
              ) {
                reconstructed.push({
                  type: "REST",
                  name: evt.locationName,
                  time: evt.startTime,
                  coordinates: null,
                });
              }
            } else if (remark.includes("34-hour restart")) {
              reconstructed.push({
                type: "RESTART",
                name: evt.locationName,
                time: evt.startTime,
                coordinates: null,
              });
            }
          });

          stops = reconstructed;
        }
      }

      setTripResult({
        trip,
        stops,
        dailyLogs: logs,
        finalClocks: trip.finalClocks,
      });
      setSelectedDayIdx(0);
    } catch (err) {
      setError(err.message || "Failed to load logs for this past trip");
    } finally {
      setLoading(false);
    }
  };

  const handlePlanRoute = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setTripResult(null);

    // Clear any active suggestion boxes
    setStartSuggestions([]);
    setPickupSuggestions([]);
    setDropoffSuggestions([]);

    try {
      const result = await api.post("/api/trips/plan", {
        currentLocation,
        pickupLocation,
        dropoffLocation,
        currentCycleUsedHrs: parseFloat(currentCycleUsedHrs),
      });
      setTripResult(result);
      setSelectedDayIdx(0);
      fetchPastTrips(); // Refresh history
    } catch (err) {
      setError(err.message || "Failed to calculate route planning schedule");
    } finally {
      setLoading(false);
    }
  };

  const handlePrintAll = () => {
    setIsPrintingAll(true);
    document.body.classList.add("printing-all");
    setTimeout(() => {
      window.print();
      document.body.classList.remove("printing-all");
      setIsPrintingAll(false);
    }, 200);
  };

  return (
    <div className={styles.appWrapper}>
      <Navbar />

      <main className={styles.plannerContainer}>
        {/* Row 1: Plan form & Statistics */}
        <div className={styles.dashboardGrid}>
          <section className={`${styles.card} card-glass`}>
            <h2 className={styles.cardTitle}>Calculate HOS Route Plan</h2>
            <form onSubmit={handlePlanRoute} className={styles.form}>
              <div className={styles.formRow}>
                <div className={styles.inputGroup}>
                  <label htmlFor="start">Current Location</label>
                  <input
                    type="text"
                    id="start"
                    value={currentLocation}
                    onChange={(e) =>
                      handleLocationChange(
                        e.target.value,
                        setCurrentLocation,
                        setStartSuggestions,
                        "start",
                      )
                    }
                    onFocus={() => setActiveField("start")}
                    onBlur={() => setTimeout(() => setActiveField(null), 200)}
                    placeholder="Enter starting city..."
                    autoComplete="off"
                    required
                  />
                  {activeField === "start" &&
                    renderSuggestions(
                      startSuggestions,
                      setCurrentLocation,
                      setStartSuggestions,
                    )}
                </div>
                <div className={styles.inputGroup}>
                  <label htmlFor="pickup">Pickup Origin</label>
                  <input
                    type="text"
                    id="pickup"
                    value={pickupLocation}
                    onChange={(e) =>
                      handleLocationChange(
                        e.target.value,
                        setPickupLocation,
                        setPickupSuggestions,
                        "pickup",
                      )
                    }
                    onFocus={() => setActiveField("pickup")}
                    onBlur={() => setTimeout(() => setActiveField(null), 200)}
                    placeholder="Enter loading point..."
                    autoComplete="off"
                    required
                  />
                  {activeField === "pickup" &&
                    renderSuggestions(
                      pickupSuggestions,
                      setPickupLocation,
                      setPickupSuggestions,
                    )}
                </div>
              </div>

              <div className={styles.formRow}>
                <div className={styles.inputGroup}>
                  <label htmlFor="dropoff">Drop-off Destination</label>
                  <input
                    type="text"
                    id="dropoff"
                    value={dropoffLocation}
                    onChange={(e) =>
                      handleLocationChange(
                        e.target.value,
                        setDropoffLocation,
                        setDropoffSuggestions,
                        "dropoff",
                      )
                    }
                    onFocus={() => setActiveField("dropoff")}
                    onBlur={() => setTimeout(() => setActiveField(null), 200)}
                    placeholder="Enter unloading point..."
                    autoComplete="off"
                    required
                  />
                  {activeField === "dropoff" &&
                    renderSuggestions(
                      dropoffSuggestions,
                      setDropoffLocation,
                      setDropoffSuggestions,
                    )}
                </div>

                <div className={styles.inputGroup}>
                  <label htmlFor="cycle">
                    Hours Worked in Last 8 Days (0-70)
                  </label>
                  <input
                    type="number"
                    id="cycle"
                    value={currentCycleUsedHrs}
                    onChange={(e) => setCurrentCycleUsedHrs(e.target.value)}
                    min="0"
                    max="70"
                    step="0.1"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className={styles.planBtn}
              >
                {loading ? (
                  <span className={styles.spinner}></span>
                ) : (
                  "Generate Route & Log Sheets"
                )}
              </button>
            </form>

            {error && <div className={styles.errorMessage}>{error}</div>}
          </section>

          {!tripResult ? (
            <section
              className={`${styles.card} ${styles.historyCard} card-glass`}
            >
              <h2 className={styles.cardTitle}>Planned Trips History</h2>
              <div className={styles.historyList}>
                {historyLoading ? (
                  <div className={styles.historyLoading}>
                    <span className={styles.spinner}></span>
                    <span>Retrieving planned trips...</span>
                  </div>
                ) : pastTrips.length === 0 ? (
                  <div className={styles.historyEmpty}>
                    No past trips planned yet. Submit a route to generate your
                    first plan.
                  </div>
                ) : (
                  pastTrips.map((pt, idx) => {
                    const dateStr = new Date(pt.createdAt).toLocaleDateString(
                      "en-US",
                      {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      },
                    );
                    return (
                      <div key={`past-${idx}`} className={styles.historyItem}>
                        <div className={styles.historyRoute}>
                          <strong>Route:</strong>{" "}
                          {pt.startLocationName.split(",")[0]} ➔{" "}
                          {pt.dropoffLocationName.split(",")[0]}
                        </div>
                        <div className={styles.historyDetailsRow}>
                          <span className={styles.historyDate}>{dateStr}</span>
                          <span className={styles.historyMiles}>
                            {pt.totalDistanceMiles} miles
                          </span>
                          <button
                            onClick={() => loadPastTrip(pt)}
                            className={styles.loadTripBtn}
                          >
                            Load logs
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          ) : (
            <section
              className={`${styles.card} ${styles.statsCard} card-glass`}
            >
              <div className={styles.statsHeaderRow}>
                <h2
                  className={styles.cardTitle}
                  style={{
                    borderBottom: "none",
                    marginBottom: 0,
                    paddingBottom: 0,
                  }}
                >
                  Trip & Available Hours
                </h2>
                <button
                  onClick={() => {
                    setTripResult(null);
                    fetchPastTrips();
                  }}
                  className={styles.resetBtn}
                >
                  Clear Trip
                </button>
              </div>
              <div className={styles.statsDivider} />

              <div className={styles.statsGrid}>
                <div className={styles.statBox}>
                  <span className={styles.statLabel}>Total Distance</span>
                  <span className={styles.statValue}>
                    {tripResult.trip.totalDistanceMiles} miles
                  </span>
                </div>
                <div className={styles.statBox}>
                  <span className={styles.statLabel}>Net Driving Duration</span>
                  <span className={styles.statValue}>
                    {tripResult.trip.totalDurationHrs.toFixed(1)} hrs
                  </span>
                </div>
              </div>

              <div className={styles.clocksSection}>
                <h3 className={styles.clocksTitle}>
                  Remaining available HOS clocks
                </h3>
                <div className={styles.clocksGrid}>
                  <div
                    className={`${styles.clockBox} ${tripResult.finalClocks?.remainingDrivingHrs < 2 ? styles.clockAlert : ""}`}
                  >
                    <span className={styles.clockValue}>
                      {tripResult.finalClocks?.remainingDrivingHrs || 0}h
                    </span>
                    <span className={styles.clockLabel}>Driving clock</span>
                  </div>
                  <div
                    className={`${styles.clockBox} ${tripResult.finalClocks?.remainingDutyWindowHrs < 2 ? styles.clockAlert : ""}`}
                  >
                    <span className={styles.clockValue}>
                      {tripResult.finalClocks?.remainingDutyWindowHrs || 0}h
                    </span>
                    <span className={styles.clockLabel}>Duty window</span>
                  </div>
                  <div
                    className={`${styles.clockBox} ${tripResult.finalClocks?.remainingCycleHrs < 10 ? styles.clockAlert : ""}`}
                  >
                    <span className={styles.clockValue}>
                      {tripResult.finalClocks?.remainingCycleHrs || 0}h
                    </span>
                    <span className={styles.clockLabel}>8-Day Cycle</span>
                  </div>
                </div>
              </div>
            </section>
          )}
        </div>

        {/* Row 2: Map & Stop Itinerary Timeline */}
        <div className={styles.mainLayoutGrid}>
          {/* Leaflet Map Card */}
          <div className={`${styles.card} ${styles.mapCard} card-glass`}>
            <h2 className={styles.cardTitle}>Interactive Route Map</h2>
            <div className={styles.mapWrapper}>
              <MapContainer
                center={defaultCenter}
                zoom={defaultZoom}
                className={styles.leafletContainer}
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                />

                {tripResult && (
                  <>
                    {/* Draw polyline */}
                    <Polyline
                      positions={tripResult.trip.routeCoordinates.map((c) => [
                        c[1],
                        c[0],
                      ])}
                      color="#06b6d4"
                      weight={4}
                      opacity={0.8}
                    />

                    {/* Fit map boundaries */}
                    <ChangeMapBounds
                      coordinates={tripResult.trip.routeCoordinates}
                      setMap={setMapRef}
                    />

                    {/* Render color coded stops marker pins */}
                    {tripResult.stops.map((stop, index) => {
                      // Perform strict coordinates validation to prevent Leaflet crashes
                      if (
                        !stop.coordinates ||
                        stop.coordinates.length < 2 ||
                        stop.coordinates[0] === undefined ||
                        stop.coordinates[1] === undefined ||
                        isNaN(stop.coordinates[0]) ||
                        isNaN(stop.coordinates[1])
                      ) {
                        return null;
                      }
                      const dateObj = new Date(stop.time);
                      const formattedTime = dateObj.toLocaleTimeString(
                        "en-US",
                        {
                          month: "2-digit",
                          day: "2-digit",
                          hour: "2-digit",
                          minute: "2-digit",
                          hour12: false,
                          timeZone: "UTC",
                        },
                      );

                      return (
                        <Marker
                          key={`marker-${index}`}
                          position={[stop.coordinates[1], stop.coordinates[0]]}
                          icon={createMarkerIcon(stop.type)}
                        >
                          <Popup>
                            <div className={styles.mapPopup}>
                              <h4 className={styles.popupType}>
                                {stop.type.replace("_", " ")}
                              </h4>
                              <p className={styles.popupName}>{stop.name}</p>
                              <p className={styles.popupTime}>
                                {formattedTime} (UTC)
                              </p>
                            </div>
                          </Popup>
                        </Marker>
                      );
                    })}
                  </>
                )}
              </MapContainer>

              {/* Floating Fit Bounds control */}
              {tripResult && tripResult.trip.routeCoordinates.length > 0 && (
                <button
                  onClick={() => {
                    if (mapRef) {
                      const bounds = L.latLngBounds(
                        tripResult.trip.routeCoordinates.map((c) => [
                          c[1],
                          c[0],
                        ]),
                      );
                      mapRef.fitBounds(bounds, { padding: [50, 50] });
                    }
                  }}
                  className={styles.fitBoundsBtn}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{ marginRight: "6px" }}
                  >
                    <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"></path>
                  </svg>
                  Fit Route to Frame
                </button>
              )}

              {/* Floating Map Legend Overlay */}
              {tripResult && (
                <div className={styles.mapLegend}>
                  <h4 className={styles.legendTitle}>Stops Legend</h4>
                  <div className={styles.legendGrid}>
                    <div className={styles.legendItem}>
                      {renderLegendIcon('START')}
                      <span>Start</span>
                    </div>
                    <div className={styles.legendItem}>
                      {renderLegendIcon('PICKUP')}
                      <span>Pickup</span>
                    </div>
                    <div className={styles.legendItem}>
                      {renderLegendIcon('DROPOFF')}
                      <span>Drop-off</span>
                    </div>
                    <div className={styles.legendItem}>
                      {renderLegendIcon('BREAK')}
                      <span>30m Break</span>
                    </div>
                    <div className={styles.legendItem}>
                      {renderLegendIcon('RESTART')}
                      <span>34h Reset</span>
                    </div>
                    <div className={styles.legendItem}>
                      {renderLegendIcon('REST')}
                      <span>Overnight</span>
                    </div>
                    <div className={styles.legendItem}>
                      {renderLegendIcon('FUEL')}
                      <span>Fuel Stop</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Stops Itinerary Side panel */}
          <div className={`${styles.card} ${styles.timelineCard} card-glass`}>
            <h2 className={styles.cardTitle}>Planned Stops Itinerary</h2>
            <div className={styles.timelineList}>
              {!tripResult ? (
                <div className={styles.timelineEmpty}>
                  Enter trip inputs and submit to generate chronological route
                  stops.
                </div>
              ) : (
                tripResult.stops.map((stop, idx) => {
                  const dateObj = new Date(stop.time);
                  const formattedTime = dateObj.toLocaleTimeString("en-US", {
                    hour: "2-digit",
                    minute: "2-digit",
                    hour12: false,
                    timeZone: "UTC",
                  });

                  const formattedDate = dateObj.toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    timeZone: "UTC",
                  });

                  return (
                    <div
                      key={`timeline-${idx}`}
                      className={styles.timelineItem}
                    >
                      <div className={styles.timelineBadgeWrapper}>
                        <div
                          className={`${styles.timelineBadge} ${styles[`badge_${stop.type}`]}`}
                        />
                        {idx < tripResult.stops.length - 1 && (
                          <div className={styles.timelineLine} />
                        )}
                      </div>
                      <div className={styles.timelineDetails}>
                        <div className={styles.timelineTimeRow}>
                          <span className={styles.timelineTime}>
                            {formattedTime} ({formattedDate})
                          </span>
                          <span className={styles.timelineTag}>
                            {stop.type}
                          </span>
                        </div>
                        <p className={styles.timelineLocation}>{stop.name}</p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Row 3: Daily Logs View */}
        {tripResult && (
          <section className={styles.logsViewSection}>
            <div className={styles.daySelectorHeader}>
              <h2 className={styles.logsSectionTitle}>
                Generated Hours of Service (HOS) Log sheets
              </h2>
              <div className={styles.dayTabs}>
                {tripResult.dailyLogs.map((log, index) => {
                  const date = new Date(log.logDate);
                  const dateStr = date.toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    timeZone: "UTC",
                  });
                  return (
                    <button
                      key={`tab-${index}`}
                      onClick={() => setSelectedDayIdx(index)}
                      className={`${styles.tabBtn} ${selectedDayIdx === index ? styles.activeTab : ""}`}
                    >
                      Day {index + 1} ({dateStr})
                    </button>
                  );
                })}

                <button
                  onClick={handlePrintAll}
                  className={styles.printAllBtn}
                  style={{
                    marginLeft: "1.5rem",
                    display: "flex",
                    alignItems: "center",
                    background: "var(--color-primary-glow)",
                    color: "var(--color-primary)",
                    border: "1px solid var(--color-primary)",
                    padding: "0.5rem 1rem",
                    borderRadius: "var(--radius-sm)",
                    fontWeight: "600",
                    fontSize: "0.825rem",
                    cursor: "pointer",
                    transition: "all var(--transition-fast)",
                  }}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{ marginRight: "6px" }}
                  >
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                    <polyline points="7 10 12 15 17 10"></polyline>
                    <line x1="12" y1="15" x2="12" y2="3"></line>
                  </svg>
                  Print All Days (PDF)
                </button>
              </div>
            </div>

            <div className="main-preview-log">
              <div className={styles.logSheetHeader}>
                Day {selectedDayIdx + 1} (
                {new Date(
                  tripResult.dailyLogs[selectedDayIdx].logDate,
                ).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  timeZone: "UTC",
                })}
                )
              </div>
              <div className="print-day-header">
                Day {selectedDayIdx + 1} (
                {new Date(
                  tripResult.dailyLogs[selectedDayIdx].logDate,
                ).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  timeZone: "UTC",
                })}
                )
              </div>
              <LogGrid
                log={tripResult.dailyLogs[selectedDayIdx]}
                driverName={user.email.split("@")[0].toUpperCase()}
                carrierName={user.carrierName}
                truckNumber={user.truckNumber}
                trailerNumber={user.trailerNumber}
                mainOfficeAddress={user.mainOfficeAddress}
              />
            </div>
          </section>
        )}
      </main>

      {/* Hidden Batch Print All Daily Logs (Rendered outside main plannerContainer to avoid print hiding) */}
      {tripResult && (
        <div className="print-all-logs-container">
          {tripResult.dailyLogs.map((log, idx) => {
            const date = new Date(log.logDate);
            const dateStr = date.toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              timeZone: "UTC",
            });
            return (
              <div
                key={`print-all-wrapper-${idx}`}
                className="print-log-page-wrapper"
              >
                <div className="print-day-header">
                  Day {idx + 1} ({dateStr})
                </div>
                <LogGrid
                  log={log}
                  driverName={
                    user ? user.email.split("@")[0].toUpperCase() : "DRIVER"
                  }
                  carrierName={user ? user.carrierName : "CARRIER"}
                  truckNumber={user ? user.truckNumber : "TRUCK"}
                  trailerNumber={user ? user.trailerNumber : "TRAILER"}
                  mainOfficeAddress={user ? user.mainOfficeAddress : ""}
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Planner;
