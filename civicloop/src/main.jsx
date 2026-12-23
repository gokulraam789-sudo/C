import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@fontsource/tinos/400.css';
import '@fontsource/tinos/700.css';
import '@fontsource/arimo/400.css';
import '@fontsource/arimo/700.css';
import 'leaflet/dist/leaflet.css';
import './index.css';
import './pwa-updates';
import App from './App';
import { AuthProvider } from './context/AuthContext';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
