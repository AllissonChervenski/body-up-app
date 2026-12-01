import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';
import { readDraft } from './data/workoutStore';

readDraft().then(initialDraft => {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App initialDraft={initialDraft} />
    </StrictMode>,
  );
});
