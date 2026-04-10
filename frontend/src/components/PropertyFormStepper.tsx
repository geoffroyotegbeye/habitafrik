import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { authApiClient, getPropertyPhotos, Property } from '@/lib/api';
import { getAPIBaseURL } from '@/lib/config';
import { BENIN_CITIES, CITY_NAMES, getNeighborhoods } from '@/lib/benin-geo';
import { toast } from 'sonner';
import { ChevronLeft, ChevronRight, Loader2, Upload, X, Check } from 'lucide-react';
import { cn } from '@/lib/utils';

// ─── Types ────────────────────────────────────────────────────────────────────

export type PropertyFormData = Omit<Partial<Property>, 'id' | 'user_id' | 'views_count' | 'created_at'>;

interface Props {
  initial?: PropertyFormData;
  editingId?: number | null;
  onSuccess: () => void;
  onCancel: () => void;
}

// ─── Étapes ───────────────────────────────────────────────────────────────────

const STEPS = [
  { label: 'Informations', short: '1' },
  { label: 'Pièces & Prix', short: '2' },
  { label: 'Équipements', short: '3' },
  { label: 'Photos', short: '4' },
];

const EMPTY: PropertyFormData = {
  title: '', description: '', property_type: 'apartment', status: 'available', rental_type: 'long',
  bedrooms: 1, living_rooms: 1, bathrooms: 1, toilets: 1, floor: 0, area_sqm: undefined,
  price_daily: undefined, price_weekly: undefined, price_monthly: undefined,
  address: '', city: '', neighborhood: '', latitude: undefined, longitude: undefined,
  furnished: false, has_parking: false, has_pool: false, has_garden: false,
  has_balcony: false, has_elevator: false, has_security: false, has_generator: false,
  has_water_tank: false, has_wifi: false, has_ac: false, rules: '',
  photo_1: null, photo_2: null, photo_3: null, photo_4: null,
  photo_5: null, photo_6: null, photo_7: null,
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

const PHOTO_KEYS = ['photo_1','photo_2','photo_3','photo_4','photo_5','photo_6','photo_7'] as const;

function getPhotoUrl(url: string | null | undefined): string {
  if (!url) return '';
  if (url.startsWith('http')) return url;
  return `${getAPIBaseURL()}${url}`;
}

// ─── Composant principal ──────────────────────────────────────────────────────

export default function PropertyFormStepper({ initial, editingId, onSuccess, onCancel }: Props) {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<PropertyFormData>({ ...EMPTY, ...initial });
  const [saving, setSaving] = useState(false);
  const [uploadingIdx, setUploadingIdx] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingPhotoIdx, setPendingPhotoIdx] = useState<number | null>(null);

  const set = (key: keyof PropertyFormData, value: unknown) =>
    setForm(f => ({ ...f, [key]: value }));

  const toggle = (key: keyof PropertyFormData) =>
    setForm(f => ({ ...f, [key]: !f[key] }));

  // ── Validation par étape ──
  const validateStep = (): boolean => {
    if (step === 0) {
      if (!form.title?.trim()) { toast.error('Le titre est obligatoire'); return false; }
      if (!form.city?.trim()) { toast.error('La ville est obligatoire'); return false; }
      if (!form.property_type) { toast.error('Le type de bien est obligatoire'); return false; }
    }
    if (step === 1) {
      if (!form.price_monthly && !form.price_daily) {
        toast.error('Indiquez au moins un prix (mensuel ou journalier)');
        return false;
      }
    }
    return true;
  };

  const next = () => { if (validateStep()) setStep(s => Math.min(s + 1, STEPS.length - 1)); };
  const prev = () => setStep(s => Math.max(s - 1, 0));

  // ── Upload photo ──
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || pendingPhotoIdx === null) return;
    e.target.value = '';

    setUploadingIdx(pendingPhotoIdx);
    try {
      const { url } = await authApiClient.uploadPropertyImage(file);
      const key = PHOTO_KEYS[pendingPhotoIdx];
      set(key, url);
      toast.success('Photo ajoutée');
    } catch {
      toast.error('Erreur lors de l\'upload');
    } finally {
      setUploadingIdx(null);
      setPendingPhotoIdx(null);
    }
  };

  const triggerUpload = (idx: number) => {
    setPendingPhotoIdx(idx);
    setTimeout(() => fileInputRef.current?.click(), 50);
  };

  const removePhoto = (idx: number) => set(PHOTO_KEYS[idx], null);

  // ── Soumission finale ──
  const handleSubmit = async () => {
    if (!validateStep()) return;
    setSaving(true);
    try {
      const payload = { ...form };
      if (editingId) {
        await authApiClient.updateProperty(editingId, payload);
        toast.success('Propriété mise à jour');
      } else {
        await authApiClient.createProperty(payload);
        toast.success('Propriété créée avec succès');
      }
      onSuccess();
    } catch {
      toast.error('Erreur lors de la sauvegarde');
    } finally {
      setSaving(false);
    }
  };

  // ─── Rendu des étapes ─────────────────────────────────────────────────────

  const renderStep0 = () => (
    <div className="space-y-4">
      <div>
        <Label>Titre *</Label>
        <Input value={form.title || ''} onChange={e => set('title', e.target.value)}
          placeholder="Ex: Bel appartement à Cadjehoun" />
      </div>
      <div>
        <Label>Description</Label>
        <Textarea value={form.description || ''} onChange={e => set('description', e.target.value)}
          rows={3} placeholder="Décrivez votre bien..." />
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div>
          <Label>Type de bien *</Label>
          <Select value={form.property_type || 'apartment'} onValueChange={v => set('property_type', v)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="apartment">Appartement</SelectItem>
              <SelectItem value="house">Maison</SelectItem>
              <SelectItem value="villa">Villa</SelectItem>
              <SelectItem value="studio">Studio</SelectItem>
              <SelectItem value="colocation">Colocation</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Type de location</Label>
          <Select value={form.rental_type || 'long'} onValueChange={v => set('rental_type', v)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="short">Court séjour</SelectItem>
              <SelectItem value="medium">Moyen terme</SelectItem>
              <SelectItem value="long">Long terme</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Statut</Label>
          <Select value={form.status || 'available'} onValueChange={v => set('status', v)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="available">Disponible</SelectItem>
              <SelectItem value="reserved">Réservé</SelectItem>
              <SelectItem value="unavailable">Indisponible</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="sm:col-span-1">
          <Label>Ville *</Label>
          <Select
            value={form.city || ''}
            onValueChange={v => {
              set('city', v);
              set('neighborhood', ''); // reset quartier quand ville change
            }}
          >
            <SelectTrigger><SelectValue placeholder="Choisir une ville" /></SelectTrigger>
            <SelectContent>
              {CITY_NAMES.map(c => (
                <SelectItem key={c} value={c}>{c}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div>
          <Label>Quartier</Label>
          <Select
            value={form.neighborhood || ''}
            onValueChange={v => set('neighborhood', v)}
            disabled={!form.city}
          >
            <SelectTrigger>
              <SelectValue placeholder={form.city ? 'Choisir un quartier' : 'Choisir une ville d\'abord'} />
            </SelectTrigger>
            <SelectContent>
              {getNeighborhoods(form.city || '').map(n => (
                <SelectItem key={n} value={n}>{n}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="sm:col-span-2">
          <Label>Adresse complète</Label>
          <Input value={form.address || ''} onChange={e => set('address', e.target.value)} placeholder="Rue des Cocotiers, N°12" />
        </div>
      </div>
      <div>
        <Label>Règles de la maison</Label>
        <Textarea value={form.rules || ''} onChange={e => set('rules', e.target.value)}
          rows={2} placeholder="Ex: Non-fumeur, pas d'animaux..." />
      </div>
    </div>
  );

  const renderStep1 = () => (
    <div className="space-y-5">
      <div>
        <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">Pièces</p>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
          {([
            ['bedrooms', 'Chambres'],
            ['living_rooms', 'Salons'],
            ['bathrooms', 'Salles de bain'],
            ['toilets', 'Toilettes'],
            ['floor', 'Étage'],
            ['area_sqm', 'Surface (m²)'],
          ] as [keyof PropertyFormData, string][]).map(([key, label]) => (
            <div key={key}>
              <Label>{label}</Label>
              <Input type="number" min={0}
                value={form[key] !== undefined && form[key] !== null ? String(form[key]) : ''}
                onChange={e => set(key, e.target.value === '' ? undefined : Number(e.target.value))}
                placeholder="0" />
            </div>
          ))}
        </div>
      </div>
      <div>
        <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">Prix (FCFA)</p>
        <div className="grid grid-cols-3 sm:grid-cols-3 gap-3">
          {([
            ['price_daily', 'Par jour'],
            ['price_weekly', 'Par semaine'],
            ['price_monthly', 'Par mois'],
          ] as [keyof PropertyFormData, string][]).map(([key, label]) => (
            <div key={key}>
              <Label>{label}</Label>
              <Input type="number" min={0}
                value={form[key] !== undefined && form[key] !== null ? String(form[key]) : ''}
                onChange={e => set(key, e.target.value === '' ? undefined : Number(e.target.value))}
                placeholder="0" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const AMENITIES: [keyof PropertyFormData, string][] = [
    ['furnished', 'Meublé'],
    ['has_ac', 'Climatisation'],
    ['has_wifi', 'Wifi'],
    ['has_parking', 'Parking'],
    ['has_security', 'Gardien / Sécurité'],
    ['has_generator', 'Groupe électrogène'],
    ['has_water_tank', "Château d'eau"],
    ['has_balcony', 'Balcon / Terrasse'],
    ['has_garden', 'Jardin'],
    ['has_pool', 'Piscine'],
    ['has_elevator', 'Ascenseur'],
  ];

  const renderStep2 = () => (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground mb-2">Cochez les équipements disponibles dans le bien.</p>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {AMENITIES.map(([key, label]) => (
          <div key={key}
            onClick={() => toggle(key)}
            className={cn(
              'flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors select-none',
              form[key] ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'
            )}>
            <Checkbox checked={!!form[key]} onCheckedChange={() => toggle(key)} />
            <span className="text-sm font-medium">{label}</span>
            {form[key] && <Check className="h-4 w-4 text-primary ml-auto" />}
          </div>
        ))}
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">Ajoutez jusqu'à 7 photos de votre bien. Formats acceptés : JPG, PNG, WEBP (max 5 MB).</p>
      <input ref={fileInputRef} type="file" accept=".jpg,.jpeg,.png,.webp" className="hidden" onChange={handleFileChange} />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {PHOTO_KEYS.map((key, idx) => {
          const url = form[key];
          const isUploading = uploadingIdx === idx;
          return (
            <div key={key}
              className={cn(
                'relative aspect-video rounded-lg border-2 border-dashed overflow-hidden',
                url ? 'border-transparent' : 'border-border hover:border-primary/50 cursor-pointer'
              )}
              onClick={() => !url && !isUploading && triggerUpload(idx)}>
              {url ? (
                <>
                  <img src={getPhotoUrl(url)} alt={`Photo ${idx + 1}`}
                    className="w-full h-full object-cover" />
                  <button
                    onClick={e => { e.stopPropagation(); removePhoto(idx); }}
                    className="absolute top-1 right-1 bg-black/60 hover:bg-black/80 text-white rounded-full p-0.5 transition-colors">
                    <X className="h-3.5 w-3.5" />
                  </button>
                  <span className="absolute bottom-1 left-1 bg-black/50 text-white text-xs px-1.5 py-0.5 rounded">
                    Photo {idx + 1}
                  </span>
                </>
              ) : isUploading ? (
                <div className="flex flex-col items-center justify-center h-full gap-1 text-muted-foreground">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span className="text-xs">Upload...</span>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-full gap-1 text-muted-foreground">
                  <Upload className="h-5 w-5" />
                  <span className="text-xs">Photo {idx + 1}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground">
        {PHOTO_KEYS.filter(k => !!form[k]).length} / 7 photos ajoutées
      </p>
    </div>
  );

  const stepContent = [renderStep0, renderStep1, renderStep2, renderStep3];

  // ─── Rendu ────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col h-full">
      {/* Indicateur d'étapes */}
      <div className="flex items-center gap-0 mb-5 shrink-0">
        {STEPS.map((s, i) => (
          <div key={i} className="flex items-center flex-1 last:flex-none">
            <button
              type="button"
              onClick={() => i < step && setStep(i)}
              className={cn(
                'flex items-center justify-center w-8 h-8 rounded-full text-sm font-semibold border-2 transition-all shrink-0',
                i === step
                  ? 'border-primary bg-primary text-primary-foreground'
                  : i < step
                  ? 'border-primary bg-primary/10 text-primary cursor-pointer hover:bg-primary/20'
                  : 'border-border text-muted-foreground'
              )}>
              {i < step ? <Check className="h-4 w-4" /> : s.short}
            </button>
            {i < STEPS.length - 1 && (
              <div className={cn('h-0.5 flex-1 mx-1 transition-colors', i < step ? 'bg-primary' : 'bg-border')} />
            )}
          </div>
        ))}
      </div>

      {/* Titre de l'étape */}
      <div className="mb-3 shrink-0">
        <h3 className="font-semibold text-base">{STEPS[step].label}</h3>
        <p className="text-xs text-muted-foreground">Étape {step + 1} sur {STEPS.length}</p>
      </div>

      {/* Contenu scrollable */}
      <div className="flex-1 min-h-0 overflow-y-auto pr-1">
        {stepContent[step]()}
      </div>

      {/* Navigation — toujours visible en bas */}
      <div className="flex items-center justify-between pt-4 mt-4 border-t gap-3 shrink-0">
        <Button type="button" variant="outline" onClick={step === 0 ? onCancel : prev} className="gap-1">
          {step === 0 ? 'Annuler' : <><ChevronLeft className="h-4 w-4" />Précédent</>}
        </Button>
        {step < STEPS.length - 1 ? (
          <Button type="button" onClick={next} className="gap-1">
            Suivant<ChevronRight className="h-4 w-4" />
          </Button>
        ) : (
          <Button type="button" onClick={handleSubmit} disabled={saving} className="gap-1">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {editingId ? 'Mettre à jour' : 'Créer la propriété'}
          </Button>
        )}
      </div>
    </div>
  );
}
