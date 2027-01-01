import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

registerSW({immediate: true});

const preventZoom = (event: Event) => {
  event.preventDefault();
};

document.addEventListener('gesturestart', preventZoom, {passive: false});
document.addEventListener('gesturechange', preventZoom, {passive: false});
document.addEventListener('gestureend', preventZoom, {passive: false});

document.addEventListener(
  'touchmove',
  (event) => {
    if (event.touches.length > 1) {
      event.preventDefault();
    }
  },
  {passive: false}
);

document.addEventListener(
  'wheel',
  (event) => {
    if (event.ctrlKey || event.metaKey) {
      event.preventDefault();
    }
  },
  {passive: false}
);

document.addEventListener('keydown', (event) => {
  if (
    (event.ctrlKey || event.metaKey) &&
    (event.key === '+' ||
      event.key === '-' ||
      event.key === '=' ||
      event.key === '_' ||
      event.key === '0')
  ) {
    event.preventDefault();
  }
});

createRoot(document.getElementById('root')!).render(<App />);
