import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Home: React.FC = () => {
  const { user, logout } = useAuth();

  return (
    <div className="home">
      <header className="header">
        <div className="container header-container">
          <Link to="/" className="logo">
            <div className="logo-text">TravelMate</div>
          </Link>
          <nav className="nav">
            <a href="#features" className="nav-link">Features</a>
            <a href="#how-it-works" className="nav-link">How it Works</a>
            <a href="#safety" className="nav-link">Safety</a>
            {user ? (
              <div className="user-menu">
                <img src={user.avatar} alt={user.name} className="user-avatar" />
                <div className="user-info">
                  <span className="user-name">{user.name}</span>
                  <span className="user-role">{user.role}</span>
                </div>
                <Link to="/dashboard" className="btn btn-ghost">
                  Dashboard
                </Link>
                <button onClick={logout} className="btn btn-outline">
                  Logout
                </button>
              </div>
            ) : (
              <>
                <Link to="/login" className="nav-link">Login</Link>
                <Link to="/register" className="btn btn-primary">
                  Get Started
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main>
        <section className="hero-section">
          <div className="container hero-container">
            <div className="hero-content">
              <h1>Your Journey Starts Here</h1>
              <p className="subtitle">
                Connect with verified drivers and passengers for safe, affordable rides across the city
              </p>
              {!user && (
                <div className="cta-buttons">
                  <Link to="/register?role=rider" className="cta-primary">
                    🚗 Find a Ride
                  </Link>
                  <Link to="/register?role=driver" className="cta-secondary">
                    🚙 Offer a Ride
                  </Link>
                </div>
              )}

              <div className="hero-stats">
                <div className="stat-item">
                  <span className="stat-number">10K+</span>
                  <span className="stat-label">Happy Riders</span>
                </div>
                <div className="stat-item">
                  <span className="stat-number">5K+</span>
                  <span className="stat-label">Verified Drivers</span>
                </div>
                <div className="stat-item">
                  <span className="stat-number">50K+</span>
                  <span className="stat-label">Rides Completed</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="features-section">
          <div className="container">
            <div className="section-header">
              <h2>Why Choose TravelMate?</h2>
              <p>Experience the future of ride-sharing with our cutting-edge platform</p>
            </div>
            <div className="features-grid">
              <div className="feature-card">
                <div className="feature-icon">🛡️</div>
                <h3>Safe & Verified</h3>
                <p>All drivers undergo thorough KYC verification and background checks for your peace of mind</p>
              </div>
              <div className="feature-card">
                <div className="feature-icon">💰</div>
                <h3>Affordable</h3>
                <p>Save up to 60% compared to traditional taxis with our competitive pricing model</p>
              </div>
              <div className="feature-card">
                <div className="feature-icon">⚡</div>
                <h3>Fast & Convenient</h3>
                <p>Book rides instantly with real-time tracking and instant driver matching</p>
              </div>
              <div className="feature-card">
                <div className="feature-icon">🌍</div>
                <h3>Eco-Friendly</h3>
                <p>Reduce carbon footprint by sharing rides and optimizing vehicle utilization</p>
              </div>
              <div className="feature-card">
                <div className="feature-icon">📱</div>
                <h3>Smart Technology</h3>
                <p>Advanced algorithms ensure optimal route planning and fair pricing</p>
              </div>
              <div className="feature-card">
                <div className="feature-icon">🎯</div>
                <h3>Reliable Service</h3>
                <p>24/7 customer support and comprehensive insurance coverage</p>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export default Home;