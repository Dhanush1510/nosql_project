// API Configuration
// Default to backend port 5000 when VITE_API_URL is not provided (previous default pointed to Vite dev server)
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// API endpoints
export const API_ENDPOINTS = {
  // Authentication
  SIGNUP: `${API_BASE_URL}/auth/signup`,
  LOGIN: `${API_BASE_URL}/auth/login`,
  VERIFY_TOKEN: `${API_BASE_URL}/auth/verify`,
  
  // Cart
  ADD_TO_CART: `${API_BASE_URL}/cart/add`,
  REMOVE_FROM_CART: `${API_BASE_URL}/cart/remove`,
  GET_CART_ITEMS: `${API_BASE_URL}/cart/items`,
  UPDATE_CART_ITEM: `${API_BASE_URL}/cart/update`,
  CLEAR_CART: `${API_BASE_URL}/cart/clear`,
  
  // Orders
  INITIATE_ORDER: `${API_BASE_URL}/order/initiate`,
  GET_ORDER_STATUS: `${API_BASE_URL}/order/status`,
  
  // Customer
  SUBMIT_CUSTOMER_DETAILS: `${API_BASE_URL}/customer/details`,
  GET_CUSTOMER_DETAILS: `${API_BASE_URL}/customer/details`,
  
  // Payment
  PROCESS_PAYMENT: `${API_BASE_URL}/payment/process`,
  GET_PAYMENT_STATUS: `${API_BASE_URL}/payment/status`,
  
  // Health
  HEALTH_CHECK: `${API_BASE_URL.replace('/api', '')}/health`,
  TEST_BACKEND: `${API_BASE_URL}/test`
};

// Patch (GridFS) base
export const PATCHES = {
  BASE: `${API_BASE_URL}/patches`,
  byName: (name: string) => `${API_BASE_URL}/patches/${encodeURIComponent(name)}`
};

// API helper functions
export const apiRequest = async (url: string, options: RequestInit = {}) => {
  const token = localStorage.getItem('authToken');
  
  const defaultHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  
  if (token) {
    defaultHeaders.Authorization = `Bearer ${token}`;
  }
  
  const config: RequestInit = {
    ...options,
    headers: {
      ...defaultHeaders,
      ...options.headers,
    },
  };
  
  try {
    const response = await fetch(url, config);
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.message || 'API request failed');
    }
    
    return data;
  } catch (error) {
    console.error('API request error:', error);
    throw error;
  }
};

export default API_ENDPOINTS;