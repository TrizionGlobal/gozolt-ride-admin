// ─── Business Types ─────────────────────────────────────────────────────────

export type FGBusinessType = 'RESTAURANT' | 'GROCERY_STORE';
export type FGOperationalStatus = 'OPEN' | 'CLOSED' | 'TEMPORARILY_CLOSED';
export type FGOrderStatus =
  | 'PENDING'
  | 'ACCEPTED'
  | 'PREPARING'
  | 'READY_FOR_PICKUP'
  | 'PICKED_UP'
  | 'ON_THE_WAY'
  | 'DELIVERED'
  | 'CANCELLED';

export interface FGCategory {
  id: string;
  name: string;
  description: string | null;
  sortOrder?: number;
  displayOrder?: number;
  isActive: boolean;
  _count?: { products: number };
}

export interface FGProductVariant {
  id: string;
  name: string;
  price: number;
  isAvailable?: boolean;
  isDefault?: boolean;
}

export interface FGModifierOption {
  id: string;
  name: string;
  price: number;
  isAvailable: boolean;
  isDefault?: boolean;
}

export interface FGModifierGroup {
  id: string;
  name: string;
  isRequired: boolean;
  minSelect?: number;
  maxSelect: number;
  options: FGModifierOption[];
}

export interface FGProduct {
  id: string;
  name: string;
  description: string | null;
  price: number;
  basePrice?: number;
  offerPrice?: number | null;
  unitText?: string | null;
  stockStatus?: string | null;
  availableQuantity?: number;
  isAvailable: boolean;
  isPopular?: boolean;
  dietaryTags?: string[];
  imageUrl: string | null;
  category: { id?: string; name: string } | null;
  variants?: FGProductVariant[];
  modifierGroups?: FGModifierGroup[];
}

export interface FGBusinessRating {
  id: string;
  businessRating?: number | null;
  rating?: number | null;
  comment?: string | null;
  createdAt: string;
  user?: { firstName?: string | null; lastName?: string | null } | null;
}

export interface FGOrderSummary {
  id: string;
  formattedBookingId: string | null;
  status: FGOrderStatus;
  totalAmount: number;
  createdAt: string;
  paymentMethod: string;
}

export interface FGSupplierSummary {
  id: string;
  companyName: string;
  email: string;
  contactPhone: string | null;
  status: string;
  createdAt: string;
}

export interface FGBusinessListItem {
  id: string;
  name: string;
  businessType: FGBusinessType;
  status: FGOperationalStatus;
  isActive: boolean;
  phone: string;
  address: string;
  city: string;
  latitude: number;
  longitude: number;
  imageUrl: string | null;
  rating: number | null;
  ratingCount: number;
  cuisineTypes: string[];
  createdAt: string;
  supplier: FGSupplierSummary;
  _count: { products: number; orders: number; categories: number };
}

export interface FGBusinessDetail extends FGBusinessListItem {
  slug: string;
  description: string | null;
  coverImageUrl: string | null;
  deliveryFee: number;
  serviceFee?: number;
  minimumOrder: number;
  estimatedDeliveryTime: number | string;
  preparationTime?: string | null;
  priceLevel?: string | null;
  offerText?: string | null;
  storeType?: string | null;
  cuisines?: string[];
  isOpen: boolean;
  openingHours: any;
  operatingHours?: any;
  tags: string[];
  categories: FGCategory[];
  products: FGProduct[];
  orders: FGOrderSummary[];
  ratings?: FGBusinessRating[];
}

export interface FGOrderListItem {
  id: string;
  formattedBookingId: string | null;
  status: FGOrderStatus;
  subtotal?: number;
  vatAmount?: number;
  goCoinsUsed?: number;
  goCoinsDiscount?: number;
  totalAmount: number;
  deliveryFee: number;
  paymentMethod: string;
  paymentStatus: string;
  createdAt: string;
  business: { id: string; name: string; businessType: FGBusinessType };
  user: { id: string; firstName: string; lastName: string; email: string };
}

export interface FGDashboardStats {
  totalRestaurants: number;
  totalStores: number;
  totalPartners: number;
  totalOrders: number;
  pendingOrders: number;
  activeOrders: number;
  completedToday: number;
  totalRevenue: number;
}

export interface FGPaginatedResponse<T> {
  data: T[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

export interface FGBusinessListParams {
  type?: FGBusinessType;
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface FGOrderListParams {
  status?: string;
  businessId?: string;
  businessType?: 'RESTAURANT' | 'GROCERY_STORE';
  search?: string;
  page?: number;
  limit?: number;
}

