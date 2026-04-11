import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import Header from '@/components/Header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useAuth } from '@/contexts/AuthContext';
import { publicApi, authApiClient, Property, Review, formatPrice, getPropertyPhotos } from '@/lib/api';
import { authApi } from '@/lib/auth';
import { getAPIBaseURL } from '@/lib/config';
import { toast } from 'sonner';
import {
  MapPin, Bed, Bath, Maximize, Eye, Star, ArrowLeft,
  Calendar, Loader2, MessageSquare, Home, Wifi, Car,
  Waves, Trees, Wind, Zap, Droplets, Shield, ChevronUp,
  Layers, Sofa, Toilet, Send,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { useWebSocket } from '@/hooks/useWebSocket';
import { BackButton } from '@/components/BackButton';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const TYPE_LABELS: Record<string, string> = {
  apartment: 'Appartement', house: 'Maison', villa: 'Villa',
  studio: 'Studio', colocation: 'Colocation',
};

const RENTAL_LABELS: Record<string, string> = {
  short: 'Court séjour', medium: 'Moyen terme', long: 'Long terme',
};

const FLOOR_LABEL = (f: number | null) => {
  if (f === null || f === undefined) return null;
  if (f === 0) return 'Rez-de-chaussée';
  return `${f}ᵉ étage`;
};

function photoUrl(url: string): string {
  if (!url) return '';
  if (url.startsWith('http')) return url;
  return `${getAPIBaseURL()}${url}`;
}

// ─── Composant ────────────────────────────────────────────────────────────────

export default function PropertyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [property, setProperty] = useState<Property | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [mainPhotoIdx, setMainPhotoIdx] = useState(0);

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [bookingMessage, setBookingMessage] = useState('');
  const [bookingLoading, setBookingLoading] = useState(false);

  const [contactOpen, setContactOpen] = useState(false);
  const [contactMessage, setContactMessage] = useState('');
  const [contactLoading, setContactLoading] = useState(false);
  const [bookingConfirmOpen, setBookingConfirmOpen] = useState(false);

  const token = authApi.getToken();
  const { send: wsSend } = useWebSocket({
    userId: user?.id ?? null,
    token,
    onMessage: () => {}, // pas besoin de recevoir ici
    enabled: !!user,
  });

  useEffect(() => {
    if (id) loadData(id);
  }, [id]);

  const loadData = async (propertyId: string) => {
    setLoading(true);
    try {
      const [prop, revData] = await Promise.all([
        publicApi.getProperty(propertyId),
        publicApi.getPropertyReviews(propertyId),
      ]);
      setProperty(prop);
      setReviews(revData.items);
    } catch {
      toast.error('Impossible de charger la propriété');
    } finally {
      setLoading(false);
    }
  };

  const handleBookingSubmit = () => {
    if (!user) { login(); return; }
    if (!startDate || !endDate) { toast.error('Veuillez remplir les dates'); return; }
    setBookingConfirmOpen(true);
  };

  const handleBooking = async () => {
    if (!user) { login(); return; }
    if (!startDate || !endDate || !property) {
      toast.error('Veuillez remplir les dates'); return;
    }
    setBookingLoading(true);
    try {
      await authApiClient.createBooking({
        property_id: property.id,
        owner_id: property.user_id,
        start_date: startDate,
        end_date: endDate,
        status: 'pending',
        message: bookingMessage || '',
        total_price: property.price_monthly ?? undefined,
      });
      toast.success('Demande de réservation envoyée !');
      setBookingConfirmOpen(false);
      setStartDate(''); setEndDate(''); setBookingMessage('');
    } catch {
      toast.error('Erreur lors de la réservation');
    } finally {
      setBookingLoading(false);
    }
  };

  const handleContact = async () => {
    if (!user) { login(); return; }
    if (!contactMessage.trim() || !property) {
      toast.error('Veuillez écrire un message'); return;
    }
    setContactLoading(true);
    try {
      const content = contactMessage.trim();

      // Essayer via WebSocket (temps réel)
      const sent = wsSend({
        type: 'message',
        property_id: property.id,
        receiver_id: property.user_id,
        content,
      });

      // Fallback REST si WS non connecté
      if (!sent) {
        await authApiClient.sendMessage({
          property_id: property.id,
          sender_id: user.id,
          receiver_id: property.user_id,
          content,
          is_read: false,
        });
      }

      toast.success('Message envoyé !');
      setContactOpen(false);
      setContactMessage('');
      navigate(`/messages?property=${property.id}&with=${property.user_id}`);
    } catch {
      toast.error("Erreur lors de l'envoi du message");
    } finally {
      setContactLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="flex items-center justify-center py-32">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  if (!property) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-20 text-center">
          <p className="text-lg text-muted-foreground mb-4">Propriété introuvable</p>
          <Link to="/"><Button variant="outline"><ArrowLeft className="mr-2 h-4 w-4" />Retour</Button></Link>
        </div>
      </div>
    );
  }

  const photos = getPropertyPhotos(property);
  const avgRating = reviews.length > 0
    ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
    : null;

  const amenities = [
    { key: 'furnished', label: 'Meublé', icon: Sofa },
    { key: 'has_ac', label: 'Climatisation', icon: Wind },
    { key: 'has_wifi', label: 'Wifi', icon: Wifi },
    { key: 'has_parking', label: 'Parking', icon: Car },
    { key: 'has_security', label: 'Sécurité / Gardien', icon: Shield },
    { key: 'has_generator', label: 'Groupe électrogène', icon: Zap },
    { key: 'has_water_tank', label: "Château d'eau", icon: Droplets },
    { key: 'has_balcony', label: 'Balcon / Terrasse', icon: ChevronUp },
    { key: 'has_garden', label: 'Jardin', icon: Trees },
    { key: 'has_pool', label: 'Piscine', icon: Waves },
    { key: 'has_elevator', label: 'Ascenseur', icon: Layers },
  ].filter(a => property[a.key as keyof Property]);

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <div className="container mx-auto px-4 py-6 max-w-7xl">
        <BackButton label="Retour aux propriétés" fallback="/properties" className="mb-4" />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* ── Colonne principale ── */}
          <div className="lg:col-span-2 space-y-6">

            {/* Galerie */}
            {photos.length > 0 ? (
              <div className="space-y-2">
                {/* Image principale */}
                <div className="relative rounded-xl overflow-hidden aspect-[16/10] bg-muted">
                  <img
                    src={photoUrl(photos[mainPhotoIdx])}
                    alt={property.title}
                    className="w-full h-full object-cover transition-all duration-300"
                  />
                  <div className="absolute bottom-3 right-3 flex items-center gap-1 bg-black/60 text-white text-xs rounded-full px-3 py-1">
                    <Eye className="h-3 w-3" />{property.views_count || 0} vues
                  </div>
                  {photos.length > 1 && (
                    <div className="absolute bottom-3 left-3 bg-black/60 text-white text-xs rounded-full px-3 py-1">
                      {mainPhotoIdx + 1} / {photos.length}
                    </div>
                  )}
                </div>

                {/* Miniatures */}
                {photos.length > 1 && (
                  <div className="grid grid-cols-7 gap-1.5">
                    {photos.map((url, idx) => (
                      <button
                        key={idx}
                        onClick={() => setMainPhotoIdx(idx)}
                        className={cn(
                          'relative aspect-video rounded-md overflow-hidden border-2 transition-all',
                          idx === mainPhotoIdx
                            ? 'border-primary ring-1 ring-primary'
                            : 'border-transparent hover:border-primary/50 opacity-70 hover:opacity-100'
                        )}
                      >
                        <img src={photoUrl(url)} alt={`Photo ${idx + 1}`} className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-xl bg-muted aspect-[16/10] flex items-center justify-center text-muted-foreground/30">
                <Home className="h-16 w-16" />
              </div>
            )}

            {/* Titre & badges */}
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <Badge>{TYPE_LABELS[property.property_type] || property.property_type}</Badge>
                {property.rental_type && (
                  <Badge variant="outline">{RENTAL_LABELS[property.rental_type] || property.rental_type}</Badge>
                )}
                <Badge variant={property.status === 'available' ? 'default' : 'secondary'}>
                  {property.status === 'available' ? 'Disponible' : property.status === 'reserved' ? 'Réservé' : 'Indisponible'}
                </Badge>
                {avgRating && (
                  <span className="flex items-center gap-1 text-sm ml-auto">
                    <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                    {avgRating} <span className="text-muted-foreground">({reviews.length} avis)</span>
                  </span>
                )}
              </div>
              <h1 className="text-2xl md:text-3xl font-bold">{property.title}</h1>
              <div className="flex items-center gap-1 text-muted-foreground mt-2">
                <MapPin className="h-4 w-4 shrink-0" />
                <span>
                  {[property.address, property.neighborhood, property.city].filter(Boolean).join(', ')}
                </span>
              </div>
            </div>

            {/* Caractéristiques principales */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y">
              {property.bedrooms != null && (
                <div className="flex items-center gap-2">
                  <Bed className="h-5 w-5 text-primary shrink-0" />
                  <div>
                    <p className="font-semibold">{property.bedrooms}</p>
                    <p className="text-xs text-muted-foreground">Chambre{property.bedrooms > 1 ? 's' : ''}</p>
                  </div>
                </div>
              )}
              {property.living_rooms != null && property.living_rooms > 0 && (
                <div className="flex items-center gap-2">
                  <Sofa className="h-5 w-5 text-primary shrink-0" />
                  <div>
                    <p className="font-semibold">{property.living_rooms}</p>
                    <p className="text-xs text-muted-foreground">Salon{property.living_rooms > 1 ? 's' : ''}</p>
                  </div>
                </div>
              )}
              {property.bathrooms != null && (
                <div className="flex items-center gap-2">
                  <Bath className="h-5 w-5 text-primary shrink-0" />
                  <div>
                    <p className="font-semibold">{property.bathrooms}</p>
                    <p className="text-xs text-muted-foreground">Salle{property.bathrooms > 1 ? 's' : ''} de bain</p>
                  </div>
                </div>
              )}
              {property.toilets != null && (
                <div className="flex items-center gap-2">
                  <Toilet className="h-5 w-5 text-primary shrink-0" />
                  <div>
                    <p className="font-semibold">{property.toilets}</p>
                    <p className="text-xs text-muted-foreground">Toilette{property.toilets > 1 ? 's' : ''}</p>
                  </div>
                </div>
              )}
              {property.area_sqm != null && (
                <div className="flex items-center gap-2">
                  <Maximize className="h-5 w-5 text-primary shrink-0" />
                  <div>
                    <p className="font-semibold">{property.area_sqm} m²</p>
                    <p className="text-xs text-muted-foreground">Surface</p>
                  </div>
                </div>
              )}
              {property.floor != null && (
                <div className="flex items-center gap-2">
                  <Layers className="h-5 w-5 text-primary shrink-0" />
                  <div>
                    <p className="font-semibold text-sm">{FLOOR_LABEL(property.floor)}</p>
                    <p className="text-xs text-muted-foreground">Niveau</p>
                  </div>
                </div>
              )}
            </div>

            {/* Description */}
            {property.description && (
              <div>
                <h2 className="text-lg font-semibold mb-2">Description</h2>
                <p className="text-muted-foreground leading-relaxed whitespace-pre-line">{property.description}</p>
              </div>
            )}

            {/* Équipements */}
            {amenities.length > 0 && (
              <div>
                <h2 className="text-lg font-semibold mb-3">Équipements</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {amenities.map(({ key, label, icon: Icon }) => (
                    <div key={key} className="flex items-center gap-2 p-2.5 rounded-lg bg-muted/50 border">
                      <Icon className="h-4 w-4 text-primary shrink-0" />
                      <span className="text-sm">{label}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Règles */}
            {property.rules && (
              <div>
                <h2 className="text-lg font-semibold mb-2">Règles du logement</h2>
                <p className="text-muted-foreground leading-relaxed whitespace-pre-line">{property.rules}</p>
              </div>
            )}

            {/* Avis */}
            <div>
              <h2 className="text-lg font-semibold mb-4">
                Avis {reviews.length > 0 && `(${reviews.length})`}
              </h2>
              {reviews.length === 0 ? (
                <p className="text-muted-foreground text-sm">Aucun avis pour le moment.</p>
              ) : (
                <div className="space-y-3">
                  {reviews.map(review => (
                    <Card key={review.id}>
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-medium">{review.reviewer_name || 'Anonyme'}</span>
                          <div className="flex items-center gap-0.5">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star key={i} className={cn('h-4 w-4', i < review.rating ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground/20')} />
                            ))}
                          </div>
                        </div>
                        <p className="text-sm text-muted-foreground">{review.comment}</p>
                        {review.created_at && (
                          <p className="text-xs text-muted-foreground/50 mt-1">
                            {new Date(review.created_at).toLocaleDateString('fr-FR')}
                          </p>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* ── Sidebar ── */}
          <div className="space-y-4">
            <Card className="sticky top-20">
              <CardHeader className="pb-3">
                <CardTitle>
                  {property.price_monthly ? (
                    <><span className="text-primary text-2xl">{formatPrice(property.price_monthly)}</span>
                    <span className="text-sm font-normal text-muted-foreground"> /mois</span></>
                  ) : property.price_daily ? (
                    <><span className="text-primary text-2xl">{formatPrice(property.price_daily)}</span>
                    <span className="text-sm font-normal text-muted-foreground"> /jour</span></>
                  ) : (
                    <span className="text-muted-foreground text-base">Prix sur demande</span>
                  )}
                </CardTitle>
                <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
                  {property.price_daily && property.price_monthly && (
                    <span>{formatPrice(property.price_daily)} /jour</span>
                  )}
                  {property.price_weekly && (
                    <span>{formatPrice(property.price_weekly)} /sem</span>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <Separator />
                {user?.id !== property.user_id ? (
                  <div className="space-y-3">
                    <h3 className="font-medium flex items-center gap-2">
                      <Calendar className="h-4 w-4" />Réserver
                    </h3>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-xs text-muted-foreground">Arrivée</label>
                        <Input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} />
                      </div>
                      <div>
                        <label className="text-xs text-muted-foreground">Départ</label>
                        <Input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} />
                      </div>
                    </div>
                    <Textarea
                      placeholder="Message au propriétaire (optionnel)..."
                      value={bookingMessage}
                      onChange={e => setBookingMessage(e.target.value)}
                      rows={3}
                    />
                    <Button className="w-full" onClick={handleBookingSubmit} disabled={bookingLoading}>
                      {bookingLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Calendar className="h-4 w-4 mr-2" />}
                      {user ? 'Envoyer la demande' : 'Se connecter pour réserver'}
                    </Button>
                  </div>
                ) : (
                  <div className="text-center py-2">
                    <p className="text-sm text-muted-foreground">C'est votre bien</p>
                    <Button variant="outline" size="sm" className="mt-2" onClick={() => navigate('/dashboard')}>
                      Gérer depuis le tableau de bord
                    </Button>
                  </div>
                )}
                <Separator />
                {user?.id !== property.user_id && (
                  <Button variant="outline" className="w-full" onClick={() => { if (!user) { login(); return; } setContactOpen(true); }}>
                    <MessageSquare className="h-4 w-4 mr-2" />
                    {user ? 'Contacter le propriétaire' : 'Se connecter pour contacter'}
                  </Button>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Confirmation réservation */}
      <ConfirmDialog
        open={bookingConfirmOpen}
        onOpenChange={setBookingConfirmOpen}
        title="Confirmer la réservation"
        description={
          <div className="space-y-1">
            <p>Vous allez envoyer une demande de réservation pour :</p>
            <p className="font-semibold">{property?.title}</p>
            <p className="text-sm">Du <span className="font-medium">{startDate}</span> au <span className="font-medium">{endDate}</span></p>
            {property?.price_monthly && <p className="text-sm">Montant estimé : <span className="font-medium text-primary">{formatPrice(property.price_monthly)}/mois</span></p>}
          </div>
        }
        confirmLabel="Envoyer la demande"
        loading={bookingLoading}
        onConfirm={handleBooking}
      />

      {/* Modal contact */}
      <Dialog open={contactOpen} onOpenChange={setContactOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Contacter le propriétaire</DialogTitle>
            <DialogDescription>
              Envoyez un message concernant <span className="font-medium">{property?.title}</span>.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 pt-2">
            <Textarea
              placeholder="Bonjour, je suis intéressé par votre bien..."
              value={contactMessage}
              onChange={e => setContactMessage(e.target.value)}
              rows={5}
              autoFocus
            />
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setContactOpen(false)} disabled={contactLoading}>
                Annuler
              </Button>
              <Button onClick={handleContact} disabled={contactLoading || !contactMessage.trim()}>
                {contactLoading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                <Send className="h-4 w-4 mr-2" />
                Envoyer
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
