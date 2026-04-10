import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '@/components/Header';
import PropertyCard from '@/components/PropertyCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { publicApi, Property } from '@/lib/api';
import { Search, MapPin, Loader2, Home, Shield, Star, ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';

const HERO_IMG = 'https://mgx-backend-cdn.metadl.com/generate/images/1103677/2026-04-09/195cf27b-5773-4d9f-a775-b3d4d0e72b0c.png';
const CITIES = ['Cotonou', 'Porto-Novo', 'Parakou', 'Abomey-Calavi'];

// Correspondance coordonnées GPS → ville la plus proche
function nearestCity(lat: number, lon: number): string {
  const coords: Record<string, [number, number]> = {
    'Cotonou': [6.3654, 2.4183],
    'Porto-Novo': [6.4969, 2.6289],
    'Parakou': [9.3370, 2.6280],
    'Abomey-Calavi': [6.4483, 2.3559],
  };
  let best = 'Cotonou';
  let bestDist = Infinity;
  for (const [city, [clat, clon]] of Object.entries(coords)) {
    const d = Math.hypot(lat - clat, lon - clon);
    if (d < bestDist) { bestDist = d; best = city; }
  }
  return best;
}

export default function IndexPage() {
  const navigate = useNavigate();
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [detectedCity, setDetectedCity] = useState<string | null>(null);
  const [activeCity, setActiveCity] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [total, setTotal] = useState(0);

  // Géolocalisation au montage
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        pos => {
          const city = nearestCity(pos.coords.latitude, pos.coords.longitude);
          setDetectedCity(city);
          setActiveCity(city);
        },
        () => {
          // Refus ou erreur → Cotonou par défaut
          setActiveCity('Cotonou');
        },
        { timeout: 5000 }
      );
    } else {
      setActiveCity('Cotonou');
    }
  }, []);

  const loadProperties = useCallback(async (city?: string) => {
    setLoading(true);
    try {
      const data = await publicApi.getProperties({ city, limit: 8, skip: 0 });
      setProperties(data.items);
      setTotal(data.total);
    } catch {
      setProperties([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeCity !== null) loadProperties(activeCity || undefined);
  }, [activeCity, loadProperties]);

  const handleSearch = () => {
    const q = searchInput.trim();
    navigate(q ? `/properties?city=${encodeURIComponent(q)}` : '/properties');
  };

  const handleCityClick = (city: string) => {
    setActiveCity(city);
    setSearchInput('');
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />

      {/* ── Hero ── */}
      <section className="relative h-[70vh] min-h-[500px] flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0">
          <img src={HERO_IMG} alt="Habitafrik" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/40 to-black/70" />
        </div>
        <div className="relative z-10 container mx-auto px-4 text-center text-white space-y-6">
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight leading-tight">
            Trouvez votre logement<br />
            <span className="text-primary">au Bénin</span>
          </h1>
          <p className="text-lg md:text-xl text-white/80 max-w-2xl mx-auto">
            La première plateforme de location entre particuliers dédiée au Bénin.
            Simple, sécurisé et accessible.
          </p>

          {/* Barre de recherche */}
          <div className="max-w-2xl mx-auto mt-8">
            <div className="flex gap-2 bg-white/95 backdrop-blur rounded-xl p-2 shadow-2xl">
              <div className="flex-1 flex items-center gap-2 px-3">
                <MapPin className="h-5 w-5 text-muted-foreground shrink-0" />
                <Input
                  placeholder="Rechercher une ville, un quartier..."
                  value={searchInput}
                  onChange={e => setSearchInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleSearch()}
                  className="border-0 shadow-none focus-visible:ring-0 text-foreground placeholder:text-muted-foreground"
                />
              </div>
              <Button onClick={handleSearch} size="lg" className="rounded-lg px-6">
                <Search className="h-5 w-5 mr-2" />Chercher
              </Button>
            </div>

            {/* Villes rapides */}
            <div className="flex flex-wrap justify-center gap-2 mt-4">
              {CITIES.map(city => (
                <Button
                  key={city}
                  variant="outline"
                  size="sm"
                  className={cn(
                    'border-white/30 text-white hover:bg-white/30 hover:text-white',
                    activeCity === city ? 'bg-white/40 border-white' : 'bg-white/20'
                  )}
                  onClick={() => handleCityClick(city)}
                >
                  {city}
                  {detectedCity === city && (
                    <span className="ml-1 text-xs opacity-70">📍</span>
                  )}
                </Button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Features ── */}
      <section className="py-16 bg-accent/30">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { icon: Home, title: 'Large choix', desc: 'Des milliers de logements vérifiés dans les principales villes du Bénin.' },
              { icon: Shield, title: 'Sécurisé', desc: 'Paiements sécurisés et profils vérifiés pour votre tranquillité.' },
              { icon: Star, title: 'Avis vérifiés', desc: 'Consultez les avis des locataires pour faire le meilleur choix.' },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="text-center space-y-3">
                <div className="mx-auto w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
                  <Icon className="h-7 w-7 text-primary" />
                </div>
                <h3 className="font-semibold text-lg">{title}</h3>
                <p className="text-muted-foreground text-sm">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Propriétés récentes par zone ── */}
      <section id="properties" className="py-16">
        <div className="container mx-auto px-4">

          {/* En-tête section */}
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl md:text-3xl font-bold">
                Propriétés disponibles
                {activeCity && <span className="text-primary"> à {activeCity}</span>}
              </h2>
              <p className="text-muted-foreground mt-1 text-sm">
                {detectedCity && activeCity === detectedCity
                  ? '📍 Basé sur votre position'
                  : 'Les 8 annonces les plus récentes'}
              </p>
            </div>
            <Button
              variant="outline"
              onClick={() => navigate(activeCity ? `/properties?city=${encodeURIComponent(activeCity)}` : '/properties')}
              className="gap-2 shrink-0"
            >
              Voir toutes les annonces
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>

          {/* Sélecteur de ville */}
          <div className="flex flex-wrap gap-2 mb-8">
            {CITIES.map(city => (
              <button
                key={city}
                onClick={() => handleCityClick(city)}
                className={cn(
                  'px-4 py-1.5 rounded-full text-sm border transition-colors',
                  activeCity === city
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'border-border hover:border-primary hover:text-primary'
                )}
              >
                {city}
                {detectedCity === city && <span className="ml-1 text-xs">📍</span>}
              </button>
            ))}
            <button
              onClick={() => { setActiveCity(null); setSearchInput(''); }}
              className={cn(
                'px-4 py-1.5 rounded-full text-sm border transition-colors',
                activeCity === null
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'border-border hover:border-primary hover:text-primary'
              )}
            >
              Tout le Bénin
            </button>
          </div>

          {/* Grille */}
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : properties.length === 0 ? (
            <div className="text-center py-20 space-y-3">
              <Home className="h-12 w-12 mx-auto text-muted-foreground/30" />
              <p className="text-muted-foreground">Aucune propriété disponible dans cette zone pour le moment.</p>
              <Button variant="outline" onClick={() => setActiveCity(null)}>
                Voir tout le Bénin
              </Button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 items-stretch">
                {properties.map(p => <PropertyCard key={p.id} property={p} />)}
              </div>

              {/* Bouton Voir plus */}
              {total > 8 && (
                <div className="text-center mt-10">
                  <Button
                    size="lg"
                    onClick={() => navigate(activeCity ? `/properties?city=${encodeURIComponent(activeCity)}` : '/properties')}
                    className="gap-2 px-8"
                  >
                    Voir les {total - 8} autres annonces
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t bg-muted/30 py-10">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <h4 className="font-bold text-lg mb-3 text-primary">Habitafrik</h4>
              <p className="text-sm text-muted-foreground">
                La plateforme de location P2P dédiée au Bénin. Trouvez ou proposez un logement facilement.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-3">Liens utiles</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="/" className="hover:text-primary transition-colors">Accueil</a></li>
                <li><a href="/properties" className="hover:text-primary transition-colors">Toutes les propriétés</a></li>
                <li><a href="/dashboard" className="hover:text-primary transition-colors">Tableau de bord</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-3">Villes populaires</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                {CITIES.map(c => (
                  <li key={c}>
                    <a href={`/properties?city=${c}`} className="hover:text-primary transition-colors">{c}</a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="mt-8 pt-6 border-t text-center text-xs text-muted-foreground">
            © 2026 Habitafrik. Tous droits réservés.
          </div>
        </div>
      </footer>
    </div>
  );
}
