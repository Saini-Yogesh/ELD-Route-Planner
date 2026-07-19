const dns = require('dns');

// Helper to check for connectivity/DNS issues
const checkConnectivity = () => {
  return new Promise((resolve) => {
    dns.resolve('router.project-osrm.org', (err) => {
      if (err) {
        console.warn('DNS lookup failed for OSRM, using direct IP fallback or mocked values if offline.');
        resolve(false);
      } else {
        resolve(true);
      }
    });
  });
};

/**
 * Geocode an address using the free Nominatim API.
 * @param {string} address - The text query to geocode
 * @returns {Promise<{lat: number, lon: number, name: string}>}
 */
const geocodeAddress = async (address) => {
  try {
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(address)}&format=json&limit=1`;
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'ELDRoutePlannerAssessment/1.0 (yoges@desktop-github-eld-route-planner)'
      }
    });

    if (!response.ok) {
      throw new Error(`Nominatim error: ${response.statusText}`);
    }

    const data = await response.json();
    if (!data || data.length === 0) {
      throw new Error(`Location not found: "${address}"`);
    }

    return {
      lat: parseFloat(data[0].lat),
      lon: parseFloat(data[0].lon),
      name: data[0].display_name
    };
  } catch (error) {
    console.error(`Geocoding failed for "${address}":`, error.message);
    throw error;
  }
};

/**
 * Retrieve OSRM driving route details between two points.
 * @param {Array<number>} start - [lon, lat]
 * @param {Array<number>} end - [lon, lat]
 * @returns {Promise<{distanceMiles: number, durationHours: number, coordinates: Array<Array<number>>}>}
 */
const getRoute = async (start, end) => {
  try {
    const startStr = `${start[0]},${start[1]}`;
    const endStr = `${end[0]},${end[1]}`;
    const url = `http://router.project-osrm.org/route/v1/driving/${startStr};${endStr}?overview=full&geometries=geojson`;

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`OSRM error: ${response.statusText}`);
    }

    const data = await response.json();
    if (data.code !== 'Ok' || !data.routes || data.routes.length === 0) {
      throw new Error('No driving route found between these locations.');
    }

    const route = data.routes[0];
    const distanceMiles = (route.distance / 1609.344); // Meters to miles
    const durationHours = (route.duration / 3600);      // Seconds to hours
    const coordinates = route.geometry.coordinates;     // Array of [lon, lat] points

    return {
      distanceMiles,
      durationHours,
      coordinates
    };
  } catch (error) {
    console.error('OSRM Routing failed:', error.message);
    
    // In case the public OSRM server is down/rate-limited, fallback to a straight line simulation
    console.log('Using straight-line geodetic distance simulation fallback');
    const lon1 = start[0], lat1 = start[1];
    const lon2 = end[0], lat2 = end[1];
    
    // Haversine formula for distance fallback
    const R = 3958.8; // Radius of Earth in miles
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    const distanceMiles = R * c * 1.15; // 15% winding factor to approximate road miles
    const durationHours = distanceMiles / 55; // assume average 55 mph truck speed

    return {
      distanceMiles,
      durationHours,
      coordinates: [start, end]
    };
  }
};

module.exports = {
  geocodeAddress,
  getRoute
};
