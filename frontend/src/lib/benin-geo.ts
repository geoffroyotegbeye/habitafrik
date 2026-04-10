// Données géographiques du Bénin — villes et quartiers
// Source : données statiques enrichies

export interface CityData {
  name: string;
  neighborhoods: string[];
}

export const BENIN_CITIES: CityData[] = [
  {
    name: 'Cotonou',
    neighborhoods: [
      'Agla', 'Akpakpa', 'Aibatin', 'Avotrou', 'Ayélawadjè',
      'Cadjehoun', 'Dantokpa', 'Donaten', 'Étoile Rouge',
      'Fidjrossè', 'Ganhi', 'Gbèdjromèdji', 'Godomey',
      'Haie Vive', 'Houéyiho', 'Jéricho', 'Kpankpan',
      'Ladji', 'Mènontin', 'Missèbo', 'Modjagan',
      'Placodji', 'Sainte Rita', 'Sikècodji', 'Sèmè',
      'Tokpa', 'Vèdoko', 'Wologuèdè', 'Zogbo', 'Zongo',
    ],
  },
  {
    name: 'Porto-Novo',
    neighborhoods: [
      'Agbokou', 'Aglogbè', 'Ahito', 'Ahouannonzoun',
      'Akron', 'Attakè', 'Avlékété', 'Ayou',
      'Centre-ville', 'Djassin', 'Ekpè', 'Gbèko',
      'Houinmè', 'Hounsori', 'Kpanroun', 'Louho',
      'Mègan', 'Missèrété', 'Ouando', 'Tokpota',
      'Vodjè', 'Wèkè', 'Yèvènoukoun', 'Zounnou',
    ],
  },
  {
    name: 'Abomey-Calavi',
    neighborhoods: [
      'Abomey-Calavi Centre', 'Agori', 'Akassato', 'Aklankpa',
      'Dékanmè', 'Gbèto', 'Godomey', 'Hêvié',
      'Kpanroun', 'Ouèdo', 'Togba', 'Womey',
      'Zinvié', 'Zopah',
    ],
  },
  {
    name: 'Parakou',
    neighborhoods: [
      'Albarika', 'Banikanni', 'Banzourou', 'Bèkèlèkè',
      'Centre-ville', 'Douroubè', 'Gah', 'Kpébié',
      'Madina', 'Malanville Quartier', 'Nassoukou',
      'Ouènou', 'Titirou', 'Tourou', 'Zongo',
    ],
  },
  {
    name: 'Bohicon',
    neighborhoods: [
      'Agblangandan', 'Ahozon', 'Avogbanna', 'Bohicon Centre',
      'Gnidjazoun', 'Kpinnou', 'Lissèzoun', 'Passagon',
      'Saclo', 'Sèhouè', 'Zounzonmè',
    ],
  },
  {
    name: 'Natitingou',
    neighborhoods: [
      'Batia', 'Boukoumbé Quartier', 'Centre-ville',
      'Kossou', 'Kouandé Quartier', 'Perma',
      'Toucountouna Quartier',
    ],
  },
  {
    name: 'Kandi',
    neighborhoods: [
      'Angaradébou', 'Centre-ville', 'Donwari',
      'Kassakou', 'Saah', 'Sori',
    ],
  },
  {
    name: 'Lokossa',
    neighborhoods: [
      'Agamè', 'Agoué', 'Centre-ville', 'Gbakpè',
      'Houin', 'Koudo', 'Ouèdèmè',
    ],
  },
  {
    name: 'Ouidah',
    neighborhoods: [
      'Ahouandjigo', 'Avlékété', 'Centre-ville', 'Djègbadji',
      'Fonsramè', 'Houakpè', 'Kpomassè', 'Pahou',
      'Savi', 'Zoungbonou',
    ],
  },
  {
    name: 'Abomey',
    neighborhoods: [
      'Agbado', 'Agrimey', 'Bohicon Quartier', 'Centre-ville',
      'Djègbé', 'Hounli', 'Kpakpamè', 'Lissèzoun',
      'Sèhouè', 'Vidolé',
    ],
  },
  {
    name: 'Djougou',
    neighborhoods: [
      'Bariénou', 'Centre-ville', 'Kolokondé',
      'Onklou', 'Partago', 'Sérou',
    ],
  },
  {
    name: 'Malanville',
    neighborhoods: [
      'Centre-ville', 'Garou', 'Guéné',
      'Madécali', 'Tomboutou',
    ],
  },
];

export const CITY_NAMES = BENIN_CITIES.map(c => c.name);

export function getNeighborhoods(cityName: string): string[] {
  return BENIN_CITIES.find(c => c.name === cityName)?.neighborhoods ?? [];
}
