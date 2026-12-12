import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { SetupPage } from '../pages/setup/SetupPage';

const root = document.getElementById('root');
if (root !== null)
  createRoot(root).render(
    <StrictMode>
      <SetupPage />
    </StrictMode>,
  );
