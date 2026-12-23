import { useEffect, useState } from 'react';
import LoginScreen from './LoginScreen.jsx';
import LiveEditor from './LiveEditor.jsx';
import { restoreSession, signOut, onSignedOut } from './auth.js';

export default function AdminApp() {
  const [status, setStatus] = useState('checking'); // 'checking' | 'out' | 'in'

  useEffect(() => {
    let cancelled = false;
    restoreSession().then((ok) => {
      if (!cancelled) setStatus(ok ? 'in' : 'out');
    });
    const unsubscribe = onSignedOut(() => setStatus('out'));
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  async function handleLogout() {
    await signOut();
    setStatus('out');
  }

  if (status === 'checking') {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-[var(--bg)]">
        <p role="status" className="text-[13px] text-[var(--text-muted)]">Oturum kontrol ediliyor…</p>
      </div>
    );
  }
  if (status === 'out') return <LoginScreen onSuccess={() => setStatus('in')} />;
  return <LiveEditor onLogout={handleLogout} />;
}
