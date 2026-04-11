import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { BackButton } from '@/components/BackButton';
import { AlertCircle } from 'lucide-react';

export default function AuthErrorPage() {
  const [searchParams] = useSearchParams();
  const [countdown, setCountdown] = useState(5);
  const errorMessage = searchParams.get('msg') || "Une erreur d'authentification s'est produite.";

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) { clearInterval(timer); window.location.href = '/'; return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background p-6 text-center">
      <div className="space-y-6 max-w-md">
        <div className="flex justify-center">
          <AlertCircle className="h-12 w-12 text-destructive" strokeWidth={1.5} />
        </div>
        <h1 className="text-2xl font-bold">Erreur d'authentification</h1>
        <p className="text-muted-foreground">{errorMessage}</p>
        <p className="text-sm text-muted-foreground">
          Redirection dans <span className="text-primary font-semibold">{countdown}</span> secondes...
        </p>
        <div className="flex items-center justify-center gap-4">
          <BackButton label="Retour" fallback="/" />
          <Button onClick={() => window.location.href = '/'}>Aller à l'accueil</Button>
        </div>
      </div>
    </div>
  );
}
