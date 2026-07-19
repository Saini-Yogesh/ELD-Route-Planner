import React, { useState, useContext } from 'react';
import { useNavigate, Navigate, Link } from 'react-router-dom';
import { AuthContext } from '../../contexts/AuthContext';
import styles from './Login.module.css';
import logoImg from '../../../logo.png';

const Login = () => {
  const { user, login, register } = useContext(AuthContext);
  const navigate = useNavigate();

  const [isLogin, setIsLogin] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Form Fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [carrierName, setCarrierName] = useState('');
  const [mainOfficeAddress, setMainOfficeAddress] = useState('');
  const [homeTerminalAddress, setHomeTerminalAddress] = useState('');
  const [truckNumber, setTruckNumber] = useState('');
  const [trailerNumber, setTrailerNumber] = useState('');

  if (user) {
    return <Navigate to="/planner" />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        await login(email, password);
      } else {
        await register({
          email,
          password,
          carrierName,
          mainOfficeAddress,
          homeTerminalAddress,
          truckNumber,
          trailerNumber
        });
      }
      navigate('/planner');
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.backHomeWrapper}>
        <Link to="/" className={styles.backHomeBtn}>
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '6px' }}>
            <line x1="19" y1="12" x2="5" y2="12"></line>
            <polyline points="12 19 5 12 12 5"></polyline>
          </svg>
          Back to Homepage
        </Link>
      </div>

      <div className={styles.glassCard}>
        <Link to="/" className={styles.logoHeader} style={{ textDecoration: 'none' }}>
          <img src={logoImg} className={styles.logoIcon} alt="ELD Route Planner Logo" />
          <h1 className={styles.brandTitle}>
            ELD <span className={styles.cyanText}>Route Planner</span>
          </h1>
          <p className={styles.subtitle}>FMCSA-compliant route planner & log generator</p>
        </Link>

        {error && <div className={styles.errorMessage}>{error}</div>}

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.inputGroup}>
            <label htmlFor="email">Email Address</label>
            <input
              type="email"
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="driver@carrier.com"
              required
            />
          </div>

          <div className={styles.inputGroup}>
            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>

          {!isLogin && (
            <>
              <div className={styles.formRow}>
                <div className={styles.inputGroup}>
                  <label htmlFor="carrierName">Carrier Name</label>
                  <input
                    type="text"
                    id="carrierName"
                    value={carrierName}
                    onChange={(e) => setCarrierName(e.target.value)}
                    placeholder="Logistics LLC"
                  />
                </div>
                <div className={styles.inputGroup}>
                  <label htmlFor="truckNumber">Truck / Tractor ID</label>
                  <input
                    type="text"
                    id="truckNumber"
                    value={truckNumber}
                    onChange={(e) => setTruckNumber(e.target.value)}
                    placeholder="123"
                  />
                </div>
              </div>

              <div className={styles.formRow}>
                <div className={styles.inputGroup}>
                  <label htmlFor="trailerNumber">Trailer Number</label>
                  <input
                    type="text"
                    id="trailerNumber"
                    value={trailerNumber}
                    onChange={(e) => setTrailerNumber(e.target.value)}
                    placeholder="20544"
                  />
                </div>
                <div className={styles.inputGroup}>
                  <label htmlFor="homeTerminalAddress">Home Terminal City/State</label>
                  <input
                    type="text"
                    id="homeTerminalAddress"
                    value={homeTerminalAddress}
                    onChange={(e) => setHomeTerminalAddress(e.target.value)}
                    placeholder="Richmond, VA"
                  />
                </div>
              </div>

              <div className={styles.inputGroup}>
                <label htmlFor="mainOfficeAddress">Carrier Main Office Address</label>
                <input
                  type="text"
                  id="mainOfficeAddress"
                  value={mainOfficeAddress}
                  onChange={(e) => setMainOfficeAddress(e.target.value)}
                  placeholder="123 Highway St, Richmond, VA"
                />
              </div>
            </>
          )}

          <button type="submit" disabled={loading} className={styles.submitBtn}>
            {loading ? (
              <span className={styles.spinner}></span>
            ) : isLogin ? (
              'Sign In to Dashboard'
            ) : (
              'Register CMV Profile'
            )}
          </button>
        </form>

        <div className={styles.toggleFooter}>
          <span>
            {isLogin ? "New to the platform?" : "Already have a profile?"}
          </span>
          <button
            type="button"
            onClick={() => {
              setIsLogin(!isLogin);
              setError('');
            }}
            className={styles.toggleBtn}
          >
            {isLogin ? 'Create CMV Driver Account' : 'Sign In'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Login;
