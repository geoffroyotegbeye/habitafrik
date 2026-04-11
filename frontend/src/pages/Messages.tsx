import { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { authApiClient, publicApi, Message } from '@/lib/api';
import { authApi } from '@/lib/auth';
import { toast } from 'sonner';
import { Loader2, MessageSquare, Send, ArrowLeft, Home, Wifi, WifiOff, Search, ExternalLink } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useWebSocket } from '@/hooks/useWebSocket';

interface Conversation {
  key: string;
  property_id: string;
  other_user_id: string;
  last_message: Message;
  unread: number;
}

function buildConversations(messages: Message[], myId: string): Conversation[] {
  const map = new Map<string, Conversation>();
  for (const msg of messages) {
    const other = msg.sender_id === myId ? msg.receiver_id : msg.sender_id;
    const key = `${msg.property_id}__${other}`;
    const existing = map.get(key);
    const isNewer = !existing || new Date(msg.created_at || 0) > new Date(existing.last_message.created_at || 0);
    const unreadIncr = msg.receiver_id === myId && !msg.is_read ? 1 : 0;
    if (!existing) {
      map.set(key, { key, property_id: msg.property_id, other_user_id: other, last_message: msg, unread: unreadIncr });
    } else {
      map.set(key, { ...existing, last_message: isNewer ? msg : existing.last_message, unread: existing.unread + unreadIncr });
    }
  }
  return Array.from(map.values()).sort(
    (a, b) => new Date(b.last_message.created_at || 0).getTime() - new Date(a.last_message.created_at || 0).getTime()
  );
}

function getInitials(name: string): string {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
}

