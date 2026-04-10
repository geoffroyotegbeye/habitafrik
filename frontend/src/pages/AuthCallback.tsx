import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export default function AuthCallback() {
  const navigate = useNavigate();

  useEffect(() => {
    // Lire le token depuis le fragment URL (#token=...&expires_at=...)
    const hash = window.location.hash.substring(1);
    const params = new URLSearchParams(hash);
    const token = params.get('token');
    const expiresAt = params.get('expires_at');

    if (token) {
      localStorage.setItem('dev_token', token);
      if (expiresAt) localStorage.setItem('auth_expires_at', expiresAt);
      window.history.replaceState(null, '', window.location.pathname);
      navigate('/dashboard', { replace: true });
    } else {
      navigate('/auth/error?msg=No+token+received', { replace: true });
    }
  }, [navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4" />
        <p className="text-muted-foreground">Authentification en cours...</p>
      </div>
    </div>
  );
}
