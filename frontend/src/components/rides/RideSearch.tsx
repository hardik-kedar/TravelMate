import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ridesAPI } from '../../services/api';

interface Ride {
  _id: string;
  source: {
    address: string;
  };
  destination: {
    address: string;
  };
  departureTime: string;
  availableSeats: number;
  pricePerSeat: number;
  driver: {
    name: string;
    avatar: string;
  };
  vehicle: {
    make: string;
    model: string;
    color: string;
  };
}

const RideSearch: React.FC = () => {
  const [searchData, setSearchData] = useState({
    source: '',
    destination: '',
    date: '',
  });
  const [rides, setRides] = useState<Ride[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchData({
      ...searchData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await ridesAPI.getRides({
        source: searchData.source,
        destination: searchData.destination,
        date: searchData.date,
      });

      setRides(response.data.data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Search failed');
    } finally {
      setLoading(false);
    }
  };

  const handleBookRide = (rideId: string) => {
    navigate(`/ride/${rideId}`);
  };

  return (
    <div className="ride-search">
      <div className="search-form-container">
        <h2>🔍 Find Your Ride</h2>
        <form onSubmit={handleSearch} className="search-form">
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="source">📍 From</label>
              <input
                type="text"
                id="source"
                name="source"
                value={searchData.source}
                onChange={handleChange}
                placeholder="Enter pickup location"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="destination">🎯 To</label>
              <input
                type="text"
                id="destination"
                name="destination"
                value={searchData.destination}
                onChange={handleChange}
                placeholder="Enter destination"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="date">📅 Date</label>
              <input
                type="date"
                id="date"
                name="date"
                value={searchData.date}
                onChange={handleChange}
                min={new Date().toISOString().split('T')[0]}
                required
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? '🔄 Searching...' : '🚀 Search Rides'}
          </button>
        </form>

        {error && <div className="error-message">{error}</div>}
      </div>

      <div className="search-results">
        {loading && <div className="loading">Searching for rides...</div>}

        {!loading && rides.length > 0 && (
          <div className="rides-list">
            <h3>Available Rides ({rides.length})</h3>
            {rides.map((ride) => (
              <div key={ride._id} className="ride-card">
                <div className="ride-info">
                  <div className="route">
                    <div className="location">
                      <strong>{ride.source.address}</strong>
                      <span className="arrow">→</span>
                      <strong>{ride.destination.address}</strong>
                    </div>
                    <div className="datetime">
                      {new Date(ride.departureTime).toLocaleString()}
                    </div>
                  </div>

                  <div className="ride-details">
                    <div className="driver-info">
                      <img src={ride.driver.avatar} alt={ride.driver.name} className="driver-avatar" />
                      <span>{ride.driver.name}</span>
                    </div>
                    <div className="vehicle-info">
                      {ride.vehicle.make} {ride.vehicle.model} ({ride.vehicle.color})
                    </div>
                    <div className="seats-price">
                      <span>Seats: {ride.availableSeats}</span>
                      <span className="price">₹{ride.pricePerSeat}</span>
                    </div>
                  </div>
                </div>

                <button
                  className="btn btn-primary"
                  onClick={() => handleBookRide(ride._id)}
                >
                  Book Now
                </button>
              </div>
            ))}
          </div>
        )}

        {!loading && rides.length === 0 && searchData.source && (
          <div className="no-results">
            <h3>No rides found</h3>
            <p>Try different locations or dates</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default RideSearch;