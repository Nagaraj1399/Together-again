import { AppProvider, useApp } from './context/AppContext';
import { AppShell } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { CirclesPage } from './pages/CirclesPage';
import { JoinCirclePage } from './pages/JoinCirclePage';
import { StudioPage } from './pages/StudioPage';
import { ExplorePage } from './pages/ExplorePage';
import { CreationsPage } from './pages/CreationsPage';

function RouterView() {
  const { ready, route } = useApp();

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF8F2] text-[#254D3C]">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-[#254D3C] border-t-[#C6A76B] rounded-full animate-spin mx-auto" />
          <p className="font-display text-lg">Preparing your memories...</p>
        </div>
      </div>
    );
  }

  return (
    <AppShell>
      {route.page === 'home' && <HomePage />}
      {route.page === 'circles' && (
        <CirclesPage
          selectedCircleId={route.circleId}
          initialOpenCreate={route.openCreate}
        />
      )}
      {route.page === 'join' && (
        <JoinCirclePage circleId={route.circleId} token={route.token} />
      )}
      {route.page === 'studio' && (
        <StudioPage initialTool={route.tool} initialCircleId={route.circleId} />
      )}
      {route.page === 'explore' && <ExplorePage />}
      {route.page === 'creations' && <CreationsPage />}
    </AppShell>
  );
}

export default function App() {
  return (
    <AppProvider>
      <RouterView />
    </AppProvider>
  );
}
