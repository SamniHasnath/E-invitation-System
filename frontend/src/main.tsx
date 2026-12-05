import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AppProviders } from './app/providers/AppProviders';
import { AppRouter } from './app/router/AppRouter';
import { api } from './services/api/client';
import './index.css';

function render() {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <AppProviders>
        <AppRouter />
      </AppProviders>
    </StrictMode>,
  );
}

// Sample-data mode (static demo, no backend): install the in-browser API first.
// Compared inline (not via mockMode.ts) so normal builds drop the sample data entirely.
if (import.meta.env.VITE_MOCK_API === 'true') {
  void import('./mock/mockApi').then(({ mockAdapter }) => {
    api.defaults.adapter = mockAdapter;
    render();
  });
} else {
  render();
}
