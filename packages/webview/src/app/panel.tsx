import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { PanelPage } from '../pages/panel/PanelPage';

const root = document.getElementById('root');
if (root !== null)
  createRoot(root).render(
    <StrictMode>
      <PanelPage />
    </StrictMode>,
  );
