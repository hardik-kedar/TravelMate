import React, { useState, useEffect } from 'react';
import { ridesAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

interface Vehicle {
  _id: string;
  make: string;
  model: string;
  year: number;
  licensePlate: string;
  capacity: number;
}

const CreateRide: React.FC = () => {
  const { user } = useAuth();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [rideData, setRideData] = useState({
    vehicle: '',
    sourceAddress: '',
    sourceLat: '',
    sourceLng: '',
    destinationAddress: '',
    destinationLat: '',
    destinationLng: '',
    departureTime: '',
    availableSeats: '',
    pricePerSeat: '',
    smoking: false,
    pets: false,
    music: true,
    airConditioning: true,
    notes: '',
  });

  // Mock vehicles for now - in real app, fetch from API
  useEffect(() => {
    // Mock vehicle data
    setVehicles([
      {
        _id: '1',
        make: 'Toyota',
        model: 'Camry',
        year: 2020,
        licensePlate: 'ABC123',
        capacity: 4,
      },
    ]);
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;

    setRideData({
      ...rideData,
      [name]: type === 'checkbox' ? checked : value,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const submitData = {
        vehicle: rideData.vehicle,
        source: {
          address: rideData.sourceAddress,
          coordinates: {
            latitude: parseFloat(rideData.sourceLat),
            longitude: parseFloat(rideData.sourceLng),
          },
        },
        destination: {
          address: rideData.destinationAddress,
          coordinates: {
            latitude: parseFloat(rideData.destinationLat),
            longitude: parseFloat(rideData.destinationLng),
          },
        },
        departureTime: rideData.departureTime,
        availableSeats: parseInt(rideData.availableSeats),
        pricePerSeat: parseFloat(rideData.pricePerSeat),
        preferences: {
          smoking: rideData.smoking,
          pets: rideData.pets,
          music: rideData.music,
          airConditioning: rideData.airConditioning,
        },
        notes: rideData.notes,
      };

      await ridesAPI.createRide(submitData);
      alert('Ride created successfully!');
      // Reset form or redirect
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create ride');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="create-ride">
      <div className="form-container">
        <h2>🚗 Create a New Ride</h2>

        {error && <div className="error-message">{error}</div>}

        <form onSubmit={handleSubmit} className="ride-form">
          <div className="form-section">
            <h3>Vehicle Selection</h3>
            <div className="form-group">
              <label htmlFor="vehicle">Select Vehicle</label>
              <select
                id="vehicle"
                name="vehicle"
                value={rideData.vehicle}
                onChange={handleChange}
                required
              >
                <option value="">Choose a vehicle</option>
                {vehicles.map((vehicle) => (
                  <option key={vehicle._id} value={vehicle._id}>
                    {vehicle.make} {vehicle.model} ({vehicle.year}) - {vehicle.licensePlate}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-section">
            <h3>Route Details</h3>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="sourceAddress">📍 From</label>
                <input
                  type="text"
                  id="sourceAddress"
                  name="sourceAddress"
                  value={rideData.sourceAddress}
                  onChange={handleChange}
                  placeholder="Pickup location"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="destinationAddress">🎯 To</label>
                <input
                  type="text"
                  id="destinationAddress"
                  name="destinationAddress"
                  value={rideData.destinationAddress}
                  onChange={handleChange}
                  placeholder="Drop-off location"
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="sourceLat">Source Latitude</label>
                <input
                  type="number"
                  step="any"
                  id="sourceLat"
                  name="sourceLat"
                  value={rideData.sourceLat}
                  onChange={handleChange}
                  placeholder="e.g., 28.6139"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="sourceLng">Source Longitude</label>
                <input
                  type="number"
                  step="any"
                  id="sourceLng"
                  name="sourceLng"
                  value={rideData.sourceLng}
                  onChange={handleChange}
                  placeholder="e.g., 77.2090"
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="destinationLat">Destination Latitude</label>
                <input
                  type="number"
                  step="any"
                  id="destinationLat"
                  name="destinationLat"
                  value={rideData.destinationLat}
                  onChange={handleChange}
                  placeholder="e.g., 28.7041"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="destinationLng">Destination Longitude</label>
                <input
                  type="number"
                  step="any"
                  id="destinationLng"
                  name="destinationLng"
                  value={rideData.destinationLng}
                  onChange={handleChange}
                  placeholder="e.g., 77.1025"
                  required
                />
              </div>
            </div>
          </div>

          <div className="form-section">
            <h3>Ride Details</h3>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="departureTime">🕐 Departure Time</label>
                <input
                  type="datetime-local"
                  id="departureTime"
                  name="departureTime"
                  value={rideData.departureTime}
                  onChange={handleChange}
                  min={new Date().toISOString().slice(0, 16)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="availableSeats">👥 Available Seats</label>
                <input
                  type="number"
                  id="availableSeats"
                  name="availableSeats"
                  value={rideData.availableSeats}
                  onChange={handleChange}
                  min="1"
                  max="8"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="pricePerSeat">💰 Price per Seat (₹)</label>
                <input
                  type="number"
                  id="pricePerSeat"
                  name="pricePerSeat"
                  value={rideData.pricePerSeat}
                  onChange={handleChange}
                  min="0"
                  step="0.01"
                  required
                />
              </div>
            </div>
          </div>

          <div className="form-section">
            <h3>Preferences</h3>
            <div className="preferences-grid">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  name="smoking"
                  checked={rideData.smoking}
                  onChange={handleChange}
                />
                🚬 Smoking allowed
              </label>

              <label className="checkbox-label">
                <input
                  type="checkbox"
                  name="pets"
                  checked={rideData.pets}
                  onChange={handleChange}
                />
                🐕 Pets allowed
              </label>

              <label className="checkbox-label">
                <input
                  type="checkbox"
                  name="music"
                  checked={rideData.music}
                  onChange={handleChange}
                />
                🎵 Music allowed
              </label>

              <label className="checkbox-label">
                <input
                  type="checkbox"
                  name="airConditioning"
                  checked={rideData.airConditioning}
                  onChange={handleChange}
                />
                ❄️ Air conditioning
              </label>
            </div>
          </div>

          <div className="form-section">
            <div className="form-group">
              <label htmlFor="notes">📝 Additional Notes</label>
              <textarea
                id="notes"
                name="notes"
                value={rideData.notes}
                onChange={handleChange}
                placeholder="Any additional information for passengers..."
                rows={3}
                maxLength={500}
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? '🔄 Creating Ride...' : '🚀 Create Ride'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default CreateRide;