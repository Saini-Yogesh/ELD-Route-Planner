import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import logoUrl from '../logo.png'

// Dynamically set the browser tab favicon to the user's custom route logo
const link = document.querySelector("link[rel~='icon']");
if (link) {
  link.href = logoUrl;
  link.type = 'image/png';
} else {
  const newLink = document.createElement('link');
  newLink.rel = 'icon';
  newLink.type = 'image/png';
  newLink.href = logoUrl;
  document.head.appendChild(newLink);
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)

