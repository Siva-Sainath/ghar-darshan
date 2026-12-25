import { createRoot } from 'react-dom/client';
import '@fontsource-variable/anek-latin';
import '@fontsource-variable/pixelify-sans';
import './styles.css';
import App from './App.jsx';
import { cssVars } from './art/palette.js';
import { frameUrl } from './art/frame.js';

document.head.append(Object.assign(document.createElement('style'), { textContent: `:root{${cssVars()}--frame:url(${frameUrl()})}` }));
createRoot(document.getElementById('root')).render(<App />);
