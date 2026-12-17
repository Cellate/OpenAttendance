import {useState} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import {LandingPage} from './landing/LandingPage.tsx';

function RootShell() {
  const [view, setView] = useState<'app' | 'landing'>(() =>
    window.location.search.includes('landing=1') ? 'landing' : 'app'
  );

  if (view === 'landing') {
    return <LandingPage onBackToApp={() => setView('app')} />;
  }

  return <App onPreviewLanding={() => setView('landing')} />;
}

createRoot(document.getElementById('root')!).render(<RootShell />);
