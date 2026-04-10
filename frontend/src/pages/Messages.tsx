import { useState, useEffect } from 'react';
import Header from '@/components/Header';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { authApiClient, Message } from '@/lib/api';
import { toast } from 'sonner';
import { Loader2, MessageSquare, Send } from 'lucide-react';

export default function MessagesPage() {
  const { user, loading: authLoading, login } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) loadMessages();
  }, [user]);

  const loadMessages = async () => {
    setLoading(true);
    try {
      const data = await authApiClient.getMyMessages(0, 100);
      setMessages(data.items);
    } catch (err) {
      console.error('Failed to load messages:', err);
    } finally {
      setLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="flex items-center justify-center py-32">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-20 text-center space-y-4">
          <MessageSquare className="h-12 w-12 mx-auto text-muted-foreground/50" />
          <h2 className="text-2xl font-bold">Connectez-vous</h2>
          <p className="text-muted-foreground">Vous devez être connecté pour voir vos messages.</p>
          <Button onClick={login}>Se connecter</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <div className="container mx-auto px-4 py-8">
        <h1 className="text-2xl md:text-3xl font-bold mb-6">Messages</h1>

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : messages.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <MessageSquare className="h-10 w-10 mx-auto text-muted-foreground/50 mb-3" />
              <p className="text-muted-foreground">Aucun message pour le moment.</p>
              <p className="text-sm text-muted-foreground mt-1">
                Contactez un propriétaire depuis une page de propriété pour démarrer une conversation.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {messages.map((msg) => {
              const isSent = msg.sender_id === user.id;
              return (
                <Card key={msg.id} className={isSent ? 'ml-8' : 'mr-8'}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs font-medium text-muted-foreground">
                            {isSent ? 'Vous' : `Utilisateur`}
                          </span>
                          <span className="text-xs text-muted-foreground/60">
                            · Propriété #{msg.property_id}
                          </span>
                        </div>
                        <p className="text-sm">{msg.content}</p>
                      </div>
                      {msg.created_at && (
                        <span className="text-xs text-muted-foreground/60 flex-shrink-0">
                          {new Date(msg.created_at).toLocaleDateString('fr-FR')}
                        </span>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}