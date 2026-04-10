import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '@/components/Header';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { authApiClient, Property, Booking, formatPrice, getPropertyPhotos } from '@/lib/api';
import { getAPIBaseURL } from '@/lib/config';
import { toast } from 'sonner';
import { Plus, Home, Calendar, Loader2, Trash2, Edit, Eye } from 'lucide-react';
import PropertyFormStepper, { PropertyFormData } from '@/components/PropertyFormStepper';

const STATUS_COLORS: Record<string, string> = {
  available: 'bg-green-100 text-green-800',
  reserved: 'bg-yellow-100 text-yellow-800',
  unavailable: 'bg-gray-100 text-gray-800',
  pending: 'bg-yellow-100 text-yellow-800',
  confirmed: 'bg-green-100 text-green-800',
  cancelled: 'bg-red-100 text-red-800',
};

const STATUS_LABELS: Record<string, string> = {
  available: 'Disponible',
  reserved: 'Réservé',
  unavailable: 'Indisponible',
  pending: 'En attente',
  confirmed: 'Confirmé',
  cancelled: 'Annulé',
};

function propertyToFormData(p: Property): PropertyFormData {
  return {
    title: p.title, description: p.description, property_type: p.property_type,
    status: p.status, rental_type: p.rental_type,
    bedrooms: p.bedrooms, living_rooms: p.living_rooms, bathrooms: p.bathrooms,
    toilets: p.toilets, floor: p.floor, area_sqm: p.area_sqm,
    price_daily: p.price_daily, price_weekly: p.price_weekly, price_monthly: p.price_monthly,
    address: p.address, city: p.city, neighborhood: p.neighborhood,
    latitude: p.latitude, longitude: p.longitude,
    furnished: p.furnished, has_parking: p.has_parking, has_pool: p.has_pool,
    has_garden: p.has_garden, has_balcony: p.has_balcony, has_elevator: p.has_elevator,
    has_security: p.has_security, has_generator: p.has_generator,
    has_water_tank: p.has_water_tank, has_wifi: p.has_wifi, has_ac: p.has_ac,
    rules: p.rules,
    photo_1: p.photo_1, photo_2: p.photo_2, photo_3: p.photo_3, photo_4: p.photo_4,
    photo_5: p.photo_5, photo_6: p.photo_6, photo_7: p.photo_7,
  };
}

