import { createRoot } from 'react-dom/client';
import { HashRouter, Routes, Route } from 'react-router-dom';
import Authentication from './pages/Authentication';
import { PeerConnectionProvider } from './contexts/PeerConnectionContext';
import { UserProvider } from './contexts/UserContext';
import Dashboard from './pages/Dashboard';

function App() {
  return (
    <UserProvider>
      <PeerConnectionProvider>
        <HashRouter>
          <Routes>
            <Route path="/" element={<Authentication />} />
            <Route path="/dashboard" element={<Dashboard />} />
          </Routes>
        </HashRouter>
      </PeerConnectionProvider>
    </UserProvider>
  );
}

const root = createRoot(document.getElementById('app') as HTMLElement);
root.render(<App />);