"""
Seed de la base de données avec des données initiales réalistes.
Remplace le système mock_data JSON — les données sont définies directement ici
et insérées uniquement si les tables sont vides.
"""
import logging
import os
import uuid
from datetime import datetime, timezone

from core.database import db_manager
from models.properties import Properties
from models.reviews import Reviews
from sqlalchemy import func, select

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Données seed — Propriétés
# ---------------------------------------------------------------------------

SEED_USER_ID = "local-74cabf3719a4"

PROPERTIES_SEED = [
    {
        "user_id": SEED_USER_ID,
        "title": "Appartement Moderne à Cadjehoun",
        "description": (
            "Superbe appartement entièrement meublé dans le quartier résidentiel de Cadjehoun. "
            "Proche des commerces, écoles et transports. Climatisation dans toutes les pièces, "
            "cuisine équipée, parking sécurisé. Eau chaude, groupe électrogène, connexion fibre."
        ),
        "property_type": "apartment",
        "status": "available",
        "rental_type": "long",
        "bedrooms": 3,
        "living_rooms": 1,
        "bathrooms": 2,
        "toilets": 3,
        "floor": 2,
        "area_sqm": 120.0,
        "price_daily": 35000.0,
        "price_weekly": 200000.0,
        "price_monthly": 650000.0,
        "address": "Rue des Cocotiers, Cadjehoun",
        "city": "Cotonou",
        "neighborhood": "Cadjehoun",
        "latitude": 6.3676,
        "longitude": 2.4252,
        "furnished": True,
        "has_parking": True,
        "has_pool": False,
        "has_garden": False,
        "has_balcony": True,
        "has_elevator": False,
        "has_security": True,
        "has_generator": True,
        "has_water_tank": True,
        "has_wifi": True,
        "has_ac": True,
        "rules": "Pas de fumeur. Animaux non acceptés. Calme après 22h.",
        "photo_1": "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800",
        "photo_2": "https://images.unsplash.com/photo-1484154218962-a197022b5858?w=800",
        "photo_3": "https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=800",
        "photo_4": "https://images.unsplash.com/photo-1507089947368-19c1da9775ae?w=800",
        "photo_5": "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800",
        "photo_6": None,
        "photo_7": None,
        "views_count": 45,
        "created_at": datetime(2026, 4, 1, 10, 0, 0, tzinfo=timezone.utc),
    },
    {
        "user_id": SEED_USER_ID,
        "title": "Villa avec Piscine à Fidjrossè",
        "description": (
            "Magnifique villa de 4 chambres avec piscine et grand jardin tropical à Fidjrossè. "
            "Proche de la plage, gardien 24h/24, quartier calme et sécurisé. "
            "Idéal pour famille ou expatriés. Groupe électrogène, château d'eau, wifi fibre."
        ),
        "property_type": "villa",
        "status": "available",
        "rental_type": "long",
        "bedrooms": 4,
        "living_rooms": 2,
        "bathrooms": 3,
        "toilets": 4,
        "floor": 0,
        "area_sqm": 350.0,
        "price_daily": 75000.0,
        "price_weekly": 450000.0,
        "price_monthly": 1500000.0,
        "address": "Boulevard de la Marina, Fidjrossè",
        "city": "Cotonou",
        "neighborhood": "Fidjrossè",
        "latitude": 6.3530,
        "longitude": 2.3950,
        "furnished": True,
        "has_parking": True,
        "has_pool": True,
        "has_garden": True,
        "has_balcony": True,
        "has_elevator": False,
        "has_security": True,
        "has_generator": True,
        "has_water_tank": True,
        "has_wifi": True,
        "has_ac": True,
        "rules": "Animaux acceptés. Pas de fêtes bruyantes. Gardien sur place.",
        "photo_1": "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=800",
        "photo_2": "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800",
        "photo_3": "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800",
        "photo_4": "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800",
        "photo_5": "https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=800",
        "photo_6": "https://images.unsplash.com/photo-1576013551627-0cc20b96c2a7?w=800",
        "photo_7": "https://images.unsplash.com/photo-1582268611958-ebfd161ef9cf?w=800",
        "views_count": 78,
        "created_at": datetime(2026, 3, 28, 14, 30, 0, tzinfo=timezone.utc),
    },
    {
        "user_id": SEED_USER_ID,
        "title": "Studio Meublé au Cœur de Ganhi",
        "description": (
            "Studio moderne et cosy au cœur de Cotonou, quartier des affaires. "
            "Parfait pour jeune professionnel ou étudiant. "
            "Wifi haut débit, climatisation, sécurité 24h, eau chaude."
        ),
        "property_type": "studio",
        "status": "available",
        "rental_type": "short",
        "bedrooms": 1,
        "living_rooms": 0,
        "bathrooms": 1,
        "toilets": 1,
        "floor": 3,
        "area_sqm": 35.0,
        "price_daily": 15000.0,
        "price_weekly": 85000.0,
        "price_monthly": 250000.0,
        "address": "Avenue Steinmetz, Ganhi",
        "city": "Cotonou",
        "neighborhood": "Ganhi",
        "latitude": 6.3654,
        "longitude": 2.4183,
        "furnished": True,
        "has_parking": False,
        "has_pool": False,
        "has_garden": False,
        "has_balcony": False,
        "has_elevator": True,
        "has_security": True,
        "has_generator": True,
        "has_water_tank": False,
        "has_wifi": True,
        "has_ac": True,
        "rules": "Non-fumeur. Calme requis. Pas d'animaux.",
        "photo_1": "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800",
        "photo_2": "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800",
        "photo_3": "https://images.unsplash.com/photo-1493809842364-78817add7ffb?w=800",
        "photo_4": None,
        "photo_5": None,
        "photo_6": None,
        "photo_7": None,
        "views_count": 120,
        "created_at": datetime(2026, 4, 5, 9, 15, 0, tzinfo=timezone.utc),
    },
    {
        "user_id": SEED_USER_ID,
        "title": "Appartement Vue Lac à Akpakpa",
        "description": (
            "Bel appartement de 2 chambres avec vue panoramique sur le lac Nokoué. "
            "Balcon spacieux, cuisine américaine, parking. Proche du marché Dantokpa. "
            "Idéal pour séjour moyen terme."
        ),
        "property_type": "apartment",
        "status": "available",
        "rental_type": "medium",
        "bedrooms": 2,
        "living_rooms": 1,
        "bathrooms": 1,
        "toilets": 2,
        "floor": 4,
        "area_sqm": 85.0,
        "price_daily": 25000.0,
        "price_weekly": 150000.0,
        "price_monthly": 450000.0,
        "address": "Rue du Lac, Akpakpa",
        "city": "Cotonou",
        "neighborhood": "Akpakpa",
        "latitude": 6.3601,
        "longitude": 2.4450,
        "furnished": True,
        "has_parking": True,
        "has_pool": False,
        "has_garden": False,
        "has_balcony": True,
        "has_elevator": False,
        "has_security": True,
        "has_generator": True,
        "has_water_tank": True,
        "has_wifi": True,
        "has_ac": True,
        "rules": "Animaux de petite taille acceptés. Pas de fêtes.",
        "photo_1": "https://images.unsplash.com/photo-1493809842364-78817add7ffb?w=800",
        "photo_2": "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800",
        "photo_3": "https://images.unsplash.com/photo-1484154218962-a197022b5858?w=800",
        "photo_4": "https://images.unsplash.com/photo-1507089947368-19c1da9775ae?w=800",
        "photo_5": None,
        "photo_6": None,
        "photo_7": None,
        "views_count": 33,
        "created_at": datetime(2026, 4, 3, 16, 45, 0, tzinfo=timezone.utc),
    },
    {
        "user_id": SEED_USER_ID,
        "title": "Colocation Étudiante à Abomey-Calavi",
        "description": (
            "Chambre disponible dans une colocation de 3 personnes. "
            "Ambiance conviviale, proche de l'Université d'Abomey-Calavi (UAC). "
            "Charges incluses : eau, électricité, wifi. Cuisine partagée équipée."
        ),
        "property_type": "colocation",
        "status": "available",
        "rental_type": "long",
        "bedrooms": 1,
        "living_rooms": 1,
        "bathrooms": 1,
        "toilets": 2,
        "floor": 0,
        "area_sqm": 15.0,
        "price_daily": None,
        "price_weekly": 30000.0,
        "price_monthly": 80000.0,
        "address": "Quartier Godomey, près de l'UAC",
        "city": "Abomey-Calavi",
        "neighborhood": "Godomey",
        "latitude": 6.4483,
        "longitude": 2.3559,
        "furnished": True,
        "has_parking": False,
        "has_pool": False,
        "has_garden": True,
        "has_balcony": False,
        "has_elevator": False,
        "has_security": False,
        "has_generator": False,
        "has_water_tank": True,
        "has_wifi": True,
        "has_ac": False,
        "rules": "Respect des colocataires. Pas de bruit après 23h. Ménage partagé.",
        "photo_1": "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=800",
        "photo_2": "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800",
        "photo_3": None,
        "photo_4": None,
        "photo_5": None,
        "photo_6": None,
        "photo_7": None,
        "views_count": 56,
        "created_at": datetime(2026, 4, 7, 11, 0, 0, tzinfo=timezone.utc),
    },
    {
        "user_id": SEED_USER_ID,
        "title": "Maison Traditionnelle Rénovée à Porto-Novo",
        "description": (
            "Charmante maison rénovée dans la capitale du Bénin. "
            "3 chambres, grand salon, terrasse avec vue sur la ville. "
            "Proche du Palais Royal et des musées. Idéal pour séjour culturel ou famille."
        ),
        "property_type": "house",
        "status": "available",
        "rental_type": "short",
        "bedrooms": 3,
        "living_rooms": 1,
        "bathrooms": 2,
        "toilets": 3,
        "floor": 0,
        "area_sqm": 180.0,
        "price_daily": 50000.0,
        "price_weekly": 300000.0,
        "price_monthly": 900000.0,
        "address": "Quartier Ouando, Porto-Novo",
        "city": "Porto-Novo",
        "neighborhood": "Ouando",
        "latitude": 6.4969,
        "longitude": 2.6289,
        "furnished": True,
        "has_parking": True,
        "has_pool": False,
        "has_garden": True,
        "has_balcony": True,
        "has_elevator": False,
        "has_security": True,
        "has_generator": True,
        "has_water_tank": True,
        "has_wifi": True,
        "has_ac": True,
        "rules": "Respect du voisinage. Pas de fêtes. Famille bienvenue.",
        "photo_1": "https://images.unsplash.com/photo-1570129477492-45c003edd2be?w=800",
        "photo_2": "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=800",
        "photo_3": "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800",
        "photo_4": "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800",
        "photo_5": "https://images.unsplash.com/photo-1507089947368-19c1da9775ae?w=800",
        "photo_6": "https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=800",
        "photo_7": None,
        "views_count": 89,
        "created_at": datetime(2026, 3, 25, 8, 30, 0, tzinfo=timezone.utc),
    },
    {
        "user_id": SEED_USER_ID,
        "title": "Studio Haut Standing à Parakou",
        "description": (
            "Studio haut standing au centre de Parakou, capitale du nord. "
            "Entièrement meublé, climatisé, accès facile aux commerces et administrations. "
            "Parfait pour professionnel en déplacement ou fonctionnaire."
        ),
        "property_type": "studio",
        "status": "available",
        "rental_type": "short",
        "bedrooms": 1,
        "living_rooms": 0,
        "bathrooms": 1,
        "toilets": 1,
        "floor": 1,
        "area_sqm": 45.0,
        "price_daily": 20000.0,
        "price_weekly": 120000.0,
        "price_monthly": 400000.0,
        "address": "Avenue du Gouverneur, Centre-ville",
        "city": "Parakou",
        "neighborhood": "Centre-ville",
        "latitude": 9.3370,
        "longitude": 2.6280,
        "furnished": True,
        "has_parking": True,
        "has_pool": False,
        "has_garden": False,
        "has_balcony": False,
        "has_elevator": False,
        "has_security": True,
        "has_generator": True,
        "has_water_tank": True,
        "has_wifi": True,
        "has_ac": True,
        "rules": "Non-fumeur à l'intérieur. Pas d'animaux.",
        "photo_1": "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800",
        "photo_2": "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800",
        "photo_3": "https://images.unsplash.com/photo-1493809842364-78817add7ffb?w=800",
        "photo_4": None,
        "photo_5": None,
        "photo_6": None,
        "photo_7": None,
        "views_count": 67,
        "created_at": datetime(2026, 4, 2, 13, 0, 0, tzinfo=timezone.utc),
    },
    {
        "user_id": SEED_USER_ID,
        "title": "Grand Appartement Familial à Étoile Rouge",
        "description": (
            "Grand appartement de 3 chambres dans le quartier Étoile Rouge. "
            "Proche des ambassades, bureaux et écoles internationales. "
            "Gardien, parking, eau chaude, groupe électrogène, internet fibre."
        ),
        "property_type": "apartment",
        "status": "available",
        "rental_type": "long",
        "bedrooms": 3,
        "living_rooms": 1,
        "bathrooms": 2,
        "toilets": 3,
        "floor": 1,
        "area_sqm": 110.0,
        "price_daily": 30000.0,
        "price_weekly": 180000.0,
        "price_monthly": 550000.0,
        "address": "Rue de l'Étoile Rouge, Cotonou",
        "city": "Cotonou",
        "neighborhood": "Étoile Rouge",
        "latitude": 6.3700,
        "longitude": 2.4300,
        "furnished": True,
        "has_parking": True,
        "has_pool": False,
        "has_garden": False,
        "has_balcony": True,
        "has_elevator": False,
        "has_security": True,
        "has_generator": True,
        "has_water_tank": True,
        "has_wifi": True,
        "has_ac": True,
        "rules": "Famille bienvenue. Animaux non acceptés. Pas de fêtes.",
        "photo_1": "https://images.unsplash.com/photo-1484154218962-a197022b5858?w=800",
        "photo_2": "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800",
        "photo_3": "https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=800",
        "photo_4": "https://images.unsplash.com/photo-1507089947368-19c1da9775ae?w=800",
        "photo_5": "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800",
        "photo_6": None,
        "photo_7": None,
        "views_count": 41,
        "created_at": datetime(2026, 4, 6, 15, 20, 0, tzinfo=timezone.utc),
    },
]

