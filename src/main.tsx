import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Warm up bundled Mashriqi Quran font immediately so page turns have zero flash or reflow
if (typeof document !== 'undefined' && document.fonts && typeof document.fonts.load === 'function') {
  void document.fonts.load('400 20px "Amiri Quran"').catch(() => {});
  void document.fonts.load('700 18px "Amiri"').catch(() => {});
}

createRoot(document.getElementById('root')!).render(<App />);
