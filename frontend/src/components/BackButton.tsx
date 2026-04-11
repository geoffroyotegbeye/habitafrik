import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';

interface BackButtonProps {
  label?: string;
  className?: string;
  fallback?: string; // route de secours si pas d'historique
}

export function BackButton({ label = 'Retour', className, fallback = '/' }: BackButtonProps) {
  const navigate = useNavigate();
  return (
    <button
      onClick={() => window.history.length > 1 ? navigate(-1) : navigate(fallback)}
      className={cn('inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary transition-colors', className)}
    >
      <ArrowLeft className="h-4 w-4" />
      {label}
    </button>
  );
}
