import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import RideSearch from './rides/RideSearch';
import CreateRide from './rides/CreateRide';

const Dashboard: React.FC = () => {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');

  if (!user) {
    return (
      <div className="auth-container">
        <div className="auth-card">
          <div className="auth-header">
            <h2 className="auth-title">Access Required</h2>
            <p className="auth-subtitle">Please login to access your dashboard</p>
          </div>
          <div className="auth-footer">
            <Link to="/login" className="btn btn-primary">
              Login to Continue
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const getRoleDisplay = (role: string) => {
    switch (role) {
      case 'rider': return 'Passenger';
      case 'driver': return 'Driver';
      case 'admin': return 'Administrator';
      default: return role;
    }
  };

  const getKycStatusClass = (status: string) => {
    switch (status) {
      case 'verified': return 'verified';
      case 'pending': return 'pending';
      case 'rejected': return 'rejected';
      default: return '';
    }
  };

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div className="container dashboard-header-container">
          <h1 className="dashboard-title">Dashboard</h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
            <img src={user.avatar} alt={user.name} className="user-avatar" />
            <button onClick={logout} className="btn btn-outline">
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="container dashboard-content">
        {/* Profile Card */}
        <div className="profile-card">
          <div className="profile-content">
            <img src={user.avatar} alt={user.name} className="profile-avatar" />
            <div className="profile-info">
              <h2>{user.name}</h2>
              <div className="profile-details">
                <div className="profile-detail">
                  <span className="profile-label">Email:</span>
                  <span className="profile-value">{user.email}</span>
                </div>
                <div className="profile-detail">
                  <span className="profile-label">Role:</span>
                  <span className="profile-value">{getRoleDisplay(user.role)}</span>
                </div>
                <div className="profile-detail">
                  <span className="profile-label">KYC Status:</span>
                  <span className={`profile-status ${getKycStatusClass(user.kycStatus)}`}>
                    {user.kycStatus.charAt(0).toUpperCase() + user.kycStatus.slice(1)}
                  </span>
                </div>
                <div className="profile-detail">
                  <span className="profile-label">Wallet:</span>
                  <span className="profile-value">₹{user.walletBalance.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Dashboard Tabs */}
        <div className="dashboard-tabs">
          <button
            className={`tab-button ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            Overview
          </button>
          {user.role === 'rider' && (
            <button
              className={`tab-button ${activeTab === 'search' ? 'active' : ''}`}
              onClick={() => setActiveTab('search')}
            >
              Find Rides
            </button>
          )}
          {user.role === 'driver' && (
            <button
              className={`tab-button ${activeTab === 'create' ? 'active' : ''}`}
              onClick={() => setActiveTab('create')}
            >
              Create Ride
            </button>
          )}
          <button
            className={`tab-button ${activeTab === 'bookings' ? 'active' : ''}`}
            onClick={() => setActiveTab('bookings')}
          >
            My Bookings
          </button>
          <button
            className={`tab-button ${activeTab === 'wallet' ? 'active' : ''}`}
            onClick={() => setActiveTab('wallet')}
          >
            Wallet
          </button>
        </div>

        {/* Tab Content */}
        <div className="tab-content">
          {activeTab === 'overview' && (
            <div className="dashboard-grid">
              {user.role === 'rider' && (
                <div className="dashboard-card" onClick={() => setActiveTab('search')}>
                  <div className="card-icon">🔍</div>
                  <h3 className="card-title">Find a Ride</h3>
                  <p className="card-description">
                    Search for available rides from our verified drivers in your area
                  </p>
                  <div className="card-action">
                    <span className="btn btn-primary">Search Rides</span>
                  </div>
                </div>
              )}

              {user.role === 'driver' && (
                <div className="dashboard-card" onClick={() => setActiveTab('create')}>
                  <div className="card-icon">🚗</div>
                  <h3 className="card-title">Offer a Ride</h3>
                  <p className="card-description">
                    Publish your ride details and start earning money
                  </p>
                  <div className="card-action">
                    <span className="btn btn-primary">Create Ride</span>
                  </div>
                </div>
              )}

              <div className="dashboard-card" onClick={() => setActiveTab('bookings')}>
                <div className="card-icon">📋</div>
                <h3 className="card-title">My Trips</h3>
                <p className="card-description">
                  View your trip history, ratings, and manage bookings
                </p>
                <div className="card-action">
                  <span className="btn btn-secondary">View Trips</span>
                </div>
              </div>

              <div className="dashboard-card" onClick={() => setActiveTab('wallet')}>
                <div className="card-icon">💳</div>
                <h3 className="card-title">Wallet</h3>
                <p className="card-description">
                  Manage payments, view transaction history, and add funds
                </p>
                <div className="card-action">
                  <span className="btn btn-accent">View Wallet</span>
                </div>
              </div>

              <div className="dashboard-card">
                <div className="card-icon">⚙️</div>
                <h3 className="card-title">Settings</h3>
                <p className="card-description">
                  Update your profile, preferences, and account settings
                </p>
                <div className="card-action">
                  <span className="btn btn-outline">Manage Settings</span>
                </div>
              </div>

              <div className="dashboard-card">
                <div className="card-icon">📞</div>
                <h3 className="card-title">Support</h3>
                <p className="card-description">
                  Get help, contact support, or view FAQs
                </p>
                <div className="card-action">
                  <span className="btn btn-ghost">Get Support</span>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'search' && user.role === 'rider' && <RideSearch />}
          {activeTab === 'create' && user.role === 'driver' && <CreateRide />}
          {activeTab === 'bookings' && (
            <div className="text-center" style={{ padding: '2rem 0' }}>
              <div className="card-icon" style={{ fontSize: '4rem', marginBottom: 'var(--space-4)' }}>📋</div>
              <h3 className="card-title">My Bookings</h3>
              <p className="text-secondary">Booking functionality is coming soon...</p>
            </div>
          )}
          {activeTab === 'wallet' && (
            <div className="text-center" style={{ padding: '2rem 0' }}>
              <div className="card-icon" style={{ fontSize: '4rem', marginBottom: 'var(--space-4)' }}>💳</div>
              <h3 className="card-title">Wallet</h3>
              <p className="text-secondary">Wallet functionality is coming soon...</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;