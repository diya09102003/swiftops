import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

// The installed app on a rider's phone opens the rider screen, not the staff login
if (matchMedia('(display-mode: standalone)').matches && localStorage.getItem('riderToken') && !sessionStorage.getItem('token') && location.pathname === '/') history.replaceState(null, '', '/rider');
if ('serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('/sw.js');

createRoot(document.getElementById('root')!).render(<App />);
