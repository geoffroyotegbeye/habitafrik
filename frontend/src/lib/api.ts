import { getAPIBaseURL } from './config';

const getBase = () => `${getAPIBaseURL()}/api/v1`;
const getAuthHeaders = () => {
  const token = localStorage.getItem('auth_token');
  return token
    ? { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
    : { 'Content-Type': 'application/json' };
};

// Types
export interface Property {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  property_type: string;
  status: string;
  rental_type: string | null;
  // Pièces
  bedrooms: number | null;
  living_rooms: number | null;
  bathrooms: number | null;
  toilets: number | null;
  floor: number | null;
  // Superficie & prix
  area_sqm: number | null;
  price_daily: number | null;
  price_weekly: number | null;
  price_monthly: number | null;
  // Localisation
  address: string | null;
  city: string;
  neighborhood: string | null;
  latitude: number | null;
  longitude: number | null;
  // Équipements
  furnished: boolean | null;
  has_parking: boolean | null;
  has_pool: boolean | null;
  has_garden: boolean | null;
  has_balcony: boolean | null;
  has_elevator: boolean | null;
  has_security: boolean | null;
  has_generator: boolean | null;
  has_water_tank: boolean | null;
  has_wifi: boolean | null;
  has_ac: boolean | null;
  // Règles
  rules: string | null;
  // Photos
  photo_1: string | null;
  photo_2: string | null;
  photo_3: string | null;
  photo_4: string | null;
  photo_5: string | null;
  photo_6: string | null;
  photo_7: string | null;
  views_count: number | null;
  created_at: string | null;
}

export interface PropertyListResponse {
  items: Property[];
  total: number;
  skip: number;
  limit: number;
}

export interface Review {
  id: string;
  user_id: string;
  property_id: string;
  reviewer_name: string | null;
  rating: number;
  comment: string | null;
  created_at: string | null;
}

export interface ReviewListResponse {
  items: Review[];
  total: number;
}

export interface Booking {
  id: string;
  user_id: string;
  property_id: string;
  owner_id: string;
  start_date: string;
  end_date: string;
  status: string;
  message: string | null;
  total_price: number | null;
  created_at: string | null;
}

export interface Message {
  id: string;
  user_id: string;
  property_id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  is_read: boolean | null;
  created_at: string | null;
}

// Filters
export interface PropertyFilters {
  city?: string;
  neighborhood?: string;
  property_type?: string;
  rental_type?: string;
  min_price?: number;
  max_price?: number;
  skip?: number;
  limit?: number;
}

// Helper to get all photos of a property as array
export function getPropertyPhotos(p: Partial<Property>): string[] {
  return [p.photo_1, p.photo_2, p.photo_3, p.photo_4, p.photo_5, p.photo_6, p.photo_7]
    .filter((url): url is string => !!url);
}

// Helper to parse photos JSON string (legacy)
export function parsePhotos(photos: string | null): string[] {
  if (!photos) return [];
  try {
    const parsed = JSON.parse(photos);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

// Format price in FCFA
export function formatPrice(price: number | null): string {
  if (price === null || price === undefined) return 'N/A';
  return new Intl.NumberFormat('fr-FR').format(price) + ' FCFA';
}

// Public API (no auth required)
export const publicApi = {
  async getProperties(filters: PropertyFilters = {}): Promise<PropertyListResponse> {
    const params = new URLSearchParams();
    if (filters.city) params.append('city', filters.city);
    if (filters.neighborhood) params.append('neighborhood', filters.neighborhood);
    if (filters.property_type) params.append('property_type', filters.property_type);
    if (filters.rental_type) params.append('rental_type', filters.rental_type);
    if (filters.min_price !== undefined) params.append('min_price', String(filters.min_price));
    if (filters.max_price !== undefined) params.append('max_price', String(filters.max_price));
    params.append('skip', String(filters.skip || 0));
    params.append('limit', String(filters.limit || 20));

    const res = await fetch(`${getBase()}/public/properties?${params.toString()}`);
    if (!res.ok) throw new Error('Failed to fetch properties');
    return res.json();
  },

  async getProperty(id: string): Promise<Property> {
    const res = await fetch(`${getBase()}/public/properties/${id}`);
    if (!res.ok) throw new Error('Property not found');
    return res.json();
  },

  async getPropertyReviews(propertyId: string): Promise<ReviewListResponse> {
    const res = await fetch(`${getBase()}/public/properties/${propertyId}/reviews`);
    if (!res.ok) throw new Error('Failed to fetch reviews');
    return res.json();
  },
};

// Authenticated API
export const authApiClient = {
  // Properties (owner)
  // Properties (owner)
  async getMyProperties(skip = 0, limit = 20): Promise<PropertyListResponse> {
    const res = await fetch(`${getBase()}/entities/properties?skip=${skip}&limit=${limit}`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch your properties');
    return res.json();
  },

  async createProperty(data: Partial<Property>): Promise<Property> {
    const res = await fetch(`${getBase()}/entities/properties`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to create property');
    return res.json();
  },

  async updateProperty(id: number, data: Partial<Property>): Promise<Property> {
    const res = await fetch(`${getBase()}/entities/properties/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to update property');
    return res.json();
  },

  async deleteProperty(id: number): Promise<void> {
    const res = await fetch(`${getBase()}/entities/properties/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to delete property');
  },

  async uploadPropertyImage(file: File): Promise<{ url: string; filename: string }> {
    const token = localStorage.getItem('auth_token');
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch(`${getBase()}/storage/upload-property-image`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    if (!res.ok) throw new Error('Failed to upload image');
    return res.json();
  },

  // Bookings
  async getMyBookings(skip = 0, limit = 20) {
    const res = await fetch(`${getBase()}/entities/bookings?skip=${skip}&limit=${limit}`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch bookings');
    return res.json();
  },

  async createBooking(data: Partial<Booking>): Promise<Booking> {
    const res = await fetch(`${getBase()}/entities/bookings`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        property_id: data.property_id,
        owner_id: data.owner_id,
        start_date: data.start_date,
        end_date: data.end_date,
        status: data.status ?? 'pending',
        message: data.message ?? '',
        total_price: data.total_price,
      }),
    });
    if (!res.ok) throw new Error('Failed to create booking');
    return res.json();
  },

  // Reviews
  async createReview(data: Partial<Review>): Promise<Review> {
    const res = await fetch(`${getBase()}/entities/reviews`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to create review');
    return res.json();
  },

  // Messages
  async getMyMessages(skip = 0, limit = 50) {
    const res = await fetch(`${getBase()}/entities/messages?skip=${skip}&limit=${limit}`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch messages');
    return res.json();
  },

  async getUserPublic(userId: string): Promise<{ id: string; name: string | null; email: string }> {
    const res = await fetch(`${getBase()}/users/${userId}/public`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch user');
    return res.json();
  },

  async markConversationRead(propertyId: string, senderId: string): Promise<void> {
    await fetch(`${getBase()}/entities/messages/mark-read?property_id=${propertyId}&sender_id=${senderId}`, {
      method: 'POST',
      headers: getAuthHeaders(),
    });
  },

  async sendMessage(data: Partial<Message>): Promise<Message> {
    const res = await fetch(`${getBase()}/entities/messages`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        property_id: data.property_id,
        sender_id: data.sender_id,
        receiver_id: data.receiver_id,
        content: data.content,
        is_read: data.is_read ?? false,
      }),
    });
    if (!res.ok) throw new Error('Failed to send message');
    return res.json();
  },
};