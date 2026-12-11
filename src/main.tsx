import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import '@fontsource/amiri/400.css';
import '@fontsource/amiri/700.css';
import '@fontsource/eb-garamond/400.css';
import '@fontsource/eb-garamond/500.css';

import './styles/global.css';
import App from './App';

const container = document.getElementById('root');
if (!container) throw new Error('Root element #root is missing from index.html');

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
