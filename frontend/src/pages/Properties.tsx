import { useState, useEffect, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import Header from '@/components/Header';
import PropertyCard from '@/components/PropertyCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { publicApi, Property, PropertyFilters, formatPrice } from '@/lib/api';
import { CITY_NAMES, getNeighborhoods } from '@/lib/benin-geo';
import {
  Search, MapPin, Loader2, Home, SlidersHorizontal,
  X, ChevronLeft, ChevronRight, ArrowLeft,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const CITIES = ['Cotonou', 'Porto-Novo', 'Parakou', 'Abomey-Calavi', 'Bohicon', 'Natitingou'];
const PROPERTY_TYPES = [
  { value: 'apartment', label: 'Appartement' },
  { value: 'house', label: 'Maison' },
  { value: 'villa', label: 'Villa' },
  { value: 'studio', label: 'Studio' },
  { value: 'colocation', label: 'Colocation' },
];
const SORT_OPTIONS = [
  { value: '-created_at', label: 'Plus récents' },
  { value: 'created_at', label: 'Plus anciens' },
  { value: 'price_monthly', label: 'Prix croissant' },
  { value: '-price_monthly', label: 'Prix décroissant' },
  { value: '-views_count', label: 'Plus populaires' },
];
const PAGE_SIZE = 12;

interface Filters {
  city?: string;
  neighborhood?: string;
  property_type?: string;
  rental_type?: string;
  min_price?: number;
  max_price?: number;
  sort?: string;
}

export default function PropertiesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [properties, setProperties] = useState<Property[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);

  const [filters, setFilters] = useState<Filters>({
    city: searchParams.get('city') || undefined,
    property_type: searchParams.get('type') || undefined,
    rental_type: searchParams.get('rental') || undefined,
    sort: '-created_at',
  });
  const [cityInput, setCityInput] = useState(filters.city || '');
  const [neighborhoodInput, setNeighborhoodInput] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  const totalPages = Math.ceil(total / PAGE_SIZE);

  const load = useCallback(async (f: Filters, p: number) => {
    setLoading(true);
    try {
      const params: PropertyFilters & { sort?: string } = {
        city: f.city,
        neighborhood: f.neighborhood,
        property_type: f.property_type,
        rental_type: f.rental_type,
        min_price: f.min_price,
        max_price: f.max_price,
        skip: (p - 1) * PAGE_SIZE,
        limit: PAGE_SIZE,
      };
      const data = await publicApi.getProperties(params);
      setProperties(data.items);
      setTotal(data.total);
    } catch {
      setProperties([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(filters, page);
  }, [filters, page, load]);

  const applyFilters = () => {
    const newFilters: Filters = {
      city: cityInput.trim() || undefined,
      neighborhood: neighborhoodInput.trim() || undefined,
      property_type: filters.property_type,
      rental_type: filters.rental_type,
      min_price: minPrice ? Number(minPrice) : undefined,
      max_price: maxPrice ? Number(maxPrice) : undefined,
      sort: filters.sort,
    };
    setFilters(newFilters);
    setPage(1);
    // Sync URL
    const params: Record<string, string> = {};
    if (newFilters.city) params.city = newFilters.city;
    if (newFilters.property_type) params.type = newFilters.property_type;
    if (newFilters.rental_type) params.rental = newFilters.rental_type;
    setSearchParams(params);
  };

  const resetFilters = () => {
    setCityInput('');
    setNeighborhoodInput('');
    setMinPrice('');
    setMaxPrice('');
    setFilters({ sort: '-created_at' });
    setPage(1);
    setSearchParams({});
  };

  const setCity = (city: string) => {
    setCityInput(city);
    setFilters(f => ({ ...f, city }));
    setPage(1);
  };

  const activeFilterCount = [
    filters.city, filters.neighborhood, filters.property_type,
    filters.rental_type, filters.min_price, filters.max_price,
  ].filter(Boolean).length;

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <div className="container mx-auto px-4 py-6 max-w-7xl">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm text-muted-foreground mb-6">
          <Link to="/" className="hover:text-primary flex items-center gap-1">
            <ArrowLeft className="h-4 w-4" />Accueil
          </Link>
          <span>/</span>
          <span className="text-foreground font-medium">Toutes les propriétés</span>
          {filters.city && <><span>/</span><span className="text-foreground">{filters.city}</span></>}
        </div>

        {/* Barre de recherche principale */}
        <div className="flex gap-2 mb-6">
          <div className="flex-1 flex items-center gap-2 border rounded-lg px-3 bg-background">
            <MapPin className="h-4 w-4 text-muted-foreground shrink-0" />
            <Input
              placeholder="Ville, quartier..."
              value={cityInput}
              onChange={e => setCityInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && applyFilters()}
              className="border-0 shadow-none focus-visible:ring-0"
            />
          </div>
          <Button onClick={applyFilters} className="gap-2">
            <Search className="h-4 w-4" />Rechercher
          </Button>
          <Button
            variant="outline"
            onClick={() => setShowFilters(f => !f)}
            className={cn('gap-2', showFilters && 'border-primary text-primary')}
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filtres
            {activeFilterCount > 0 && (
              <Badge className="h-5 w-5 p-0 flex items-center justify-center text-xs">{activeFilterCount}</Badge>
            )}
          </Button>
        </div>

        {/* Villes rapides */}
        <div className="flex flex-wrap gap-2 mb-4">
          {CITIES.map(city => (
            <button
              key={city}
              onClick={() => setCity(city)}
              className={cn(
                'px-3 py-1 rounded-full text-sm border transition-colors',
                filters.city === city
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'border-border hover:border-primary hover:text-primary'
              )}
            >
              {city}
            </button>
          ))}
          {filters.city && !CITIES.includes(filters.city) && (
            <span className="px-3 py-1 rounded-full text-sm bg-primary text-primary-foreground">{filters.city}</span>
          )}
        </div>

        {/* Panneau filtres avancés */}
        {showFilters && (
          <div className="border rounded-xl p-5 mb-6 bg-muted/30 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <Label>Ville</Label>
                <Select
                  value={filters.city || 'all'}
                  onValueChange={v => {
                    const city = v === 'all' ? undefined : v;
                    setFilters(f => ({ ...f, city, neighborhood: undefined }));
                    setCityInput(city || '');
                    setNeighborhoodInput('');
                  }}
                >
                  <SelectTrigger><SelectValue placeholder="Toutes les villes" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Toutes les villes</SelectItem>
                    {CITY_NAMES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Quartier</Label>
                <Select
                  value={filters.neighborhood || 'all'}
                  onValueChange={v => {
                    setFilters(f => ({ ...f, neighborhood: v === 'all' ? undefined : v }));
                    setNeighborhoodInput(v === 'all' ? '' : v);
                  }}
                  disabled={!filters.city}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={filters.city ? 'Tous les quartiers' : 'Choisir une ville'} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tous les quartiers</SelectItem>
                    {getNeighborhoods(filters.city || '').map(n => (
                      <SelectItem key={n} value={n}>{n}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Type de bien</Label>
                <Select value={filters.property_type || 'all'} onValueChange={v => setFilters(f => ({ ...f, property_type: v === 'all' ? undefined : v }))}>
                  <SelectTrigger><SelectValue placeholder="Tous" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tous les types</SelectItem>
                    {PROPERTY_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Durée de location</Label>
                <Select value={filters.rental_type || 'all'} onValueChange={v => setFilters(f => ({ ...f, rental_type: v === 'all' ? undefined : v }))}>
                  <SelectTrigger><SelectValue placeholder="Toutes" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Toutes durées</SelectItem>
                    <SelectItem value="short">Court séjour</SelectItem>
                    <SelectItem value="medium">Moyen terme</SelectItem>
                    <SelectItem value="long">Long terme</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Trier par</Label>
                <Select value={filters.sort || '-created_at'} onValueChange={v => setFilters(f => ({ ...f, sort: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {SORT_OPTIONS.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Separator />

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Prix min (FCFA/mois)</Label>
                <Input type="number" placeholder="0" value={minPrice} onChange={e => setMinPrice(e.target.value)} />
              </div>
              <div>
                <Label>Prix max (FCFA/mois)</Label>
                <Input type="number" placeholder="Illimité" value={maxPrice} onChange={e => setMaxPrice(e.target.value)} />
              </div>
            </div>

            <div className="flex gap-3 justify-end">
              <Button variant="outline" onClick={resetFilters} className="gap-2">
                <X className="h-4 w-4" />Réinitialiser
              </Button>
              <Button onClick={applyFilters} className="gap-2">
                <Search className="h-4 w-4" />Appliquer
              </Button>
            </div>
          </div>
        )}

        {/* En-tête résultats */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold">
              {filters.city ? `Propriétés à ${filters.city}` : 'Toutes les propriétés'}
            </h1>
            <p className="text-sm text-muted-foreground">
              {loading ? '...' : `${total} logement${total !== 1 ? 's' : ''} trouvé${total !== 1 ? 's' : ''}`}
            </p>
          </div>
          {/* Tri rapide sur desktop */}
          <div className="hidden sm:block">
            <Select value={filters.sort || '-created_at'} onValueChange={v => { setFilters(f => ({ ...f, sort: v })); setPage(1); }}>
              <SelectTrigger className="w-[180px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {SORT_OPTIONS.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Filtres actifs */}
        {activeFilterCount > 0 && (
          <div className="flex flex-wrap gap-2 mb-4">
            {filters.city && (
              <Badge variant="secondary" className="gap-1 cursor-pointer" onClick={() => { setFilters(f => ({ ...f, city: undefined })); setCityInput(''); }}>
                Ville: {filters.city}<X className="h-3 w-3" />
              </Badge>
            )}
            {filters.neighborhood && (
              <Badge variant="secondary" className="gap-1 cursor-pointer" onClick={() => { setFilters(f => ({ ...f, neighborhood: undefined })); setNeighborhoodInput(''); }}>
                Quartier: {filters.neighborhood}<X className="h-3 w-3" />
              </Badge>
            )}
            {filters.property_type && (
              <Badge variant="secondary" className="gap-1 cursor-pointer" onClick={() => setFilters(f => ({ ...f, property_type: undefined }))}>
                {PROPERTY_TYPES.find(t => t.value === filters.property_type)?.label}<X className="h-3 w-3" />
              </Badge>
            )}
            {filters.rental_type && (
              <Badge variant="secondary" className="gap-1 cursor-pointer" onClick={() => setFilters(f => ({ ...f, rental_type: undefined }))}>
                {filters.rental_type === 'short' ? 'Court séjour' : filters.rental_type === 'medium' ? 'Moyen terme' : 'Long terme'}
                <X className="h-3 w-3" />
              </Badge>
            )}
            {(filters.min_price || filters.max_price) && (
              <Badge variant="secondary" className="gap-1 cursor-pointer" onClick={() => { setFilters(f => ({ ...f, min_price: undefined, max_price: undefined })); setMinPrice(''); setMaxPrice(''); }}>
                Prix: {filters.min_price ? formatPrice(filters.min_price) : '0'} – {filters.max_price ? formatPrice(filters.max_price) : '∞'}
                <X className="h-3 w-3" />
              </Badge>
            )}
            <button onClick={resetFilters} className="text-xs text-muted-foreground hover:text-destructive underline">
              Tout effacer
            </button>
          </div>
        )}

        {/* Grille */}
        {loading ? (
          <div className="flex items-center justify-center py-32">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : properties.length === 0 ? (
          <div className="text-center py-32 space-y-4">
            <Home className="h-14 w-14 mx-auto text-muted-foreground/30" />
            <p className="text-lg font-medium">Aucune propriété trouvée</p>
            <p className="text-muted-foreground text-sm">Essayez de modifier vos critères de recherche</p>
            <Button variant="outline" onClick={resetFilters}>Réinitialiser les filtres</Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 items-stretch">
            {properties.map(p => <PropertyCard key={p.id} property={p} />)}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && !loading && (
          <div className="flex items-center justify-center gap-2 mt-10">
            <Button
              variant="outline" size="sm"
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
              const p = totalPages <= 7 ? i + 1 : page <= 4 ? i + 1 : page >= totalPages - 3 ? totalPages - 6 + i : page - 3 + i;
              return (
                <Button
                  key={p} variant={p === page ? 'default' : 'outline'} size="sm"
                  onClick={() => setPage(p)}
                  className="w-9"
                >
                  {p}
                </Button>
              );
            })}
            <Button
              variant="outline" size="sm"
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