export default function DashboardPage() {
  const { user, loading: authLoading, login } = useAuth();
  const navigate = useNavigate();
  const [properties, setProperties] = useState<Property[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProperty, setEditingProperty] = useState<Property | null>(null);

  useEffect(() => {
    if (!authLoading && !user) return;
    if (user) loadData();
  }, [user, authLoading]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [propData, bookData] = await Promise.all([
        authApiClient.getMyProperties(),
        authApiClient.getMyBookings(),
      ]);
      setProperties(propData.items);
      setBookings(bookData.items);
    } catch {
      toast.error('Erreur lors du chargement des données');
    } finally {
      setLoading(false);
    }
  };

  const openCreate = () => { setEditingProperty(null); setDialogOpen(true); };
  const openEdit = (p: Property) => { setEditingProperty(p); setDialogOpen(true); };
  const closeDialog = () => { setDialogOpen(false); setEditingProperty(null); };

  const handleSuccess = () => { closeDialog(); loadData(); };

  const handleDelete = async (id: number) => {
    if (!confirm('Supprimer cette propriété ?')) return;
    try {
      await authApiClient.deleteProperty(id);
      toast.success('Propriété supprimée');
      loadData();
    } catch {
      toast.error('Erreur lors de la suppression');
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
          <Home className="h-12 w-12 mx-auto text-muted-foreground/50" />
          <h2 className="text-2xl font-bold">Connectez-vous</h2>
          <p className="text-muted-foreground">Vous devez être connecté pour accéder au tableau de bord.</p>
          <Button onClick={login}>Se connecter</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">Tableau de bord</h1>
            <p className="text-muted-foreground">Bienvenue, {user.name || user.email}</p>
          </div>
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4 mr-2" />Ajouter un bien
          </Button>
        </div>

        {/* Dialog stepper */}
        <Dialog open={dialogOpen} onOpenChange={open => { if (!open) closeDialog(); }}>
          <DialogContent className="max-w-3xl w-full h-[90vh] flex flex-col p-0 gap-0 overflow-hidden">
            <DialogHeader className="px-6 pt-6 pb-0 shrink-0">
              <DialogTitle>
                {editingProperty ? 'Modifier la propriété' : 'Ajouter un bien'}
              </DialogTitle>
            </DialogHeader>
            <div className="flex-1 min-h-0 px-6 pb-6 pt-4 overflow-hidden">
              <PropertyFormStepper
                initial={editingProperty ? propertyToFormData(editingProperty) : undefined}
                editingId={editingProperty?.id}
                onSuccess={handleSuccess}
                onCancel={closeDialog}
              />
            </div>
          </DialogContent>
        </Dialog>

        {/* Tabs */}
        <Tabs defaultValue="properties">
          <TabsList>
            <TabsTrigger value="properties" className="gap-2">
              <Home className="h-4 w-4" />
              Mes biens ({properties.length})
            </TabsTrigger>
            <TabsTrigger value="bookings" className="gap-2">
              <Calendar className="h-4 w-4" />
              Réservations ({bookings.length})
            </TabsTrigger>
          </TabsList>

          {/* Propriétés */}
          <TabsContent value="properties" className="mt-6">
            {loading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </div>
            ) : properties.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <Home className="h-10 w-10 mx-auto text-muted-foreground/50 mb-3" />
                  <p className="text-muted-foreground">Vous n'avez pas encore de bien.</p>
                  <Button className="mt-4" onClick={openCreate}>
                    <Plus className="h-4 w-4 mr-2" />Ajouter un bien
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {properties.map(p => {
                  const photos = getPropertyPhotos(p);
                  const cover = photos[0];
                  return (
                    <Card key={p.id} className="overflow-hidden">
                      {/* Miniature */}
                      <div className="aspect-video bg-muted relative">
                        {cover ? (
                          <img
                            src={cover.startsWith('http') ? cover : `${getAPIBaseURL()}${cover}`}
                            alt={p.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="flex items-center justify-center h-full text-muted-foreground/30">
                            <Home className="h-10 w-10" />
                          </div>
                        )}
                        <Badge className={`absolute top-2 right-2 ${STATUS_COLORS[p.status] || ''}`}>
                          {STATUS_LABELS[p.status] || p.status}
                        </Badge>
                        {photos.length > 1 && (
                          <span className="absolute bottom-2 right-2 bg-black/60 text-white text-xs px-2 py-0.5 rounded-full">
                            {photos.length} photos
                          </span>
                        )}
                      </div>
                      <CardContent className="p-4">
                        <h3 className="font-semibold truncate mb-1">{p.title}</h3>
                        <p className="text-sm text-muted-foreground mb-1">
                          {p.city}{p.neighborhood ? `, ${p.neighborhood}` : ''}
                        </p>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground mb-3">
                          {p.bedrooms != null && <span>{p.bedrooms} ch.</span>}
                          {p.bathrooms != null && <span>· {p.bathrooms} sdb</span>}
                          {p.area_sqm != null && <span>· {p.area_sqm} m²</span>}
                        </div>
                        <p className="text-sm font-semibold text-primary mb-3">
                          {p.price_monthly ? formatPrice(p.price_monthly) + '/mois' : p.price_daily ? formatPrice(p.price_daily) + '/jour' : 'Prix non défini'}
                        </p>
                        <div className="flex items-center gap-1 justify-end">
                          <Button variant="ghost" size="sm" onClick={() => navigate(`/property/${p.id}`)}>
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => openEdit(p)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="sm" className="text-destructive" onClick={() => handleDelete(p.id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>

          {/* Réservations */}
          <TabsContent value="bookings" className="mt-6">
            {loading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </div>
            ) : bookings.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <Calendar className="h-10 w-10 mx-auto text-muted-foreground/50 mb-3" />
                  <p className="text-muted-foreground">Aucune réservation pour le moment.</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {bookings.map(b => (
                  <Card key={b.id}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">Propriété #{b.property_id}</p>
                          <p className="text-sm text-muted-foreground">
                            {b.start_date} → {b.end_date}
                          </p>
                          {b.message && <p className="text-sm mt-1">{b.message}</p>}
                        </div>
                        <div className="text-right">
                          <Badge className={STATUS_COLORS[b.status] || ''}>
                            {STATUS_LABELS[b.status] || b.status}
                          </Badge>
                          {b.total_price && (
                            <p className="text-sm font-medium mt-1">{formatPrice(b.total_price)}</p>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