# ---------------------------------------------------------------------------
# Données seed — Reviews (référencent les propriétés par index 0-based)
# ---------------------------------------------------------------------------

REVIEWS_SEED = [
    {
        "user_id": "seed-tenant-001",
        "property_id": 1,
        "reviewer_name": "Adjoua K.",
        "rating": 5,
        "comment": "Excellent appartement, très propre et bien situé à Cadjehoun. Le propriétaire est très réactif. Je recommande vivement !",
        "created_at": datetime(2026, 3, 15, 10, 0, 0, tzinfo=timezone.utc),
    },
    {
        "user_id": "seed-tenant-002",
        "property_id": 1,
        "reviewer_name": "Kofi M.",
        "rating": 4,
        "comment": "Bon rapport qualité-prix. Quartier calme et bien desservi. Petit bémol sur la pression d'eau parfois.",
        "created_at": datetime(2026, 3, 20, 14, 30, 0, tzinfo=timezone.utc),
    },
    {
        "user_id": "seed-tenant-003",
        "property_id": 2,
        "reviewer_name": "Fatou D.",
        "rating": 5,
        "comment": "Villa magnifique à Fidjrossè ! Piscine impeccable, proche de la plage, quartier très sécurisé. Parfait pour notre famille.",
        "created_at": datetime(2026, 3, 10, 9, 0, 0, tzinfo=timezone.utc),
    },
    {
        "user_id": "seed-tenant-001",
        "property_id": 3,
        "reviewer_name": "Adjoua K.",
        "rating": 4,
        "comment": "Studio bien aménagé, idéal pour un séjour professionnel à Cotonou. Wifi rapide. Emplacement parfait.",
        "created_at": datetime(2026, 4, 1, 16, 0, 0, tzinfo=timezone.utc),
    },
    {
        "user_id": "seed-tenant-004",
        "property_id": 6,
        "reviewer_name": "Jean-Pierre A.",
        "rating": 5,
        "comment": "Maison avec beaucoup de charme à Porto-Novo. Proche du Palais Royal. Séjour culturel inoubliable au Bénin.",
        "created_at": datetime(2026, 3, 22, 11, 30, 0, tzinfo=timezone.utc),
    },
    {
        "user_id": "seed-tenant-005",
        "property_id": 7,
        "reviewer_name": "Ousmane S.",
        "rating": 4,
        "comment": "Studio très bien situé à Parakou. Accès facile au centre-ville. Très confortable pour un déplacement professionnel.",
        "created_at": datetime(2026, 4, 4, 8, 45, 0, tzinfo=timezone.utc),
    },
    {
        "user_id": "seed-tenant-006",
        "property_id": 4,
        "reviewer_name": "Aminata B.",
        "rating": 5,
        "comment": "Vue sur le lac Nokoué absolument magnifique depuis le balcon. Appartement propre, bien équipé. Je reviendrai !",
        "created_at": datetime(2026, 4, 8, 10, 0, 0, tzinfo=timezone.utc),
    },
    {
        "user_id": "seed-tenant-007",
        "property_id": 8,
        "reviewer_name": "Rodrigue T.",
        "rating": 4,
        "comment": "Très bon appartement familial à Étoile Rouge. Quartier calme, proche des écoles. Gardien très professionnel.",
        "created_at": datetime(2026, 4, 9, 9, 0, 0, tzinfo=timezone.utc),
    },
]


