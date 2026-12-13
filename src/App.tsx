import { useEffect } from 'react';
import { PodcastDistributionPage } from './pages/PodcastDistributionPage';

export const ROUTE_PATH = '/podcast/distribution';

export default function App() {
  useEffect(() => {
    if (window.location.pathname !== ROUTE_PATH) {
      window.history.replaceState({}, '', ROUTE_PATH);
    }
  }, []);

  return <PodcastDistributionPage />;
}
