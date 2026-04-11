import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Home, Menu, X, User, LogOut, LayoutDashboard, MessageSquare } from 'lucide-react';
import { authApiClient } from '@/lib/api';
import { authApi } from '@/lib/auth';
import { useWebSocket } from '@/hooks/useWebSocket';

export default function Header() {
  const { user, loading, login, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const isActive = (path: string) => path === '/' ? pathname === '/' : pathname.startsWith(path);
  const token = authApi.getToken();

  // Chargement initial des non lus
  useEffect(() => {
    if (!user) { setUnread(0); return; }
    authApiClient.getMyMessages(0, 200).then(data => {
      const count = (data.items ?? []).filter(
        (m: { receiver_id: string; is_read: boolean | null }) => m.receiver_id === user.id && !m.is_read
      ).length;
      setUnread(count);
    }).catch(() => {});
  }, [user]);

  // Incrémenter le badge en temps réel via WS
  useWebSocket({
    userId: user?.id ?? null,
    token,
    onMessage: (data) => {
      if (data.type === 'message' && data.receiver_id === user?.id) {
        setUnread(n => n + 1);
      }
    },
    enabled: !!user,
  });

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2">
          <Home className="h-6 w-6 text-primary" />
          <span className="text-xl font-bold tracking-tight text-primary">Habitafrik</span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-6">
          <Link to="/" className={`text-sm font-medium transition-colors pb-1 relative group ${ isActive('/') ? 'text-primary' : 'hover:text-primary'}`}>
            Accueil
            <span className={`absolute bottom-0 left-0 h-0.5 bg-primary transition-all duration-300 ease-out ${ isActive('/') ? 'w-full' : 'w-0 group-hover:w-full'}`} />
          </Link>
          <Link to="/properties" className={`text-sm font-medium transition-colors pb-1 relative group ${ isActive('/properties') ? 'text-primary' : 'hover:text-primary'}`}>
            Propriétés
            <span className={`absolute bottom-0 left-0 h-0.5 bg-primary transition-all duration-300 ease-out ${ isActive('/properties') ? 'w-full' : 'w-0 group-hover:w-full'}`} />
          </Link>
          {user && (
            <>
              <Link to="/dashboard" className={`text-sm font-medium transition-colors pb-1 relative group ${ isActive('/dashboard') ? 'text-primary' : 'hover:text-primary'}`}>
                Tableau de bord
                <span className={`absolute bottom-0 left-0 h-0.5 bg-primary transition-all duration-300 ease-out ${ isActive('/dashboard') ? 'w-full' : 'w-0 group-hover:w-full'}`} />
              </Link>
              <Link to="/messages" className={`text-sm font-medium transition-colors pb-1 relative group ${ isActive('/messages') ? 'text-primary' : 'hover:text-primary'}`}>
                Messages
                <span className={`absolute bottom-0 left-0 h-0.5 bg-primary transition-all duration-300 ease-out ${ isActive('/messages') ? 'w-full' : 'w-0 group-hover:w-full'}`} />
                {unread > 0 && (
                  <span className="absolute -top-1.5 -right-3 bg-primary text-primary-foreground text-xs rounded-full w-4 h-4 flex items-center justify-center leading-none">
                    {unread > 9 ? '9+' : unread}
                  </span>
                )}
              </Link>
            </>
          )}
        </nav>

        {/* Auth */}
        <div className="hidden md:flex items-center gap-3">
          {loading ? (
            <div className="h-8 w-8 animate-pulse rounded-full bg-muted" />
          ) : user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="gap-2">
                  <User className="h-4 w-4" />
                  {user.name || user.email}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem onClick={() => navigate('/dashboard')}>
                  <LayoutDashboard className="mr-2 h-4 w-4" />
                  Tableau de bord
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/messages')}>
                  <MessageSquare className="mr-2 h-4 w-4" />
                  Messages
                  {unread > 0 && (
                    <span className="ml-auto bg-primary text-primary-foreground text-xs rounded-full px-1.5 py-0.5 leading-none">
                      {unread > 9 ? '9+' : unread}
                    </span>
                  )}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={logout}>
                  <LogOut className="mr-2 h-4 w-4" />
                  Déconnexion
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button onClick={login} size="sm">
              Se connecter
            </Button>
          )}
        </div>

        {/* Mobile toggle */}
        <button className="md:hidden p-2" onClick={() => setMobileOpen(!mobileOpen)}>
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="md:hidden border-t bg-background p-4 space-y-3">
          <Link to="/" className={`block py-2 text-sm font-medium border-l-2 pl-2 ${ isActive('/') ? 'border-primary text-primary' : 'border-transparent'}`} onClick={() => setMobileOpen(false)}>
            Accueil
          </Link>
          <Link to="/properties" className={`block py-2 text-sm font-medium border-l-2 pl-2 ${ isActive('/properties') ? 'border-primary text-primary' : 'border-transparent'}`} onClick={() => setMobileOpen(false)}>
            Propriétés
          </Link>
          {user ? (
            <>
              <Link to="/dashboard" className={`block py-2 text-sm font-medium border-l-2 pl-2 ${ isActive('/dashboard') ? 'border-primary text-primary' : 'border-transparent'}`} onClick={() => setMobileOpen(false)}>
                Tableau de bord
              </Link>
              <Link to="/messages" className={`block py-2 text-sm font-medium border-l-2 pl-2 relative ${ isActive('/messages') ? 'border-primary text-primary' : 'border-transparent'}`} onClick={() => setMobileOpen(false)}>
                Messages
                {unread > 0 && (
                  <span className="ml-2 bg-primary text-primary-foreground text-xs rounded-full px-1.5 py-0.5 leading-none">
                    {unread}
                  </span>
                )}
              </Link>
              <Button variant="outline" className="w-full mt-2" onClick={() => { logout(); setMobileOpen(false); }}>
                <LogOut className="mr-2 h-4 w-4" />
                Déconnexion
              </Button>
            </>
          ) : (
            <Button className="w-full mt-2" onClick={() => { login(); setMobileOpen(false); }}>
              Se connecter
            </Button>
          )}
        </div>
      )}
    </header>
  );
}