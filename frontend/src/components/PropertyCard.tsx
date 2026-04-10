import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MapPin, Bed, Bath, Maximize, Eye, Wifi, Car, Waves, Home } from 'lucide-react';
import { Property, getPropertyPhotos, formatPrice } from '@/lib/api';
import { getAPIBaseURL } from '@/lib/config';
import { cn } from '@/lib/utils';

const TYPE_LABELS: Record<string, string> = {
  apartment: 'Appartement', house: 'Maison', villa: 'Villa',
  studio: 'Studio', colocation: 'Colocation',
};

const RENTAL_LABELS: Record<string, string> = {
  short: 'Court séjour', medium: 'Moyen terme', long: 'Long terme',
};

function imgUrl(url: string): string {
  if (!url) return '';
  if (url.startsWith('http')) return url;
  return `${getAPIBaseURL()}${url}`;
}

interface Props {
  property: Property;
  className?: string;
}

export default function PropertyCard({ property, className }: Props) {
  const photos = getPropertyPhotos(property);
  const cover = photos[0];
  const price = property.price_monthly ?? property.price_daily ?? null;
  const priceLabel = property.price_monthly ? '/mois' : property.price_daily ? '/jour' : '';

  return (
    <Link to={`/property/${property.id}`} className="group block h-full">
      <Card className={cn(
        'overflow-hidden border hover:shadow-lg transition-all duration-300 group-hover:-translate-y-1 flex flex-col h-full',
        className
      )}>

        {/* ── Zone image — hauteur fixe, jamais déformée ── */}
        <div className="relative w-full overflow-hidden bg-muted" style={{ height: '200px', flexShrink: 0 }}>
          {cover ? (
            <img
              src={imgUrl(cover)}
              alt={property.title}
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              onError={e => {
                // Si l'image échoue, afficher le placeholder
                (e.target as HTMLImageElement).style.display = 'none';
                (e.target as HTMLImageElement).nextElementSibling?.classList.remove('hidden');
              }}
            />
          ) : null}

          {/* Placeholder — visible si pas d'image ou si l'image échoue */}
          <div className={cn(
            'absolute inset-0 flex items-center justify-center text-muted-foreground/20',
            cover ? 'hidden' : ''
          )}>
            <Home className="h-12 w-12" />
          </div>

          {/* Badges */}
          <div className="absolute top-2 left-2 flex gap-1 flex-wrap max-w-[70%]">
            <Badge variant="secondary" className="bg-background/90 backdrop-blur text-xs px-1.5 py-0.5">
              {TYPE_LABELS[property.property_type] || property.property_type}
            </Badge>
            {property.rental_type && (
              <Badge variant="outline" className="bg-background/90 backdrop-blur text-xs px-1.5 py-0.5">
                {RENTAL_LABELS[property.rental_type] || property.rental_type}
              </Badge>
            )}
          </div>

          {/* Vues */}
          {!!property.views_count && (
            <div className="absolute top-2 right-2 flex items-center gap-1 bg-black/60 text-white rounded-full px-2 py-0.5 text-xs">
              <Eye className="h-3 w-3" />{property.views_count}
            </div>
          )}

          {/* Nb photos */}
          {photos.length > 1 && (
            <div className="absolute bottom-2 right-2 bg-black/60 text-white text-xs px-2 py-0.5 rounded-full">
              {photos.length} photos
            </div>
          )}
        </div>

        {/* ── Contenu — hauteur fixe, flex pour aligner le prix en bas ── */}
        <div className="flex flex-col flex-1 p-4 gap-2">

          {/* Titre — toujours 1 ligne */}
          <h3 className="font-semibold text-sm line-clamp-1 group-hover:text-primary transition-colors">
            {property.title}
          </h3>

          {/* Localisation — toujours 1 ligne */}
          <div className="flex items-center gap-1 text-muted-foreground text-xs">
            <MapPin className="h-3 w-3 shrink-0" />
            <span className="line-clamp-1">
              {[property.neighborhood, property.city].filter(Boolean).join(', ')}
            </span>
          </div>

          {/* Caractéristiques — hauteur fixe même si vide */}
          <div className="flex items-center gap-3 text-xs text-muted-foreground min-h-[18px]">
            {property.bedrooms != null && (
              <span className="flex items-center gap-1"><Bed className="h-3 w-3" />{property.bedrooms}</span>
            )}
            {property.bathrooms != null && (
              <span className="flex items-center gap-1"><Bath className="h-3 w-3" />{property.bathrooms}</span>
            )}
            {property.area_sqm != null && (
              <span className="flex items-center gap-1"><Maximize className="h-3 w-3" />{property.area_sqm} m²</span>
            )}
          </div>

          {/* Équipements — hauteur fixe même si vide */}
          <div className="flex items-center gap-2 min-h-[16px]">
            {property.has_wifi && <Wifi className="h-3 w-3 text-primary" />}
            {property.has_parking && <Car className="h-3 w-3 text-primary" />}
            {property.has_pool && <Waves className="h-3 w-3 text-primary" />}
          </div>

          {/* Prix — toujours en bas grâce au mt-auto */}
          <div className="mt-auto pt-2 border-t flex items-baseline gap-1">
            {price != null ? (
              <>
                <span className="text-base font-bold text-primary">{formatPrice(price)}</span>
                <span className="text-xs text-muted-foreground">{priceLabel}</span>
              </>
            ) : (
              <span className="text-sm text-muted-foreground italic">Prix sur demande</span>
            )}
          </div>
        </div>
      </Card>
    </Link>
  );
}
