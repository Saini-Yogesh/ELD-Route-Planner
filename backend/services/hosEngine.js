// FMCSA Hours of Service (HOS) rules simulation engine.
const getIntermediateLocation = (remainingTime, totalTime, routeCoords) => {
  if (!routeCoords || routeCoords.length === 0) return '';
  const fraction = 1 - (remainingTime / totalTime);
  const idx = Math.min(
    Math.floor(fraction * routeCoords.length),
    routeCoords.length - 1
  );
  const coord = routeCoords[idx];
  return `LngLat(${coord[0].toFixed(4)}, ${coord[1].toFixed(4)})`;
};

// Generates chronological timeline events by simulating driving and rest phases.
const generateTimeline = async (
  startLocationName,
  pickupLocationName,
  dropoffLocationName,
  startCycleUsedHrs,
  route1,
  route2
) => {
  const events = [];
  const markers = [];

  // Start shift at 06:00 AM on July 19, 2026
  let currentTime = new Date('2026-07-19T06:00:00Z');

  // HOS clock trackers (in decimal hours)
  let drivingClock = 0;       // Max 11 hours driving
  let dutyWindowClock = 0;    // Max 14 hours workday limit
  let breakClock = 0;         // Max 8 hours before 30-min break
  let cycleClock = parseFloat(startCycleUsedHrs) || 0; // Max 70 hours in 8 days
  let milesSinceLastFuel = 0;
  let windowActive = false;

  const addEvent = (status, durationHrs, locationName, remarkText, coordinates = null) => {
    if (durationHrs <= 0) return;
    const startTime = new Date(currentTime);
    const endTime = new Date(startTime.getTime() + durationHrs * 3600 * 1000);

    currentTime = endTime;

    // Merge adjacent events with same status at same location to prevent fragmentation
    if (events.length > 0) {
      const last = events[events.length - 1];
      if (
        last.status === status &&
        last.locationName === locationName &&
        last.remarkText === remarkText
      ) {
        last.endTime = endTime;
        return;
      }
    }

    events.push({
      status,
      startTime,
      endTime,
      locationName,
      remarkText,
      coordinates
    });
  };

  // Seed with off-duty time from midnight until morning shift starts
  const startDayMidnight = new Date('2026-07-19T00:00:00Z');
  events.push({
    status: 'OFF_DUTY',
    startTime: startDayMidnight,
    endTime: new Date('2026-07-19T06:00:00Z'),
    locationName: startLocationName,
    remarkText: 'Off Duty resting'
  });

  // --- Segment 1: Terminal to Shipper ---
  markers.push({
    type: 'START',
    name: startLocationName,
    coordinates: route1.coordinates[0],
    time: new Date(currentTime)
  });

  if (route1.distanceMiles > 0) {
    const T = route1.durationHours;
    const D = route1.distanceMiles;
    const speed = D / T;
    const DT = 5 / 60; // 5-minute simulation steps
    let remainingTime = T;

    while (remainingTime > 0) {
      const step = Math.min(DT, remainingTime);

      // 70-hour weekly limit check
      if (cycleClock + step >= 70) {
        const fraction = 1 - (remainingTime / T);
        const idx = Math.floor(fraction * route1.coordinates.length);
        const coord = route1.coordinates[Math.min(idx, route1.coordinates.length - 1)];
        const loc = `Route 1 - Mile ${Math.floor(D * fraction)}`;

        markers.push({
          type: 'RESTART',
          name: `34-Hour Restart at ${loc}`,
          coordinates: coord,
          time: new Date(currentTime)
        });

        addEvent('OFF_DUTY', 34, loc, '34-Hour Restart (70-Hour Limit)', coord);
        drivingClock = 0;
        dutyWindowClock = 0;
        breakClock = 0;
        cycleClock = 0;
        windowActive = false;
        continue;
      }

      // 14-hour duty day check
      if (!windowActive) {
        windowActive = true;
        dutyWindowClock = 0;
      }
      if (dutyWindowClock + step >= 14) {
        const fraction = 1 - (remainingTime / T);
        const idx = Math.floor(fraction * route1.coordinates.length);
        const coord = route1.coordinates[Math.min(idx, route1.coordinates.length - 1)];
        const loc = `Route 1 - Mile ${Math.floor(D * fraction)}`;

        markers.push({
          type: 'REST',
          name: `10-Hour Rest at ${loc}`,
          coordinates: coord,
          time: new Date(currentTime)
        });

        addEvent('SLEEPER', 10, loc, '10-Hour Daily Rest (14-Hour Limit)', coord);
        drivingClock = 0;
        dutyWindowClock = 0;
        breakClock = 0;
        windowActive = false;
        continue;
      }

      // 11-hour driving limit check
      if (drivingClock + step >= 11) {
        const fraction = 1 - (remainingTime / T);
        const idx = Math.floor(fraction * route1.coordinates.length);
        const coord = route1.coordinates[Math.min(idx, route1.coordinates.length - 1)];
        const loc = `Route 1 - Mile ${Math.floor(D * fraction)}`;

        markers.push({
          type: 'REST',
          name: `10-Hour Rest at ${loc}`,
          coordinates: coord,
          time: new Date(currentTime)
        });

        addEvent('SLEEPER', 10, loc, '10-Hour Daily Rest (11-Hour Limit)', coord);
        drivingClock = 0;
        dutyWindowClock = 0;
        breakClock = 0;
        windowActive = false;
        continue;
      }

      // 8-hour consecutive driving break check
      if (breakClock + step >= 8) {
        const fraction = 1 - (remainingTime / T);
        const idx = Math.floor(fraction * route1.coordinates.length);
        const coord = route1.coordinates[Math.min(idx, route1.coordinates.length - 1)];
        const loc = `Route 1 - Mile ${Math.floor(D * fraction)}`;

        markers.push({
          type: 'BREAK',
          name: `30-Min Break at ${loc}`,
          coordinates: coord,
          time: new Date(currentTime)
        });

        addEvent('OFF_DUTY', 0.5, loc, '30-Minute Rest Break', coord);
        breakClock = 0;
        dutyWindowClock += 0.5; // Counts against the 14-hour workday
        continue;
      }

      // Auto-inject fuel stop every 1000 miles
      const stepDistance = speed * step;
      if (milesSinceLastFuel + stepDistance >= 1000) {
        const fraction = 1 - (remainingTime / T);
        const idx = Math.floor(fraction * route1.coordinates.length);
        const coord = route1.coordinates[Math.min(idx, route1.coordinates.length - 1)];
        const loc = `Route 1 - Fuel Station`;

        markers.push({
          type: 'FUEL',
          name: 'Fuel Stop',
          coordinates: coord,
          time: new Date(currentTime)
        });

        addEvent('ON_DUTY_ND', 0.5, loc, 'Fueling CMV', coord);
        milesSinceLastFuel = 0;
        breakClock = 0; // Fueling counts as non-driving, resets 8h clock
        dutyWindowClock += 0.5;
        cycleClock += 0.5;
        continue;
      }

      const fraction = 1 - (remainingTime / T);
      const idx = Math.floor(fraction * route1.coordinates.length);
      const coord = route1.coordinates[Math.min(idx, route1.coordinates.length - 1)];
      addEvent('DRIVING', step, startLocationName, 'Driving to Pickup', coord);

      drivingClock += step;
      dutyWindowClock += step;
      breakClock += step;
      cycleClock += step;
      milesSinceLastFuel += stepDistance;
      remainingTime -= step;
    }
  }

  // --- Segment 2: Cargo Loading at Pickup ---
  markers.push({
    type: 'PICKUP',
    name: pickupLocationName,
    coordinates: route2.coordinates[0],
    time: new Date(currentTime)
  });

  if (!windowActive) {
    windowActive = true;
    dutyWindowClock = 0;
  }
  addEvent('ON_DUTY_ND', 1.0, pickupLocationName, 'Loading cargo');
  dutyWindowClock += 1.0;
  cycleClock += 1.0;
  breakClock = 0;

  // --- Segment 3: Route to Receiver ---
  if (route2.distanceMiles > 0) {
    const T = route2.durationHours;
    const D = route2.distanceMiles;
    const speed = D / T;
    const DT = 5 / 60;
    let remainingTime = T;

    while (remainingTime > 0) {
      const step = Math.min(DT, remainingTime);

      // 70-hour weekly limit check
      if (cycleClock + step >= 70) {
        const fraction = 1 - (remainingTime / T);
        const idx = Math.floor(fraction * route2.coordinates.length);
        const coord = route2.coordinates[Math.min(idx, route2.coordinates.length - 1)];
        const loc = `Route 2 - Mile ${Math.floor(D * fraction)}`;

        markers.push({
          type: 'RESTART',
          name: `34-Hour Restart at ${loc}`,
          coordinates: coord,
          time: new Date(currentTime)
        });

        addEvent('OFF_DUTY', 34, loc, '34-Hour Restart (70-Hour Limit)', coord);
        drivingClock = 0;
        dutyWindowClock = 0;
        breakClock = 0;
        cycleClock = 0;
        windowActive = false;
        continue;
      }

      // 14-hour workday check
      if (dutyWindowClock + step >= 14) {
        const fraction = 1 - (remainingTime / T);
        const idx = Math.floor(fraction * route2.coordinates.length);
        const coord = route2.coordinates[Math.min(idx, route2.coordinates.length - 1)];
        const loc = `Route 2 - Mile ${Math.floor(D * fraction)}`;

        markers.push({
          type: 'REST',
          name: `10-Hour Rest at ${loc}`,
          coordinates: coord,
          time: new Date(currentTime)
        });

        addEvent('SLEEPER', 10, loc, '10-Hour Daily Rest (14-Hour Limit)', coord);
        drivingClock = 0;
        dutyWindowClock = 0;
        breakClock = 0;
        windowActive = false;
        continue;
      }

      // 11-hour driving limit check
      if (drivingClock + step >= 11) {
        const fraction = 1 - (remainingTime / T);
        const idx = Math.floor(fraction * route2.coordinates.length);
        const coord = route2.coordinates[Math.min(idx, route2.coordinates.length - 1)];
        const loc = `Route 2 - Mile ${Math.floor(D * fraction)}`;

        markers.push({
          type: 'REST',
          name: `10-Hour Rest at ${loc}`,
          coordinates: coord,
          time: new Date(currentTime)
        });

        addEvent('SLEEPER', 10, loc, '10-Hour Daily Rest (11-Hour Limit)', coord);
        drivingClock = 0;
        dutyWindowClock = 0;
        breakClock = 0;
        windowActive = false;
        continue;
      }

      // 8-hour consecutive driving check
      if (breakClock + step >= 8) {
        const fraction = 1 - (remainingTime / T);
        const idx = Math.floor(fraction * route2.coordinates.length);
        const coord = route2.coordinates[Math.min(idx, route2.coordinates.length - 1)];
        const loc = `Route 2 - Mile ${Math.floor(D * fraction)}`;

        markers.push({
          type: 'BREAK',
          name: `30-Min Break at ${loc}`,
          coordinates: coord,
          time: new Date(currentTime)
        });

        addEvent('OFF_DUTY', 0.5, loc, '30-Minute Rest Break', coord);
        breakClock = 0;
        dutyWindowClock += 0.5;
        continue;
      }

      // Fuel check
      const stepDistance = speed * step;
      if (milesSinceLastFuel + stepDistance >= 1000) {
        const fraction = 1 - (remainingTime / T);
        const idx = Math.floor(fraction * route2.coordinates.length);
        const coord = route2.coordinates[Math.min(idx, route2.coordinates.length - 1)];
        const loc = `Route 2 - Fuel Station`;

        markers.push({
          type: 'FUEL',
          name: 'Fuel Stop',
          coordinates: coord,
          time: new Date(currentTime)
        });

        addEvent('ON_DUTY_ND', 0.5, loc, 'Fueling CMV', coord);
        milesSinceLastFuel = 0;
        breakClock = 0;
        dutyWindowClock += 0.5;
        cycleClock += 0.5;
        continue;
      }

      const fraction = 1 - (remainingTime / T);
      const idx = Math.floor(fraction * route2.coordinates.length);
      const coord = route2.coordinates[Math.min(idx, route2.coordinates.length - 1)];
      addEvent('DRIVING', step, pickupLocationName, 'Driving to Drop-off', coord);

      drivingClock += step;
      dutyWindowClock += step;
      breakClock += step;
      cycleClock += step;
      milesSinceLastFuel += stepDistance;
      remainingTime -= step;
    }
  }

  // --- Segment 4: Cargo Unloading at Drop-off ---
  markers.push({
    type: 'DROPOFF',
    name: dropoffLocationName,
    coordinates: route2.coordinates[route2.coordinates.length - 1],
    time: new Date(currentTime)
  });

  addEvent('ON_DUTY_ND', 1.0, dropoffLocationName, 'Unloading cargo');
  dutyWindowClock += 1.0;
  cycleClock += 1.0;

  // Fill the remainder of the calendar day with off-duty time
  const finalTime = new Date(currentTime);
  const endOfDay = new Date(finalTime);
  endOfDay.setUTCHours(24, 0, 0, 0);
  const trailingHrs = (endOfDay.getTime() - finalTime.getTime()) / (1000 * 3600);
  if (trailingHrs > 0) {
    addEvent('OFF_DUTY', trailingHrs, dropoffLocationName, 'Off Duty completed trip');
  }

  return {
    events,
    markers,
    finalClocks: {
      remainingDrivingHrs: parseFloat(Math.max(11 - drivingClock, 0).toFixed(2)),
      remainingDutyWindowHrs: parseFloat(Math.max(14 - dutyWindowClock, 0).toFixed(2)),
      remainingCycleHrs: parseFloat(Math.max(70 - cycleClock, 0).toFixed(2))
    }
  };
};

