import { useEffect, useState } from 'react';
import LuxeSplineLanding from './pages/LuxeSplineLanding';
import Dashboard from './pages/Dashboard';
import DigitalTwin from './pages/DigitalTwin';

const getCurrentView = () => {
  if (window.location.pathname.startsWith('/digital-twin')) {
    return 'digital-twin';
  }

  if (window.location.pathname.startsWith('/dashboard')) {
    return 'dashboard';
  }

  return 'home';
};

function App() {
  const [view, setView] = useState(getCurrentView);

  useEffect(() => {
    const handlePopState = () => {
      setView(getCurrentView());
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = (pathname) => {
    if (window.location.pathname === pathname) {
      return;
    }

    window.history.pushState({}, '', pathname);
    setView(getCurrentView());
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (view === 'dashboard') {
    return (
      <Dashboard
        onBackHome={() => navigate('/')}
        onOpenDashboard={() => navigate('/dashboard')}
        onOpenDigitalTwin={() => navigate('/digital-twin')}
      />
    );
  }

  if (view === 'digital-twin') {
    return (
      <DigitalTwin
        onBackHome={() => navigate('/')}
        onOpenDashboard={() => navigate('/dashboard')}
        onOpenDigitalTwin={() => navigate('/digital-twin')}
      />
    );
  }

  return <LuxeSplineLanding onViewWalkthrough={() => navigate('/dashboard')} />;
}

export default App;
