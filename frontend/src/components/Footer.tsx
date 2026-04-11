const CITIES = ['Cotonou', 'Porto-Novo', 'Parakou', 'Abomey-Calavi'];

export default function Footer() {
  return (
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
  );
}
