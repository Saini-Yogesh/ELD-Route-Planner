import React from 'react';
import styles from './LogGrid.module.css';

const LogGrid = ({ log, driverName, carrierName, truckNumber, trailerNumber, mainOfficeAddress }) => {
  if (!log) return null;

  const { logDate, totalMilesDriven, shippingDocumentNumber, dutyStatusEvents, recap } = log;

  // Extract date variables for DOT header
  const dateObj = new Date(logDate);
  const month = String(dateObj.getUTCMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getUTCDate()).padStart(2, '0');
  const year = String(dateObj.getUTCFullYear());

  const formattedDate = `${month}/${day}/${year}`;

  const format24hTime = (timeString) => {
    const d = new Date(timeString);
    const hours = String(d.getUTCHours()).padStart(2, '0');
    const minutes = String(d.getUTCMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
  };


  // SVG grid settings
  const width = 960;
  const height = 350; // Increased height to support remarks ticking and diagonal text
  const gridLeft = 130;
  const gridRight = 910;
  const gridWidth = gridRight - gridLeft; // 780px
  const gridTop = 40;
  const gridBottom = 180;
  const gridHeight = gridBottom - gridTop; // 140px
  const rowHeight = gridHeight / 4;

  const getRowY = (status) => {
    switch (status) {
      case 'OFF_DUTY':
        return gridTop + rowHeight * 0.5; // Y = 57.5
      case 'SLEEPER':
        return gridTop + rowHeight * 1.5; // Y = 92.5
      case 'DRIVING':
        return gridTop + rowHeight * 2.5; // Y = 127.5
      case 'ON_DUTY_ND':
        return gridTop + rowHeight * 3.5; // Y = 162.5
      default:
        return gridTop + rowHeight * 0.5;
    }
  };

  // Convert time to X coordinate
  const getX = (timeString) => {
    const time = new Date(timeString);
    const logDateObj = new Date(logDate);
    
    // If boundary wraps into the next day, map to the far right (24:00)
    if (time.getUTCDate() !== logDateObj.getUTCDate()) {
      return gridLeft + gridWidth;
    }

    const hours = time.getUTCHours();
    const minutes = time.getUTCMinutes();
    const seconds = time.getUTCSeconds();
    const fractionOfDay = (hours * 3600 + minutes * 60 + seconds) / 86400;
    return gridLeft + fractionOfDay * gridWidth;
  };

  // Calculate total hours for each state
  const statusTotals = {
    OFF_DUTY: 0,
    SLEEPER: 0,
    DRIVING: 0,
    ON_DUTY_ND: 0
  };

  dutyStatusEvents.forEach((evt) => {
    const duration = evt.durationHours !== undefined && !isNaN(evt.durationHours)
      ? evt.durationHours
      : (new Date(evt.endTime).getTime() - new Date(evt.startTime).getTime()) / (3600 * 1000);
    statusTotals[evt.status] += duration;
  });

  // Build the continuous grid path points
  const points = [];
  dutyStatusEvents.forEach((evt, idx) => {
    const startX = getX(evt.startTime);
    const endX = getX(evt.endTime);
    const y = getRowY(evt.status);

    if (idx === 0) {
      points.push({ x: startX, y });
    } else {
      // Connect vertically from the previous status level to the new one
      const prevPoint = points[points.length - 1];
      points.push({ x: startX, y: prevPoint.y });
      points.push({ x: startX, y });
    }
    points.push({ x: endX, y });
  });

  // Construct points string for <polyline>
  const polylinePoints = points.map(pt => `${pt.x},${pt.y}`).join(' ');

  // SVG grid lines (24 hours and quarter hours)
  const gridLines = [];
  const hourLabels = [];

  for (let i = 0; i <= 24; i++) {
    const fraction = i / 24;
    const x = gridLeft + fraction * gridWidth;

    // Hour label
    let label = '';
    if (i === 0 || i === 24) label = 'M';
    else if (i === 12) label = 'N';
    else label = i > 12 ? (i - 12).toString() : i.toString();

    hourLabels.push(
      <text key={`lbl-${i}`} x={x} y={gridTop - 10} className={styles.gridText} textAnchor="middle">
        {label}
      </text>
    );

    // Thick line for hour boundaries
    gridLines.push(
      <line
        key={`hr-ln-${i}`}
        x1={x}
        y1={gridTop}
        x2={x}
        y2={gridBottom}
        className={styles.hourLine}
      />
    );

    // Thin lines for quarter-hour intervals
    if (i < 24) {
      for (let q = 1; q <= 3; q++) {
        const qFraction = (i + q * 0.25) / 24;
        const qx = gridLeft + qFraction * gridWidth;
        gridLines.push(
          <line
            key={`q-ln-${i}-${q}`}
            x1={qx}
            y1={gridTop}
            x2={qx}
            y2={gridBottom}
            className={styles.quarterLine}
          />
        );
      }
    }
  }

  // Filter status changes for remarks ticks at the bottom
  const remarkEvents = dutyStatusEvents.filter((evt, index) => {
    // Keep events that have comments or represent a status change (except the initial day filler)
    if (index === 0) return false;
    return evt.remarkText && evt.remarkText.trim() !== '';
  });

  return (
    <div className={`${styles.logContainer} print-log`}>
      {/* Paper-styled DOT Header */}
      <div className={styles.paperLogHeader}>
        <div className={styles.dotRowTop}>
          <div className={styles.dotLeft}>U.S. DEPARTMENT OF TRANSPORTATION</div>
          <div className={styles.dotCenter}>
            <div className={styles.mainTitle}>DRIVER'S DAILY LOG</div>
            <div className={styles.subTitle}>(ONE CALENDAR DAY — 24 HOURS)</div>
          </div>
          <div className={styles.dotRight}>
            <div>ORIGINAL — Submit to carrier within 13 days</div>
            <div>DUPLICATE — Driver retains possession for eight days</div>
          </div>
        </div>

        <div className={styles.dotRowFields}>
          <div className={styles.dateField}>
            <div className={styles.underlineRow}>
              <span className={styles.dateVal}>{month}</span>
              <span className={styles.dateVal}>{day}</span>
              <span className={styles.dateVal}>{year}</span>
            </div>
            <div className={styles.labelRow}>
              <span>(MONTH)</span>
              <span>(DAY)</span>
              <span>(YEAR)</span>
            </div>
          </div>

          <div className={styles.milesField}>
            <span className={styles.underlineVal}>{totalMilesDriven}</span>
            <span className={styles.labelRow}>(TOTAL MILES DRIVING TODAY)</span>
          </div>

          <div className={styles.vehicleField}>
            <span className={styles.underlineVal}>{truckNumber}, {trailerNumber}</span>
            <span className={styles.labelRow}>VEHICLE NUMBERS—(SHOW EACH UNIT)</span>
          </div>

          <div className={styles.printActionCol}>
            <button onClick={() => window.print()} className={styles.printBtn}>
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '6px' }}><polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect></svg>
              Print Sheet
            </button>
          </div>
        </div>

        <div className={styles.dotRowSignatures}>
          <div className={styles.carrierCol}>
            <span className={styles.underlineVal}>{carrierName || 'Independent Operator'}</span>
            <span className={styles.labelRow}>(NAME OF CARRIER OR CARRIERS)</span>
          </div>
          <div className={styles.driverSignatureCol}>
            <span className={styles.underlineVal}>{driverName}</span>
            <span className={styles.labelRow}>(DRIVER'S SIGNATURE IN FULL)</span>
          </div>
        </div>

        <div className={styles.dotRowSignatures}>
          <div className={styles.carrierCol}>
            <span className={styles.underlineVal}>{mainOfficeAddress || 'Washington, D.C.'}</span>
            <span className={styles.labelRow}>(MAIN OFFICE ADDRESS)</span>
          </div>
          <div className={styles.driverSignatureCol}>
            <span className={styles.underlineVal}>—</span>
            <span className={styles.labelRow}>(NAME OF CO-DRIVER)</span>
          </div>
        </div>
      </div>

      <div className={styles.svgWrapper}>
        <svg viewBox={`0 0 ${width} ${height}`} width="100%" height="auto" className={styles.gridSvg}>
          {/* Row Headers */}
          <text x="15" y={getRowY('OFF_DUTY') + 4} className={styles.rowLabel}>Off Duty</text>
          <text x="15" y={getRowY('SLEEPER') + 4} className={styles.rowLabel}>Sleeper Berth</text>
          <text x="15" y={getRowY('DRIVING') + 4} className={styles.rowLabel}>Driving</text>
          <text x="15" y={getRowY('ON_DUTY_ND') + 4} className={styles.rowLabel}>On Duty (Not Driving)</text>

          {/* Background status bands to give a futuristic HUD feel on screen (hidden in print) */}
          <rect x={gridLeft} y={gridTop} width={gridWidth} height={rowHeight} className={styles.statusBand} fill="rgba(255, 255, 255, 0.015)" />
          <rect x={gridLeft} y={gridTop + rowHeight} width={gridWidth} height={rowHeight} className={styles.statusBand} fill="rgba(139, 92, 246, 0.03)" />
          <rect x={gridLeft} y={gridTop + rowHeight * 2} width={gridWidth} height={rowHeight} className={styles.statusBand} fill="rgba(6, 182, 212, 0.04)" />
          <rect x={gridLeft} y={gridTop + rowHeight * 3} width={gridWidth} height={rowHeight} className={styles.statusBand} fill="rgba(245, 158, 11, 0.03)" />

          {/* Row boundary lines */}
          <line x1={gridLeft} y1={gridTop} x2={gridRight} y2={gridTop} className={styles.borderLine} />
          <line x1={gridLeft} y1={gridTop + rowHeight} x2={gridRight} y2={gridTop + rowHeight} className={styles.borderLine} />
          <line x1={gridLeft} y1={gridTop + rowHeight * 2} x2={gridRight} y2={gridTop + rowHeight * 2} className={styles.borderLine} />
          <line x1={gridLeft} y1={gridTop + rowHeight * 3} x2={gridRight} y2={gridTop + rowHeight * 3} className={styles.borderLine} />
          <line x1={gridLeft} y1={gridBottom} x2={gridRight} y2={gridBottom} className={styles.borderLine} />

          {/* Hour and quarter-hour grid lines */}
          {gridLines}

          {/* Hour labels */}
          {hourLabels}

          {/* Log totals columns on the right */}
          <text x={gridRight + 20} y={gridTop - 10} className={styles.gridText} textAnchor="middle">Total Hours</text>
          <text x={gridRight + 20} y={getRowY('OFF_DUTY') + 4} className={styles.totalVal} textAnchor="middle">
            {statusTotals.OFF_DUTY.toFixed(2)}
          </text>
          <text x={gridRight + 20} y={getRowY('SLEEPER') + 4} className={styles.totalVal} textAnchor="middle">
            {statusTotals.SLEEPER.toFixed(2)}
          </text>
          <text x={gridRight + 20} y={getRowY('DRIVING') + 4} className={styles.totalVal} textAnchor="middle">
            {statusTotals.DRIVING.toFixed(2)}
          </text>
          <text x={gridRight + 20} y={getRowY('ON_DUTY_ND') + 4} className={styles.totalVal} textAnchor="middle">
            {statusTotals.ON_DUTY_ND.toFixed(2)}
          </text>

          {/* =24 grand total verification indicator */}
          <text x={gridRight + 20} y={gridBottom + 25} className={styles.grandTotalText} textAnchor="middle">
            =24
          </text>

          {/* The drawn continuous HOS Status line */}
          {points.length > 0 && (
            <polyline
              fill="none"
              stroke="var(--color-accent)"
              strokeWidth="3.5"
              points={polylinePoints}
              className={styles.statusPolyline}
            />
          )}

          {/* REMARKS TICK LINE AT THE BOTTOM (exactly matches paper log sheet) */}
          <line x1={gridLeft} y1={210} x2={gridRight} y2={210} className={styles.borderLine} />
          <text x="15" y="215" className={styles.rowLabel}>REMARKS</text>

          {/* Re-render grid tick limits on remarks axis */}
          {gridLines.map((line, idx) => {
            const isHour = line.props.className.includes('hourLine');
            return (
              <line
                key={`rem-tick-${idx}`}
                x1={line.props.x1}
                y1={210}
                x2={line.props.x1}
                y2={isHour ? 220 : 215}
                className={line.props.className}
              />
            );
          })}

          {/* Print location names diagonally at their precise shift times */}
          {remarkEvents.map((evt, idx) => {
            const startX = getX(evt.startTime);
            return (
              <g key={`diagonal-${idx}`}>
                {/* Pointer connection line from axis to label */}
                <line
                  x1={startX}
                  y1={210}
                  x2={startX}
                  y2={235}
                  stroke="#3b82f6"
                  strokeWidth="1.5"
                  strokeDasharray="2 2"
                />
                <text
                  x={startX}
                  y={242}
                  transform={`rotate(55, ${startX}, 242)`}
                  className={styles.remarksDiagText}
                >
                  {evt.remarkText} ({evt.locationName.split(',')[0]})
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Pro or Shipping No. footer label */}
      <div className={styles.shippingNumberRow}>
        <strong>Pro or Shipping No.</strong>
        <span className={styles.shippingUnderline}>{shippingDocumentNumber || 'N/A'}</span>
      </div>

      {/* Detailed Chronological Duty Status Events Table */}
      <div className={styles.eventsTableSection}>
        <h3 className={styles.eventsTableTitle}>Chronological Duty Status Events Log</h3>
        <table className={styles.eventsTable}>
          <thead>
            <tr>
              <th>Status</th>
              <th>Start Time (24h)</th>
              <th>End Time (24h)</th>
              <th>Duration (Hrs)</th>
              <th>Location</th>
              <th>Remarks</th>
            </tr>
          </thead>
          <tbody>
            {dutyStatusEvents.map((evt, idx) => {
              const start24 = format24hTime(evt.startTime);
              const end24 = format24hTime(evt.endTime);
              const duration = evt.durationHours !== undefined && !isNaN(evt.durationHours)
                ? evt.durationHours
                : (new Date(evt.endTime).getTime() - new Date(evt.startTime).getTime()) / (3600 * 1000);
              
              let statusLabel = 'Off Duty';
              let badgeClass = styles.badgeOffDuty;
              if (evt.status === 'SLEEPER') {
                statusLabel = 'Sleeper Berth';
                badgeClass = styles.badgeSleeper;
              } else if (evt.status === 'DRIVING') {
                statusLabel = 'Driving';
                badgeClass = styles.badgeDriving;
              } else if (evt.status === 'ON_DUTY_ND') {
                statusLabel = 'On Duty (ND)';
                badgeClass = styles.badgeOnDuty;
              }

              return (
                <tr key={`evt-row-${idx}`}>
                  <td>
                    <span className={`${styles.statusBadge} ${badgeClass}`}>
                      {statusLabel}
                    </span>
                  </td>
                  <td className={styles.timeCol}>{start24}</td>
                  <td className={styles.timeCol}>{end24}</td>
                  <td>{duration.toFixed(2)} hrs</td>
                  <td className={styles.locCol}>{evt.locationName}</td>
                  <td className={styles.remarkCol}>{evt.remarkText || '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Recap Table */}
      <div className={styles.recapContainer}>
        <h3 className={styles.recapTitle}>Hours of Service Recap (70-Hour / 8-Day Rule)</h3>
        <div className={styles.recapGrid}>
          <div className={styles.recapItem}>
            <span className={styles.recapLabel}>Hours Worked Today</span>
            <span className={styles.recapValue}>{recap.hoursWorkedToday} hrs</span>
          </div>
          <div className={styles.recapItem}>
            <span className={styles.recapLabel}>Hours Worked Last 7 Days</span>
            <span className={styles.recapValue}>{recap.hoursWorkedLast7Days} hrs</span>
          </div>
          <div className={styles.recapItem}>
            <span className={styles.recapLabel}>Total Hours Last 8 Days</span>
            <span className={styles.recapValue}>{recap.totalHoursLast8Days} hrs</span>
          </div>
          <div className={styles.recapItem}>
            <span className={styles.recapLabel}>Hours Available Tomorrow</span>
            <span className={`${styles.recapValue} ${recap.hoursAvailableTomorrow < 5 ? styles.recapAlert : styles.recapSafe}`}>
              {recap.hoursAvailableTomorrow} hrs
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LogGrid;
