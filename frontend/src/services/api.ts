import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: (userData: any) => api.post('/auth/register', userData),
  login: (credentials: any) => api.post('/auth/login', credentials),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (data: any) => api.put('/auth/profile', data),
};

// Rides API
export const ridesAPI = {
  getRides: (params?: any) => api.get('/rides', { params }),
  getRide: (id: string) => api.get(`/rides/${id}`),
  createRide: (rideData: any) => api.post('/rides', rideData),
  updateRide: (id: string, data: any) => api.put(`/rides/${id}`, data),
  deleteRide: (id: string) => api.delete(`/rides/${id}`),
  getDriverRides: () => api.get('/rides/driver/my-rides'),
  searchRides: (searchData: any) => api.post('/rides/search', searchData),
};

// Bookings API
export const bookingsAPI = {
  getBookings: (params?: any) => api.get('/bookings', { params }),
  getBooking: (id: string) => api.get(`/bookings/${id}`),
  createBooking: (bookingData: any) => api.post('/bookings', bookingData),
  updateBookingStatus: (id: string, data: any) => api.put(`/bookings/${id}/status`, data),
  cancelBooking: (id: string) => api.delete(`/bookings/${id}`),
};

export default api;