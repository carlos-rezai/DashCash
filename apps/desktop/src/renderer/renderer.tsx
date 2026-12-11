import { createRoot } from 'react-dom/client';
import './styles/fonts/fonts.ts';
import './types/styledTheme/styledTheme.ts';
import { App } from './App/App/App.tsx';

const now = new Date();
const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

const root = document.getElementById('root');
if (root === null) {
  throw new Error('index.html has no root element');
}
createRoot(root).render(<App today={today} />);
