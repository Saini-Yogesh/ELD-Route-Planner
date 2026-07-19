const Trip = require('../models/Trip');
const DailyLog = require('../models/DailyLog');
const { geocodeAddress, getRoute } = require('../services/osrmService');
const { generateTimeline, splitEventsByDay } = require('../services/hosEngine');
const { tripPlanSchema } = require('../validations/tripValidation');

// Handle planning request: geocodes addresses, fetches route geometries, runs simulation, and saves logs.
const planTrip = async (req, res, next) => {
  try {
    const { error, value } = tripPlanSchema.validate(req.body);
    if (error) {
      res.status(400);
      return next(new Error(error.details[0].message));
    }

    const { currentLocation, pickupLocation, dropoffLocation, currentCycleUsedHrs } = value;

    // Convert address strings to coordinates using geocoding service
    console.log(`Geocoding locations: Current: "${currentLocation}", Pickup: "${pickupLocation}", Drop-off: "${dropoffLocation}"`);
    let currentGeocoded, pickupGeocoded, dropoffGeocoded;
    try {
      currentGeocoded = await geocodeAddress(currentLocation);
      pickupGeocoded = await geocodeAddress(pickupLocation);
      dropoffGeocoded = await geocodeAddress(dropoffLocation);
    } catch (err) {
      res.status(400);
      return next(new Error(`Geocoding error: ${err.message}`));
    }

    const startCoords = [currentGeocoded.lon, currentGeocoded.lat];
    const pickupCoords = [pickupGeocoded.lon, pickupGeocoded.lat];
    const dropoffCoords = [dropoffGeocoded.lon, dropoffGeocoded.lat];

    // Fetch routing layouts and distances from OSRM
    console.log('Fetching OSRM routes...');
    let route1, route2;
    try {
      route1 = await getRoute(startCoords, pickupCoords);
      route2 = await getRoute(pickupCoords, dropoffCoords);
    } catch (err) {
      res.status(500);
      return next(new Error(`OSRM Routing error: ${err.message}`));
    }

    // Simulate FMCSA schedule rules
    console.log('Simulating Hours of Service rules...');
    const { events, markers, finalClocks } = await generateTimeline(
      currentLocation,
      pickupLocation,
      dropoffLocation,
      currentCycleUsedHrs,
      route1,
      route2
    );

    // Group timeline intervals into calendar-day logs
    const dailyLogsData = splitEventsByDay(events, currentCycleUsedHrs);

    const totalDistanceMiles = route1.distanceMiles + route2.distanceMiles;
    const totalDurationHrs = route1.durationHours + route2.durationHours;

    // Combine route segments into a single coordinate array for map display
    const combinedCoordinates = [...route1.coordinates, ...route2.coordinates];

    // Save primary trip record
    const trip = await Trip.create({
      userId: req.user._id,
      startLocationName: currentLocation,
      pickupLocationName: pickupLocation,
      dropoffLocationName: dropoffLocation,
      startCycleUsedHrs: currentCycleUsedHrs,
      totalDistanceMiles: parseFloat(totalDistanceMiles.toFixed(2)),
      totalDurationHrs: parseFloat(totalDurationHrs.toFixed(2)),
      routeCoordinates: combinedCoordinates,
      stops: markers,
      finalClocks
    });

    // Save individual daily sheets
    const dailyLogsSaved = [];
    const shippingDocumentNumber = `SHIP-${Math.floor(100000 + Math.random() * 900000)}`;

    for (const log of dailyLogsData) {
      const savedLog = await DailyLog.create({
        tripId: trip._id,
        logDate: log.logDate,
        totalMilesDriven: log.totalMilesDriven,
        shippingDocumentNumber,
        dutyStatusEvents: log.dutyStatusEvents.map(evt => ({
          status: evt.status,
          startTime: evt.startTime,
          endTime: evt.endTime,
          locationName: evt.locationName,
          remarkText: evt.remarkText
        })),
        recap: log.recap
      });
      dailyLogsSaved.push(savedLog);
    }

    res.status(201).json({
      trip,
      stops: markers,
      dailyLogs: dailyLogsSaved,
      finalClocks
    });

  } catch (error) {
    next(error);
  }
};

// Retrieve history list of planned routes
const getUserTrips = async (req, res, next) => {
  try {
    const trips = await Trip.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json(trips);
  } catch (error) {
    next(error);
  }
};

// Fetch logs associated with a specific trip ID
const getTripLogs = async (req, res, next) => {
  try {
    const trip = await Trip.findOne({ _id: req.params.tripId, userId: req.user._id });
    if (!trip) {
      res.status(404);
      return next(new Error('Trip not found or unauthorized'));
    }

    const logs = await DailyLog.find({ tripId: req.params.tripId }).sort({ logDate: 1 });
    res.json(logs);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  planTrip,
  getUserTrips,
  getTripLogs
};
