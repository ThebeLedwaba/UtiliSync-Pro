import axios from 'axios';
import { io } from 'socket.io-client';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3000';

// Global Axios Instance
export const apiClient = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const api = {
  // Meters
  getMeters: async (params) => {
    const { data } = await apiClient.get('/meters', { params });
    return data;
  },
  getMeterById: async (id) => {
    const { data } = await apiClient.get(`/meters/${id}`);
    return data;
  },
  getMeterStats: async () => {
    const { data } = await apiClient.get('/meters/stats');
    return data;
  },
  createMeter: async (meterData) => {
    const { data } = await apiClient.post('/meters', meterData);
    return data;
  },
  
  // Readings
  getLatestReading: async (meterId) => {
    const { data } = await apiClient.get(`/readings/${meterId}/latest`);
    return data;
  },
  getReadingStats: async (meterId, period = 'day') => {
    const { data } = await apiClient.get('/readings/stats', {
      params: { meterId, period }
    });
    return data;
  }
};

// Global Socket Connection
export const socket = io(SOCKET_URL, {
  autoConnect: false,
  transports: ['polling', 'websocket']
});

export const connectSocket = () => {
  if (!socket.connected) {
    socket.connect();
  }
};

export const subscribeToMeter = (meterId) => {
  socket.emit('subscribeToMeter', meterId);
};

export const unsubscribeFromMeter = (meterId) => {
  socket.emit('unsubscribeFromMeter', meterId);
};
