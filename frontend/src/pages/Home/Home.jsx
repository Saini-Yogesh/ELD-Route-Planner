import React from 'react';
import { Link } from 'react-router-dom';
import styles from './Home.module.css';
import logoImg from '../../../logo.png';

const Home = () => {
  return (
    <div className={styles.homeContainer}>
      <header className={styles.header}>
        <div className={styles.logoSection}>
          <img src={logoImg} className={styles.logoIcon} alt="ELD Route Planner Logo" />
          <span className={styles.logoText}>ELD <span className={styles.cyanText}>Route Planner</span></span>
        </div>
        <Link to="/login" className={styles.loginBtn}>Sign In</Link>
      </header>

      <main className={styles.heroSection}>
        <div className={styles.heroGlow} />
        
        <h1 className={styles.title}>
          Logistics Planning & <br />
          <span className={styles.gradientText}>ELD Compliance</span> Simulated.
        </h1>
        
        <p className={styles.subtitle}>
          A professional full-stack mapping and scheduling engine for commercial motor vehicle drivers. 
          Calculate route paths, auto-inject mandatory safety rest resets, and export compliant log sheets.
        </p>

        <div className={styles.ctaWrapper}>
          <Link to="/planner" className={styles.ctaBtn}>
            Launch Planner App
            <svg 
              xmlns="http://www.w3.org/2000/svg" 
              width="20" 
              height="20" 
              viewBox="0 0 24 24" 
              fill="none" 
              stroke="currentColor" 
              strokeWidth="2.5" 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              className={styles.arrowIcon}
            >
              <line x1="5" y1="12" x2="19" y2="12"></line>
              <polyline points="12 5 19 12 12 19"></polyline>
            </svg>
          </Link>
        </div>

        <div className={styles.featuresGrid}>
          <div className={`${styles.featureCard} card-glass`}>
            <div className={styles.featureIconWrapper}>
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#06b6d4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"></polygon>
                <line x1="9" y1="3" x2="9" y2="18"></line>
                <line x1="15" y1="6" x2="15" y2="21"></line>
              </svg>
            </div>
            <h3>OSRM Interactive Maps</h3>
            <p>Plot custom geographic waypoints with multiple street and satellite overlays.</p>
          </div>

          <div className={`${styles.featureCard} card-glass`}>
            <div className={styles.featureIconWrapper}>
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"></circle>
                <polyline points="12 6 12 12 16 14"></polyline>
              </svg>
            </div>
            <h3>HOS Rule Simulator</h3>
            <p>Enforce 11-hour driving, 14-hour workday, and 70-hour cycle rules on-the-fly.</p>
          </div>

          <div className={`${styles.featureCard} card-glass`}>
            <div className={styles.featureIconWrapper}>
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ec4899" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"></path>
                <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"></path>
                <path d="M4 22h16"></path>
                <path d="M10 14.66V17c0 .55-.45 1-1 1H4v2h16v-2h-5c-.55 0-1-.45-1-1v-2.34"></path>
                <path d="M12 2a4 4 0 0 0-4 4v9h8V6a4 4 0 0 0-4-4z"></path>
              </svg>
            </div>
            <h3>Compliance Logs Grid</h3>
            <p>Generate high-contrast, print-ready daily logging charts formatted for audits.</p>
          </div>
        </div>
      </main>

      <footer className={styles.footer}>
        <p>&copy; {new Date().getFullYear()} ELD Route Planner. Developed for commercial driver compliance.</p>
      </footer>
    </div>
  );
};

export default Home;
