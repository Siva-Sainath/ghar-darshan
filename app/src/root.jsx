import { createRoot } from 'react-dom/client';
import '@fontsource-variable/anek-latin';
import '@fontsource/shrikhand/latin-400.css';
import '@fontsource-variable/anek-telugu';
import '@fontsource-variable/anek-devanagari';
import '@fontsource-variable/anek-tamil';
import '@fontsource-variable/anek-malayalam';
import '@fontsource-variable/anek-kannada';
import '@fontsource-variable/anek-gujarati';
import '@fontsource-variable/anek-gurmukhi';
import '@fontsource-variable/anek-bangla';
import '@fontsource-variable/anek-odia';
import './styles.css';
import './design.css';
import App from './App.jsx';
import Safety from './ui/Safety.jsx';
import HomeNote from './ui/HomeNote.jsx';
import { cssVars } from './art/palette.js';
import { frameUrl } from './art/frame.js';
import { watchPlayers } from './voice/floor.js';

watchPlayers(document);

document.head.append(Object.assign(document.createElement('style'), { textContent: `:root{${cssVars()}--frame:url(${frameUrl()})}` }));
createRoot(document.getElementById('root')).render(<Safety><App /><HomeNote /></Safety>);
