import { useState, useEffect } from 'react';
import LandingPage from './pages/LandingPage';
import CreateRoomPage from './pages/CreateRoomPage';
import JoinRoomPage from './pages/JoinRoomPage';
import ChatRoomPage from './pages/ChatRoomPage';

export default function App() {
  const [currentHash, setCurrentHash] = useState(window.location.hash || '#/');

  useEffect(() => {
    const handleHashChange = () => {
      setCurrentHash(window.location.hash || '#/');
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => {
      window.removeEventListener('hashchange', handleHashChange);
    };
  }, []);

  // Parse hash router
  const hash = currentHash;

  if (hash === '' || hash === '#/') {
    return <LandingPage />;
  }
  
  if (hash === '#/create') {
    return <CreateRoomPage />;
  }
  
  if (hash === '#/join') {
    return <JoinRoomPage />;
  }
  
  if (hash.startsWith('#/room/')) {
    // Extract room code, e.g. #/room/ABC123
    const code = hash.replace('#/room/', '').split('?')[0];
    if (code) {
      return <ChatRoomPage roomId={code.toUpperCase()} />;
    }
  }

  // Fallback default
  return <LandingPage />;
}
