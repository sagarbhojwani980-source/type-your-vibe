import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import Ambience from './Ambience.jsx';
import PointerLight from './PointerLight.jsx';
import './style.css';
import './ambience.css';
import './shell.css';
import './premium.css';
import './responsive.css';
import './themes.css';
import './normal.css';
createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Ambience />
    <PointerLight />
    <App />
  </React.StrictMode>,
);
