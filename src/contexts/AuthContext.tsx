/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiRequest, API_ENDPOINTS } from '../config/api';

// Mentioning how the data to be stored in localstorage
interface User {
  id: string;
  username: string;
  email: string;
}

// Declaring the datatype for the auth details
interface AuthContextType {
  user: User | null;
  login: (username: string, password: string) => Promise<boolean>;
  signup: (username: string, email: string, password: string) => Promise<boolean>;
  logout: () => void;
  isAuthenticated: boolean;
  isLoading: boolean;
}

// shape of locally stored users (offline fallback)
interface StoredUser {
  id: string;
  username: string;
  email: string;
  password: string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);   // creating an object for reusability

// checking if the object is created properly or not
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// holds the current user in state to let them use the website and store their actions
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // Check for saved user in localStorage - Right click on website → Inspect → Application tab → Local Storage → https://yourapp.com
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
    
    // Verify token with backend if available
    const token = localStorage.getItem('authToken');
    if (token) {
      verifyToken(token);
    }
  }, []);

  // with the token received, verify if the user details are right. If yes -> set a new user state letting user use the pages
  // If fails, a warning message is shown in localstorage
  const verifyToken = async (token: string): Promise<void> => {
    try {
        const response = await apiRequest(API_ENDPOINTS.VERIFY_TOKEN, {  
      method: 'POST', // added method explicitly
      headers: { 
        'Authorization': `Bearer ${token}` //attach token
      }
    });
    
      if (response.success) {
        setUser(response.userDetails);
        localStorage.setItem('user', JSON.stringify(response.userDetails));
      }
    } catch (err) {
      console.warn('Token verification failed, using offline mode', err);
      localStorage.removeItem('authToken');
    }
  };

  const validatePassword = (password: string): boolean => {
    // Strong password validation
    const minLength = 8;
    const hasUpperCase = /[A-Z]/.test(password);
    const hasLowerCase = /[a-z]/.test(password);
    const hasNumbers = /\d/.test(password);
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);
    
    return password.length >= minLength && hasUpperCase && hasLowerCase && hasNumbers && hasSpecialChar;
  };

  const login = async (username: string, password: string): Promise<boolean> => {
    setIsLoading(true);
    try {
      // Try backend API first when user is online 
      const response = await apiRequest(API_ENDPOINTS.LOGIN, {
        method: 'POST',
        body: JSON.stringify({ username, password })
      });
      // if online, save user and token in localstorage
      if (response.success) {
        setUser(response.userDetails);
        localStorage.setItem('user', JSON.stringify(response.userDetails));
        localStorage.setItem('authToken', response.token);
        return true;
      }
      return false;
    } catch (err) {
      console.warn('Backend login failed, using offline mode:', err);
      
      // Fallback to localStorage (offline mode) - check existing user details and if matched, let user access the page
  const users: StoredUser[] = JSON.parse(localStorage.getItem('users') || '[]');
  const foundUser = users.find((u) => u.username === username && u.password === password);
      
      if (foundUser) {
        const userObj = { id: foundUser.id, username: foundUser.username, email: foundUser.email };
        setUser(userObj);
        localStorage.setItem('user', JSON.stringify(userObj));
        return true;
      }
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const signup = async (username: string, email: string, password: string): Promise<boolean> => {
    setIsLoading(true);
    try {
      if (!validatePassword(password)) {
        alert('Password must be at least 8 characters long and contain uppercase, lowercase, numbers, and special characters.');
        return false;
      }

      // Try backend API first - if success, signup request is sent to backend code
      const response = await apiRequest(API_ENDPOINTS.SIGNUP, {
        method: 'POST',
        body: JSON.stringify({ username, email, password })
      });

      if (response.success) {
        return true;
      }
      return false;
    } catch (err) {
      console.warn('Backend signup failed, using offline mode:', err);
      
      // Fallback to localStorage (offline mode) - the user data is stored in localstorage
  const users: StoredUser[] = JSON.parse(localStorage.getItem('users') || '[]');
  const existingUser = users.find((u) => u.username === username || u.email === email);
      
      if (existingUser) {
        alert('User already exists!');
        return false;
      }
      
      // Create new user
      const newUser = {
        id: Date.now().toString(),
        username,
        email,
        password
      };
      
      users.push(newUser);
      localStorage.setItem('users', JSON.stringify(users));
      
      return true;
    } finally {
      setIsLoading(false);
    }
  };

// Clear user state and get back to login page - remove current data stored in localstorage
  const logout = () => {
    setUser(null);
    localStorage.removeItem('user');
    localStorage.removeItem('authToken');
  };

  const value = {
    user,
    login,
    signup,
    logout,
    isAuthenticated: !!user,
    isLoading
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};