# ---------------------------------------------------------------------------
# Fonctions de seed
# ---------------------------------------------------------------------------

async def _table_is_empty(session, model) -> bool:
    result = await session.execute(select(func.count()).select_from(model))
    return (result.scalar() or 0) == 0


async def _seed_properties(session) -> list[str]:
    """Insère les propriétés avec UUID et retourne leurs IDs."""
    inserted_ids = []
    for data in PROPERTIES_SEED:
        prop_data = {**data, "id": str(uuid.uuid4())}
        obj = Properties(**prop_data)
        session.add(obj)
        await session.flush()
        inserted_ids.append(obj.id)
    return inserted_ids


async def _seed_reviews(session, property_ids: list[str]):
    """Insère les reviews avec UUID en remappant les property_id."""
    for data in REVIEWS_SEED:
        idx = data["property_id"] - 1  # 1-based → 0-based
        if idx < len(property_ids):
            review_data = {**data, "id": str(uuid.uuid4()), "property_id": property_ids[idx]}
            session.add(Reviews(**review_data))


async def run_seed():
    """Point d'entrée principal — appelé au démarrage de l'application."""
    if "MGX_IGNORE_INIT_DATA" in os.environ:
        logger.info("Seed ignoré (MGX_IGNORE_INIT_DATA défini)")
        return

    if not db_manager.async_session_maker:
        logger.warning("Session maker non disponible, seed ignoré")
        return

    async with db_manager.async_session_maker() as session:
        try:
            if not await _table_is_empty(session, Properties):
                logger.info("Table properties non vide — seed ignoré")
                return

            logger.info("Démarrage du seed de la base de données...")
            property_ids = await _seed_properties(session)
            await _seed_reviews(session, property_ids)
            await session.commit()
            logger.info("Seed terminé : %d propriétés, %d reviews insérées", len(property_ids), len(REVIEWS_SEED))

        except Exception as e:
            await session.rollback()
            logger.error("Erreur lors du seed : %s", str(e), exc_info=True)
