import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import {purgeLocalStorageBeforeMount} from './lib/libraryStore.ts';

purgeLocalStorageBeforeMount();
createRoot(document.getElementById('root')!).render(<App />);
