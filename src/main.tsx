
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import startKafkaNetworkSync from './utils/kafkaNetworkSync';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);

// Find the <div id="root"> in my HTML, attach React to it, and render the <App /> component. While in development, wrap it in StrictMode to catch problems early.

// Start network-sync helper to notify backend about online/offline changes
startKafkaNetworkSync();