// Slices continuous simulation events into midnight-to-midnight daily log sheets.
const splitEventsByDay = (events, startCycleUsedHrs) => {
  if (events.length === 0) return [];

  const dayLogs = [];
  const startDay = new Date(events[0].startTime);
  startDay.setUTCHours(0, 0, 0, 0);

  const lastEventEndTime = new Date(events[events.length - 1].endTime).getTime();
  const endDay = new Date(lastEventEndTime - 1);
  endDay.setUTCHours(0, 0, 0, 0);

  const dailyOnDutyHrsList = [];
  const dayDuration = 24 * 3600 * 1000;
  const numDays = Math.ceil((endDay.getTime() - startDay.getTime()) / dayDuration) + 1;

  for (let d = 0; d < numDays; d++) {
    const currentDayStart = new Date(startDay.getTime() + d * dayDuration);
    const currentDayEnd = new Date(currentDayStart.getTime() + dayDuration);

    const dayEvents = [];
    let dayMiles = 0;
    let dayOnDutyHrs = 0;

    for (const e of events) {
      const eStart = new Date(e.startTime);
      const eEnd = new Date(e.endTime);

      if (eEnd <= currentDayStart || eStart >= currentDayEnd) {
        continue;
      }

      const clipStart = eStart < currentDayStart ? currentDayStart : eStart;
      const clipEnd = eEnd > currentDayEnd ? currentDayEnd : eEnd;
      const durationHours = (clipEnd.getTime() - clipStart.getTime()) / (3600 * 1000);

      if (durationHours > 0) {
        dayEvents.push({
          status: e.status,
          startTime: clipStart,
          endTime: clipEnd,
          locationName: e.locationName,
          remarkText: e.remarkText,
          durationHours,
          coordinates: e.coordinates
        });

        if (e.status === 'DRIVING' || e.status === 'ON_DUTY_ND') {
          dayOnDutyHrs += durationHours;
          if (e.status === 'DRIVING') {
            dayMiles += durationHours * 50; // speed approximation for miles calculation
          }
        }
      }
    }

    dailyOnDutyHrsList.push(dayOnDutyHrs);

    // Build rolling HOS recap
    const parsedStartCycle = parseFloat(startCycleUsedHrs) || 0;
    const prevDaysWorked = [5, 5, 5, 5, 5, 5, 5];
    const totalBaseline = prevDaysWorked.reduce((a, b) => a + b, 0);
    const scale = totalBaseline > 0 ? (parsedStartCycle / totalBaseline) : 0;
    const history = prevDaysWorked.map(v => v * scale);

    const fullOnDutyHistory = [...history, ...dailyOnDutyHrsList.slice(0, d + 1)];

    // Rolling cycle totals
    const last8Days = fullOnDutyHistory.slice(-8);
    const totalHoursLast8Days = last8Days.reduce((a, b) => a + b, 0);

    const last7Days = fullOnDutyHistory.slice(-7);
    const hoursWorkedLast7Days = last7Days.reduce((a, b) => a + b, 0);

    // Sliding availability window
    const next7DaysExcludingOldest = fullOnDutyHistory.slice(-7);
    const sumForTomorrowAvailability = next7DaysExcludingOldest.reduce((a, b) => a + b, 0);
    const hoursAvailableTomorrow = Math.max(70 - sumForTomorrowAvailability, 0);

    dayLogs.push({
      logDate: currentDayStart,
      totalMilesDriven: Math.round(dayMiles),
      dutyStatusEvents: dayEvents,
      recap: {
        hoursWorkedToday: parseFloat(dayOnDutyHrs.toFixed(2)),
        hoursWorkedLast7Days: parseFloat(hoursWorkedLast7Days.toFixed(2)),
        totalHoursLast8Days: parseFloat(totalHoursLast8Days.toFixed(2)),
        hoursAvailableTomorrow: parseFloat(hoursAvailableTomorrow.toFixed(2))
      }
    });
  }

  return dayLogs;
};

module.exports = {
  generateTimeline,
  splitEventsByDay
};
