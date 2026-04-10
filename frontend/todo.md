# Habitafrik - Plan de développement MVP

## Design Guidelines

### Design References
- **Nordic Moss & Stone** theme: Organic, tranquil, Scandinavian-inspired
- Mobile-first, African audience focus
- Clean, simple navigation with large touch targets

### Color Palette (from theme)
- Primary: hsl(162 40% 25%) - Deep moss green
- Background: hsl(120 15% 96%) - Light natural stone
- Card: hsl(120 10% 98%) - Soft white
- Accent: hsl(162 30% 92%) - Light moss
- Foreground: hsl(160 20% 15%) - Dark forest

### Typography
- Font: Fraunces (serif headings) + Plus Jakarta Sans (body)
- Tracking: 0.01em

### Key Component Styles
- Cards: Rounded (1rem radius), soft shadows
- Buttons: Primary moss green, large touch targets for mobile
- Forms: Clean inputs with border-border styling

### Images to Generate
1. ✅ **hero-african-city.jpg** - Beautiful African cityscape at golden hour
2. ✅ **property-apartment.jpg** - Modern African apartment interior
3. ✅ **property-house.jpg** - Beautiful African house exterior
4. ✅ **property-studio.jpg** - Cozy studio apartment

---

## Database Schema

### Tables
1. ✅ **properties** (create_only=true)
2. ✅ **bookings** (create_only=true)
3. ✅ **reviews** (create_only=true)
4. ✅ **messages** (create_only=true)

---

## Frontend Files (max 8)

1. ✅ **src/pages/Index.tsx** - Homepage with search, property grid, filters, hero, features, footer
2. ✅ **src/pages/PropertyDetail.tsx** - Property detail with gallery, booking form, reviews
3. ✅ **src/pages/Dashboard.tsx** - Owner dashboard: manage listings, bookings, create/edit properties
4. ✅ **src/pages/Messages.tsx** - Messaging page for conversations
5. ✅ **src/components/Header.tsx** - Navigation header with auth
6. ✅ **src/components/PropertyCard.tsx** - Reusable property card component
7. ✅ **src/lib/api.ts** - API client and utility functions
8. ✅ **src/App.tsx** - Router with all routes

---

## Development Steps
1. ✅ Read README and docs
2. ✅ Create database tables
3. ✅ Generate images + insert mock data
4. ✅ Apply Nordic Moss & Stone theme
5. ✅ Write all frontend code files
6. ✅ Build and lint check
7. ✅ CheckUI validation - Grade 4/5