import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './index.css';
// Bootstrap's JS bundle powers the data-bs-toggle widgets we use (the card
// dropdown menus and the mobile navbar collapse). Everything else is React.
import 'bootstrap/dist/js/bootstrap.bundle.min.js';
import App from './App.jsx';
import { FilesProvider } from './context/FilesContext.jsx';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <FilesProvider>
        <App />
      </FilesProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
