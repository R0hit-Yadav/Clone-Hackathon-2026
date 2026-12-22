import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { ErrorBoundary } from './ErrorBoundary';
import './styles/tokens.css';
import './styles/app.css';
import { playIntro } from './intro';

playIntro({ markTarget: '.topnav__brand .logo', wordTarget: '.topnav__brand span:not(.logo)' });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
