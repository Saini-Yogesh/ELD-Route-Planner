import React from 'react';
import Navbar from '../../components/Navbar/Navbar';
import styles from './About.module.css';

const About = () => {
  return (
    <div className={styles.appWrapper}>
      <Navbar />

      <main className={styles.aboutContainer}>
        {/* Intro Hero */}
        <div className={styles.headerSection}>
          <h1 className={styles.title}>Why We Built This & How It Works</h1>
          <p className={styles.subtitle}>
            Welcome! Enforcing hours-of-service compliance shouldn't mean spending hours with a ruler and paper logs. Here is a look at the rules and logic under the hood of our planner.
          </p>
        </div>

        {/* Story Section */}
        <section className={`${styles.card} card-glass`} style={{ marginBottom: '1rem' }}>
          <h2 className={styles.cardTitle}>Behind the Project</h2>
          <p style={{ fontSize: '0.925rem', color: 'var(--text-secondary)', lineHeight: '1.65', marginBottom: '1rem' }}>
            If you have ever driven a commercial vehicle or managed dispatch, you know that the FMCSA Hours of Service (HOS) rules are a headache. Balancing travel distances, loading delays, fuel stops, and rest requirements while trying to hit delivery windows is a tough puzzle. 
          </p>
          <p style={{ fontSize: '0.925rem', color: 'var(--text-secondary)', lineHeight: '1.65' }}>
            We built this tool to act as a "flight planner" for truck drivers. By combining OpenStreetMap road layouts with a dynamic HOS timeline simulator, the app automatically finds where you need to take your 30-minute rest breaks, when you need to fuel up, and where you should park for your 10-hour sleep shifts. It then translates the entire trip into standard 24-hour daily log grids, so you can preview your duty logs before starting the engine.
          </p>
        </section>

        <div className={styles.gridContainer}>
          {/* Card 1: HOS Rules in Plain English */}
          <section className={`${styles.card} card-glass`}>
            <h2 className={styles.cardTitle}>HOS Rules (In Plain English)</h2>
            <div className={styles.rulesList}>
              <div className={styles.ruleItem}>
                <span className={styles.ruleBadge} style={{ background: '#10b981', color: '#fff' }}>11h</span>
                <div className={styles.ruleInfo}>
                  <h3>The 11-Hour Driving Limit</h3>
                  <p>You can spend a maximum of 11 hours behind the wheel. Once you hit this limit, you must shut down and take a consecutive 10-hour rest break before driving again.</p>
                </div>
              </div>

              <div className={styles.ruleItem}>
                <span className={styles.ruleBadge} style={{ background: '#3b82f6', color: '#fff' }}>14h</span>
                <div className={styles.ruleInfo}>
                  <h3>The 14-Hour Workday Window</h3>
                  <p>Once you start any duty activity (even a pre-trip inspection), your workday clock starts ticking. You have a 14-consecutive-hour window to complete all driving. Shippers' delays, lunch breaks, and traffic do not pause this clock.</p>
                </div>
              </div>

              <div className={styles.ruleItem}>
                <span className={styles.ruleBadge} style={{ background: '#f59e0b', color: '#111' }}>8h</span>
                <div className={styles.ruleInfo}>
                  <h3>The 8-Hour Break Rule</h3>
                  <p>You cannot drive if more than 8 hours have passed since your last off-duty or sleeper berth break of at least 30 consecutive minutes. If you have been driving all morning, it is time to pull over for a break.</p>
                </div>
              </div>

              <div className={styles.ruleItem}>
                <span className={styles.ruleBadge} style={{ background: '#ef4444', color: '#fff' }}>70h</span>
                <div className={styles.ruleInfo}>
                  <h3>The 70-Hour / 8-Day Rolling Cap</h3>
                  <p>You cannot drive after accumulating 70 hours of on-duty time in any rolling 8-day period. The planner tracks this cycle balance daily so you do not run out of hours on the highway.</p>
                </div>
              </div>

              <div className={styles.ruleItem}>
                <span className={styles.ruleBadge} style={{ background: '#8b5cf6', color: '#fff' }}>34h</span>
                <div className={styles.ruleInfo}>
                  <h3>The 34-Hour Restart</h3>
                  <p>If you run low on hours, taking 34 consecutive hours off-duty or in the sleeper berth will reset your 70-hour weekly clock back to zero, letting you start fresh.</p>
                </div>
              </div>
            </div>
          </section>

          {/* Card 2: Engineering Assumptions */}
          <section className={`${styles.card} card-glass`}>
            <h2 className={styles.cardTitle}>Our Planning Assumptions</h2>
            <ul className={styles.assumptionsList}>
              <li>
                <strong>Loading & Unloading Delays:</strong> We assume shippers will take about <strong>1 hour</strong> to load you at pickup and another <strong>1 hour</strong> to unload you at drop-off. We log this as On-Duty (Not Driving) time because it counts against your 14-hour clock.
              </li>
              <li>
                <strong>Fueling Schedule:</strong> Big rigs need diesel. The planner automatically inserts a fuel stop at least once every <strong>1,000 miles</strong>.
              </li>
              <li>
                <strong>Fueling Duration:</strong> We allot <strong>30 minutes (0.5 hours)</strong> of On-Duty (Not Driving) status for each fuel stop to cover fueling, paperwork, and checking tires.
              </li>
              <li>
                <strong>Starting Condition:</strong> The simulation starts on Day 1 at 06:00 AM. We assume you begin your trip refreshed (with clean 11-hour driving and 14-hour workday clocks available).
              </li>
              <li>
                <strong>Log Pagination:</strong> FMCSA regulations require logs to be recorded on a midnight-to-midnight schedule. The simulator automatically splits your continuous multi-day route into separate 24-hour log sheets based on your home terminal's time zone.
              </li>
              <li>
                <strong>Average Driving Speed:</strong> Routes are calculated using OpenStreetMap (OSRM). While we fetch exact road paths, the duration model accounts for commercial truck speed limitations to keep travel estimates realistic.
              </li>
            </ul>
          </section>
        </div>

        {/* Card 3: Key Features */}
        <section className={`${styles.featuresCard} card-glass`}>
          <h2 className={styles.cardTitle}>Application Features</h2>
          <div className={styles.featuresGrid}>
            <div className={styles.featureBox}>
              <h4>Interactive Map</h4>
              <p>Draws your complete route and marks the precise location of pickups, rest breaks, sleeper resets, fuel stops, and restarts with clear color keys.</p>
            </div>
            <div className={styles.featureBox}>
              <h4>Chronological Itinerary</h4>
              <p>Lists a step-by-step sequence of your trip timeline, displaying exact arrival dates, rest durations, and activity remarks.</p>
            </div>
            <div className={styles.featureBox}>
              <h4>Standard 24h Grids</h4>
              <p>Renders interactive duty status charts (Off-Duty, Sleeper, Driving, On-Duty) so you can audit your schedule hour-by-hour.</p>
            </div>
            <div className={styles.featureBox}>
              <h4>Batch Exporting</h4>
              <p>Click "Print All Days" to print the entire trip logs package or save it as a PDF, with clean page breaks and header labels for each day.</p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export default About;
