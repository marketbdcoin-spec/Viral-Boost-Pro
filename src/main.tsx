import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import {installApkApiBridgeIfNeeded} from './lib/apkApiBridge';

installApkApiBridgeIfNeeded();

createRoot(document.getElementById('root')!).render(<App />);

