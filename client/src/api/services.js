import api from './axios';

export const destinationApi = {
  search: (query) => api.get('/destinations/search', { params: { q: query } }).then((r) => r.data),
  getOverview: (name) => api.get('/destinations/overview', { params: { destination: name } }).then((r) => r.data),
  getPopular: () => api.get('/destinations/popular').then((r) => r.data),
};

export const hotelApi = {
  search: (params) => api.get('/hotels', { params }).then((r) => r.data),
};

export const restaurantApi = {
  discover: (params) => api.get('/restaurants', { params }).then((r) => r.data),
};

export const attractionApi = {
  discover: (params) => api.get('/attractions', { params }).then((r) => r.data),
};

export const weatherApi = {
  getForecast: (params) => api.get('/weather', { params }).then((r) => r.data),
};

export const aiApi = {
  generateItinerary: (payload) => api.post('/ai/itinerary', payload).then((r) => r.data),
  getFoodGuide: (destination) => api.get('/ai/food-guide', { params: { destination } }).then((r) => r.data),
};

export const chatApi = {
  sendMessage: (payload) => api.post('/chat', payload).then((r) => r.data),
  getHistory: (conversationId) => api.get(`/chat/${conversationId}`).then((r) => r.data),
  listConversations: () => api.get('/chat').then((r) => r.data),
  clearConversation: (conversationId) => api.delete(`/chat/${conversationId}`).then((r) => r.data),
};

export const tripApi = {
  list: () => api.get('/trips').then((r) => r.data),
  getById: (id) => api.get(`/trips/${id}`).then((r) => r.data),
  create: (payload) => api.post('/trips', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/trips/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/trips/${id}`).then((r) => r.data),
};

export const userApi = {
  getProfile: () => api.get('/users/profile').then((r) => r.data),
  updateProfile: (payload) => api.put('/users/profile', payload).then((r) => r.data),
  getSavedDestinations: () => api.get('/users/saved-destinations').then((r) => r.data),
  saveDestination: (payload) => api.post('/users/saved-destinations', payload).then((r) => r.data),
  removeSavedDestination: (id) => api.delete(`/users/saved-destinations/${id}`).then((r) => r.data),
};
