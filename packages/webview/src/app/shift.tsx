import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { ShiftPage } from '../pages/shift/ShiftPage';

const root = document.getElementById('root');
if (root !== null)
  createRoot(root).render(
    <StrictMode>
      <ShiftPage />
    </StrictMode>,
  );
