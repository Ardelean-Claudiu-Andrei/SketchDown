import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Object3D } from 'three';
import { UP } from './geometry/camera';
import App from './App';
import './index.css';

Object3D.DEFAULT_UP.copy(UP); // Z în sus, ca în aplicațiile de arhitectură

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
