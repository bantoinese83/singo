import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { validateFrontendEnv, logValidationResults } from './utils/envValidation';

// Validate environment variables on startup
const envResult = validateFrontendEnv();
logValidationResults(envResult, 'Frontend Environment');

// Warn about missing optional variables (non-blocking)
if (envResult.warnings.length > 0 && import.meta.env.DEV) {
  console.warn(
    'Some optional environment variables are not set. The app will use defaults where available.'
  );
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Could not find root element to mount to');
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