function formatMsgTime(iso: string | null): string {
  if (!iso) return '';
  return new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

function formatConvTime(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  const now = new Date();
  const yesterday = new Date(now); yesterday.setDate(now.getDate() - 1);
  if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  if (d.toDateString() === yesterday.toDateString()) return 'Hier';
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
}

function formatDateSeparator(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  const now = new Date();
  const yesterday = new Date(now); yesterday.setDate(now.getDate() - 1);
  if (d.toDateString() === now.toDateString()) return "Aujourd'hui";
  if (d.toDateString() === yesterday.toDateString()) return 'Hier';
  return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
}

function Avatar({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' | 'lg' }) {
  const colors = ['bg-violet-500', 'bg-blue-500', 'bg-green-500', 'bg-orange-500', 'bg-pink-500', 'bg-teal-500'];
  const color = colors[name.charCodeAt(0) % colors.length];
  const sz = size === 'sm' ? 'w-8 h-8 text-xs' : size === 'lg' ? 'w-12 h-12 text-base' : 'w-10 h-10 text-sm';
  return (
    <div className={cn('rounded-full flex items-center justify-center font-semibold text-white shrink-0', color, sz)}>
      {getInitials(name)}
    </div>
  );
}

export default function MessagesPage() {
  const { user, loading: authLoading, login } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [messages, setMessages] = useState<Message[]>([]);
  const [propertyTitles, setPropertyTitles] = useState<Record<string, string>>({});
  const [userNames, setUserNames] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [input, setInput] = useState('');
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [search, setSearch] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const pendingKeyRef = useRef<string | null>(null);
  const token = authApi.getToken();

  // ── markAsRead déclaré EN PREMIER pour être disponible dans les useEffect ──
  const markAsRead = useCallback((conv: { property_id: string; other_user_id: string }) => {
    if (!user) return;
    setMessages(prev => prev.map(m =>
      m.property_id === conv.property_id &&
      m.sender_id === conv.other_user_id &&
      m.receiver_id === user.id &&
      !m.is_read ? { ...m, is_read: true } : m
    ));
    authApiClient.markConversationRead(conv.property_id, conv.other_user_id).catch(() => {});
  }, [user]);

  const handleSelectConv = useCallback((key: string, conv: { property_id: string; other_user_id: string }) => {
    setActiveKey(key);
    markAsRead(conv);
  }, [markAsRead]);

  const loadMessages = useCallback(async () => {
    if (!user) return;
    try {
      const data = await authApiClient.getMyMessages(0, 200);
      const items: Message[] = data.items ?? [];
      setMessages(items);
      const propIds = [...new Set(items.map(m => m.property_id))];
      const missingProps = propIds.filter(id => !propertyTitles[id]);
      if (missingProps.length > 0) {
        const results = await Promise.allSettled(missingProps.map(id => publicApi.getProperty(id)));
        const t: Record<string, string> = {};
        results.forEach((r, i) => { if (r.status === 'fulfilled') t[missingProps[i]] = r.value.title; });
        setPropertyTitles(prev => ({ ...prev, ...t }));
      }
      const otherIds = [...new Set(items.map(m => m.sender_id === user.id ? m.receiver_id : m.sender_id))];
      const missingUsers = otherIds.filter(id => !userNames[id]);
      if (missingUsers.length > 0) {
        const results = await Promise.allSettled(missingUsers.map(id => authApiClient.getUserPublic(id)));
        const n: Record<string, string> = {};
        results.forEach((r, i) => { if (r.status === 'fulfilled') n[missingUsers[i]] = r.value.name || r.value.email; });
        setUserNames(prev => ({ ...prev, ...n }));
      }
    } catch { /* silencieux */ }
    finally { setLoading(false); }
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (user) loadMessages(); }, [user, loadMessages]);

  // Ouvrir une conversation depuis l'URL
  useEffect(() => {
    const prop = searchParams.get('property');
    const with_ = searchParams.get('with');
    if (prop && with_) {
      const key = `${prop}__${with_}`;
      pendingKeyRef.current = key;
      setActiveKey(key);
    }
  }, [searchParams]);

  // Si la conv n'existe pas encore, attendre qu'elle apparaisse puis la marquer lue
  useEffect(() => {
    if (!pendingKeyRef.current || !user) return;
    const exists = buildConversations(messages, user.id).find(c => c.key === pendingKeyRef.current);
    if (exists) {
      setActiveKey(pendingKeyRef.current);
      markAsRead(exists);
      pendingKeyRef.current = null;
    }
  }, [messages, user, markAsRead]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, activeKey]);

  useEffect(() => {
    if (activeKey) setTimeout(() => inputRef.current?.focus(), 100);
  }, [activeKey]);

  const handleWsMessage = useCallback(async (data: Record<string, unknown>) => {
    if (data.type === 'message') {
      const msg = data as unknown as Message;
      setMessages(prev => prev.find(m => m.id === msg.id) ? prev : [...prev, msg]);
      if (msg.property_id && !propertyTitles[msg.property_id]) {
        try { const p = await publicApi.getProperty(msg.property_id); setPropertyTitles(prev => ({ ...prev, [msg.property_id]: p.title })); } catch { /* */ }
      }
      if (msg.sender_id && user && msg.sender_id !== user.id && !userNames[msg.sender_id]) {
        try { const u = await authApiClient.getUserPublic(msg.sender_id); setUserNames(prev => ({ ...prev, [msg.sender_id]: u.name || u.email })); } catch { /* */ }
      }
    } else if (data.type === 'error') {
      toast.error(data.message as string || 'Erreur WebSocket');
    }
  }, [propertyTitles, userNames, user]); // eslint-disable-line react-hooks/exhaustive-deps

  const { send } = useWebSocket({ userId: user?.id ?? null, token, onMessage: handleWsMessage, enabled: !!user });

  useEffect(() => {
    if (!user) return;
    const interval = setInterval(() => setWsConnected(send({ type: 'ping' })), 5000);
    return () => clearInterval(interval);
  }, [user, send]);

  if (authLoading) return (
    <div className="h-screen flex items-center justify-center bg-background">
      <Loader2 className="h-8 w-8 animate-spin text-primary" />
    </div>
  );

  if (!user) return (
    <div className="h-screen flex flex-col items-center justify-center bg-background gap-4">
      <MessageSquare className="h-14 w-14 text-muted-foreground/30" />
      <h2 className="text-xl font-semibold">Connectez-vous pour voir vos messages</h2>
      <Button onClick={login}>Se connecter</Button>
    </div>
  );

  const allConversations = buildConversations(messages, user.id);
  const conversations = search.trim()
    ? allConversations.filter(c =>
        (userNames[c.other_user_id] ?? '').toLowerCase().includes(search.toLowerCase()) ||
        (propertyTitles[c.property_id] ?? '').toLowerCase().includes(search.toLowerCase())
      )
    : allConversations;

  const activeConv = allConversations.find(c => c.key === activeKey) ?? null;
  const convMessages = activeConv
    ? messages
        .filter(m => m.property_id === activeConv.property_id &&
          (m.sender_id === activeConv.other_user_id || m.receiver_id === activeConv.other_user_id))
        .sort((a, b) => new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime())
    : [];

  const groupedMessages: { date: string; msgs: Message[] }[] = [];
  for (const msg of convMessages) {
    const dateKey = msg.created_at ? new Date(msg.created_at).toDateString() : 'unknown';
    const last = groupedMessages[groupedMessages.length - 1];
    if (!last || last.date !== dateKey) groupedMessages.push({ date: dateKey, msgs: [msg] });
    else last.msgs.push(msg);
  }

  const handleSend = async () => {
    if (!input.trim() || !activeConv || !user) return;
    setSending(true);
    const content = input.trim();
    setInput('');
    const sent = send({ type: 'message', property_id: activeConv.property_id, receiver_id: activeConv.other_user_id, content });
    if (!sent) {
      try {
        const msg = await authApiClient.sendMessage({ property_id: activeConv.property_id, sender_id: user.id, receiver_id: activeConv.other_user_id, content, is_read: false });
        setMessages(prev => [...prev, msg]);
      } catch { toast.error("Erreur lors de l'envoi"); setInput(content); }
    }
    setSending(false);
  };

  const otherName = activeConv ? (userNames[activeConv.other_user_id] ?? 'Utilisateur') : '';
  const propTitle = activeConv ? (propertyTitles[activeConv.property_id] ?? '') : '';

  return (
    <div className="h-screen flex flex-col bg-background overflow-hidden">
      {/* Topbar */}
      <div className="h-14 border-b bg-background/95 backdrop-blur flex items-center px-4 gap-3 shrink-0 z-10">
        <button onClick={() => navigate(-1)} className="text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <MessageSquare className="h-5 w-5 text-primary" />
        <span className="font-semibold text-lg">Messages</span>
        <div className={cn('ml-auto flex items-center gap-1.5 text-xs px-2 py-1 rounded-full', wsConnected ? 'bg-green-100 text-green-700' : 'bg-muted text-muted-foreground')}>
          {wsConnected ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
          {wsConnected ? 'En ligne' : 'Reconnexion...'}
        </div>
      </div>

      <div className="flex flex-1 min-h-0">
        {/* Sidebar */}
        <div className={cn('flex flex-col border-r bg-background shrink-0 w-full md:w-80', activeKey ? 'hidden md:flex' : 'flex')}>
          <div className="p-3 border-b">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Rechercher..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 bg-muted/50 border-0 focus-visible:ring-1" />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <div className="flex justify-center py-12"><Loader2 className="h-5 w-5 animate-spin text-primary" /></div>
            ) : conversations.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 px-6 text-center gap-3">
                <MessageSquare className="h-10 w-10 text-muted-foreground/30" />
                <p className="text-sm text-muted-foreground">{search ? 'Aucun résultat' : 'Aucune conversation'}</p>
                {!search && <Button variant="outline" size="sm" onClick={() => navigate('/properties')}>Parcourir les propriétés</Button>}
              </div>
            ) : conversations.map(conv => {
              const name = userNames[conv.other_user_id] ?? 'Utilisateur';
              const title = propertyTitles[conv.property_id] ?? '';
              const isActive = activeKey === conv.key;
              const isMine = conv.last_message.sender_id === user.id;
              return (
                <button
                  key={conv.key}
                  onClick={() => handleSelectConv(conv.key, conv)}
                  className={cn('w-full flex items-center gap-3 px-4 py-3.5 border-b transition-colors text-left', isActive ? 'bg-primary/5 border-l-2 border-l-primary' : 'hover:bg-muted/40')}
                >
                  <Avatar name={name} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <span className={cn('text-sm truncate', conv.unread > 0 ? 'font-semibold' : 'font-medium')}>{name}</span>
                      <span className="text-xs text-muted-foreground shrink-0">{formatConvTime(conv.last_message.created_at)}</span>
                    </div>
                    {title && <p className="text-xs text-primary truncate flex items-center gap-1 mb-0.5"><Home className="h-2.5 w-2.5 shrink-0" />{title}</p>}
                    <div className="flex items-center justify-between gap-2">
                      <p className={cn('text-xs truncate', conv.unread > 0 ? 'text-foreground font-medium' : 'text-muted-foreground')}>
                        {isMine && <span className="text-muted-foreground">Vous : </span>}
                        {conv.last_message.content}
                      </p>
                      {conv.unread > 0 && (
                        <span className="bg-primary text-primary-foreground text-xs rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1 shrink-0 font-medium">
                          {conv.unread > 99 ? '99+' : conv.unread}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Zone chat */}
        <div className={cn('flex-1 flex flex-col min-w-0', !activeKey && 'hidden md:flex')}>
          {!activeConv ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center px-8">
              <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center">
                <MessageSquare className="h-10 w-10 text-primary/50" />
              </div>
              <div>
                <p className="font-semibold text-lg">Vos messages</p>
                <p className="text-sm text-muted-foreground mt-1">Sélectionnez une conversation pour commencer</p>
              </div>
            </div>
          ) : (
            <>
              <div className="h-16 border-b px-4 flex items-center gap-3 bg-background shrink-0">
                <button className="md:hidden text-muted-foreground hover:text-foreground" onClick={() => setActiveKey(null)}>
                  <ArrowLeft className="h-5 w-5" />
                </button>
                <Avatar name={otherName} />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm truncate">{otherName}</p>
                  {propTitle && <p className="text-xs text-muted-foreground truncate flex items-center gap-1"><Home className="h-3 w-3 shrink-0" />{propTitle}</p>}
                </div>
                <button onClick={() => navigate(`/property/${activeConv.property_id}`)} className="flex items-center gap-1.5 text-xs text-primary hover:underline shrink-0 border rounded-lg px-3 py-1.5 hover:bg-primary/5 transition-colors">
                  <ExternalLink className="h-3.5 w-3.5" />Voir le bien
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-4 py-4 space-y-1" style={{ background: 'hsl(var(--muted)/0.2)' }}>
                {groupedMessages.map(({ date, msgs }) => (
                  <div key={date}>
                    <div className="flex items-center gap-3 my-4">
                      <div className="flex-1 h-px bg-border" />
                      <span className="text-xs text-muted-foreground bg-background px-3 py-1 rounded-full border">{formatDateSeparator(msgs[0].created_at)}</span>
                      <div className="flex-1 h-px bg-border" />
                    </div>
                    <div className="space-y-1">
                      {msgs.map((msg, idx) => {
                        const isMine = msg.sender_id === user.id;
                        const prevMsg = idx > 0 ? msgs[idx - 1] : null;
                        const nextMsg = idx < msgs.length - 1 ? msgs[idx + 1] : null;
                        const isFirst = !prevMsg || prevMsg.sender_id !== msg.sender_id;
                        const isLast = !nextMsg || nextMsg.sender_id !== msg.sender_id;
                        return (
                          <div key={msg.id} className={cn('flex items-end gap-2', isMine ? 'justify-end' : 'justify-start', !isLast && 'mb-0.5')}>
                            {!isMine && <div className="w-7 shrink-0">{isLast && <Avatar name={otherName} size="sm" />}</div>}
                            <div className={cn('flex flex-col max-w-[70%]', isMine ? 'items-end' : 'items-start')}>
                              <div className={cn(
                                'px-4 py-2.5 text-sm leading-relaxed shadow-sm rounded-2xl',
                                isMine ? 'bg-primary text-primary-foreground' : 'bg-background border',
                                isMine ? [isFirst && 'rounded-tr-md', isLast && 'rounded-br-md'] : [isFirst && 'rounded-tl-md', isLast && 'rounded-bl-md']
                              )}>
                                <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                              </div>
                              {isLast && msg.created_at && (
                                <span className="text-[10px] mt-1 px-1 text-muted-foreground">{formatMsgTime(msg.created_at)}</span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
                <div ref={bottomRef} />
              </div>

              <div className="border-t bg-background px-4 py-3 shrink-0">
                <div className="flex items-center gap-2 bg-muted/50 rounded-2xl px-4 py-2 border focus-within:border-primary transition-colors">
                  <input
                    ref={inputRef}
                    placeholder="Écrire un message..."
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSend())}
                    disabled={sending}
                    className="flex-1 bg-transparent outline-none text-sm placeholder:text-muted-foreground"
                  />
                  <button
                    onClick={handleSend}
                    disabled={sending || !input.trim()}
                    className={cn('w-8 h-8 rounded-full flex items-center justify-center transition-all shrink-0', input.trim() ? 'bg-primary text-primary-foreground hover:bg-primary/90' : 'bg-muted text-muted-foreground')}
                  >
                    {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
