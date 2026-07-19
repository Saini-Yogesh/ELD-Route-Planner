import React, { useContext } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AuthContext } from '../../contexts/AuthContext';
import styles from './Navbar.module.css';
import logoImg from '../../../logo.png';

const Navbar = () => {
  const { user, logout } = useContext(AuthContext);
  const location = useLocation();

  if (!user) return null;

  return (
    <nav className={styles.navbar}>
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <Link to="/" className={styles.logoSection} style={{ textDecoration: 'none' }}>
          <img src={logoImg} className={styles.logoIcon} alt="ELD Route Planner Logo" />
          <span className={styles.title}>ELD <span className={styles.cyanText}>Route Planner</span></span>
        </Link>

        <div className={styles.navLinks}>
          <Link
            to="/planner"
            className={`${styles.navLink} ${location.pathname === '/planner' ? styles.activeLink : ''}`}
          >
            Planner
          </Link>
          <Link
            to="/about"
            className={`${styles.navLink} ${location.pathname === '/about' ? styles.activeLink : ''}`}
          >
            Assumptions
          </Link>
        </div>
      </div>


      <div className={styles.userSection}>
        <div className={styles.userInfo}>
          <span className={styles.carrierName}>{user.carrierName || 'Independent Operator'}</span>
          <span className={styles.email}>{user.email}</span>
        </div>
        <button onClick={logout} className={styles.logoutBtn}>
          Sign Out
        </button>
      </div>
    </nav>
  );
};

export default Navbar;
