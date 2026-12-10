import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/700.css';
import '@fontsource-variable/inter/index.css';
import './style.css';

// Highlight today's row in the hours table.
const today = new Date().getDay();
document.querySelector(`.hours tr[data-day="${today}"]`)?.classList.add('is-today');
