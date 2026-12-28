import {
  LayoutDashboard,
  Building2,
  Users,
  Car,
  UserCircle,
  FileCheck,
  MapPin,
  CreditCard,
  Zap,
  MessageSquare,
  BarChart3,
  Shield,
  DollarSign,
  FileText,
  Gift,
  Ticket,
  Bell,
  Settings,
  LogOut,
  Lock,
  Camera,
  Key,
  UtensilsCrossed,
  ShoppingBasket,
  ClipboardList,
} from 'lucide-react';

export const ROUTES = {
  LOGIN: '/login',
  VERIFY_2FA: '/verify-2fa',
  DASHBOARD: '/dashboard',
  SUPPLIER_MANAGEMENT: '/supplier-management',
  DRIVER_MANAGEMENT: '/driver-management',
  VEHICLE_MANAGEMENT: '/vehicle-management',
  USER_MANAGEMENT: '/user-management',
  DOCUMENT_REVIEW: '/document-review',
  DRIVER_VERIFICATION: '/driver-verification',
  DRIVER_VERIFICATION_FOOD_GROCERY: '/driver-verification/food-grocery',
  FOOD_GROCERY_DRIVERS: '/food-grocery-drivers',
  FOOD_GROCERY_DRIVERS_SETTLEMENTS: '/food-grocery-drivers/settlements',
  FOOD_GROCERY_DRIVERS_EXPIRING_DOCS: '/food-grocery-drivers/expiring-documents',
  // SELFIE_REVIEW: '/selfie-review',
  RIDE_MANAGEMENT: '/ride-management',
  PAYMENTS: '/payments',
  INVOICES: '/invoices',
  // SURGE_CONFIG: '/surge-config',
  // DISPUTES: '/disputes',
  ANALYTICS: '/analytics',
  // AUDIT_LOGS: '/audit-logs',
  // GDPR: '/gdpr',
  PRICING_RULES: '/pricing-rules',
  REWARDS: '/rewards',
  // PROMO_CODES: '/promo-codes',
  NOTIFICATIONS: '/notifications',
  SETTINGS: '/settings',
  CAR_RENTALS: '/car-rentals',
  BIKE_RENTALS: '/bike-rentals',

  AIRPORT_TRANSFERS_DASHBOARD:
    '/airport-transfers/dashboard',
  AIRPORT_TRANSFERS_SUPPLIERS:
    '/airport-transfers/supplier-management',
  AIRPORT_TRANSFERS_VEHICLES:
    '/airport-transfers/vehicles',
  AIRPORT_TRANSFERS_BOOKINGS:
    '/airport-transfers/bookings',
  AIRPORT_TRANSFERS_PAYMENTS:
    '/airport-transfers/payments',

  QUICK_SERVICES_DASHBOARD:
    '/quick-services/dashboard',
  QUICK_SERVICES_SUPPLIERS:
    '/quick-services/supplier-management',
  QUICK_SERVICES_USERS:
    '/quick-services/user-management',
  QUICK_SERVICES_BOOKINGS:
    '/quick-services/booking-management',
  QUICK_SERVICES_PAYMENTS:
    '/quick-services/payments',
  QUICK_SERVICES_PRICING_RULES:
    '/quick-services/pricing-rules',
  QUICK_SERVICES_ANALYTICS:
    '/quick-services/analytics',

  FOOD_GROCERIES_DASHBOARD: '/food-groceries/dashboard',
  FOOD_GROCERIES_RESTAURANTS: '/food-groceries/restaurants',
  FOOD_GROCERIES_STORES: '/food-groceries/grocery-stores',
  FOOD_GROCERIES_ORDERS: '/food-groceries/orders',
  FOOD_GROCERIES_PAYOUTS: '/food-groceries/payouts',

  RESTAURANTS_DASHBOARD: '/restaurants/dashboard',
  RESTAURANTS_REGISTRATIONS: '/restaurants/registrations',
  RESTAURANTS_MENUS: '/restaurants/menus',
  RESTAURANTS_ORDERS: '/restaurants/orders',
  RESTAURANTS_PAYOUTS: '/restaurants/payouts',

  GROCERY_STORES_DASHBOARD: '/grocery-stores/dashboard',
  GROCERY_STORES_REGISTRATIONS: '/grocery-stores/registrations',
  GROCERY_STORES_CATALOGUE: '/grocery-stores/catalogue',
  GROCERY_STORES_ORDERS: '/grocery-stores/orders',
  GROCERY_STORES_PAYOUTS: '/grocery-stores/payouts',
  CAB_DRIVERS_DASHBOARD: '/cab-drivers/dashboard',
  CAB_DRIVERS_DRIVERS: '/cab-drivers/drivers',
  CAB_DRIVERS_BOOKINGS: '/cab-drivers/bookings',
  CAB_DRIVERS_SETTLEMENTS: '/cab-drivers/settlements',
  CAB_DRIVERS_EXPIRING_DOCS: '/cab-drivers/expiring-documents',
  SUPPORT_TICKETS: '/support-tickets',
} as const;

export const CAB_SIDEBAR_ITEMS = [
  { label: 'Dashboard', href: ROUTES.DASHBOARD, icon: LayoutDashboard },
  { label: 'Supplier Management', href: ROUTES.SUPPLIER_MANAGEMENT, icon: Building2 },
  { label: 'Driver Management', href: ROUTES.DRIVER_MANAGEMENT, icon: Users },
  { label: 'Vehicle Management', href: ROUTES.VEHICLE_MANAGEMENT, icon: Car },
  { label: 'User Management', href: ROUTES.USER_MANAGEMENT, icon: UserCircle },
  { label: 'Document Review', href: ROUTES.DOCUMENT_REVIEW, icon: FileCheck },
  { label: 'Ride Management', href: ROUTES.RIDE_MANAGEMENT, icon: MapPin },
  { label: 'Payments & Settlements', href: ROUTES.PAYMENTS, icon: CreditCard },
  { label: 'Invoices', href: ROUTES.INVOICES, icon: FileText },
  { label: 'Analytics', href: ROUTES.ANALYTICS, icon: BarChart3 },
  { label: 'Pricing Rules', href: ROUTES.PRICING_RULES, icon: DollarSign },
  { label: 'Rewards', href: ROUTES.REWARDS, icon: Gift },
  { label: 'Notifications', href: ROUTES.NOTIFICATIONS, icon: Bell },
  { label: 'Settings', href: ROUTES.SETTINGS, icon: Settings },
] as const;

export const RENTAL_SIDEBAR_ITEMS = [
  { label: 'Dashboard', href: '/car-rentals/dashboard', icon: LayoutDashboard },
  { label: 'Car Rentals', href: ROUTES.CAR_RENTALS, icon: Key },
  { label: 'Supplier Management', href: '/car-rentals/supplier-management', icon: Building2 },
  { label: 'Payments & Settlements', href: '/car-rentals/payments', icon: CreditCard },
  { label: 'Analytics', href: '/car-rentals/analytics', icon: BarChart3 },
] as const;

export const BIKE_RENTAL_SIDEBAR_ITEMS = [
  { label: 'Dashboard', href: '/bike-rentals/dashboard', icon: LayoutDashboard },
  { label: 'Bike Rentals', href: ROUTES.BIKE_RENTALS, icon: Key },
  { label: 'Supplier Management', href: '/bike-rentals/supplier-management', icon: Building2 },
  { label: 'Payments & Settlements', href: '/bike-rentals/payments', icon: CreditCard },
  { label: 'Analytics', href: '/bike-rentals/analytics', icon: BarChart3 },
] as const;

export const AIRPORT_TRANSFER_SIDEBAR_ITEMS = [
  {
    label: 'Dashboard',
    href: ROUTES.AIRPORT_TRANSFERS_DASHBOARD,
    icon: LayoutDashboard,
  },
  {
    label: 'Supplier Management',
    href: ROUTES.AIRPORT_TRANSFERS_SUPPLIERS,
    icon: Building2,
  },
  {
    label: 'Vehicle Approvals',
    href: ROUTES.AIRPORT_TRANSFERS_VEHICLES,
    icon: Car,
  },
  {
    label: 'Booking Oversight',
    href: ROUTES.AIRPORT_TRANSFERS_BOOKINGS,
    icon: FileText,
  },
  {
    label: 'Payments & Settlements',
    href: ROUTES.AIRPORT_TRANSFERS_PAYMENTS,
    icon: CreditCard,
  },
] as const;

export const QUICK_SERVICES_SIDEBAR_ITEMS = [
  {
    label: 'Dashboard',
    href: ROUTES.QUICK_SERVICES_DASHBOARD,
    icon: LayoutDashboard,
  },
  {
    label: 'Supplier Management',
    href: ROUTES.QUICK_SERVICES_SUPPLIERS,
    icon: Building2,
  },
  {
    label: 'Booking Management',
    href: ROUTES.QUICK_SERVICES_BOOKINGS,
    icon: FileText,
  },
  {
    label: 'Payments & Settlements',
    href: ROUTES.QUICK_SERVICES_PAYMENTS,
    icon: CreditCard,
  },
  {
    label: 'Pricing Rules',
    href: ROUTES.QUICK_SERVICES_PRICING_RULES,
    icon: DollarSign,
  },
  {
    label: 'Analytics',
    href: ROUTES.QUICK_SERVICES_ANALYTICS,
    icon: BarChart3,
  },
] as const;

export const FOOD_GROCERY_SIDEBAR_ITEMS = [
  {
    label: 'Dashboard',
    href: ROUTES.FOOD_GROCERIES_DASHBOARD,
    icon: LayoutDashboard,
  },
  {
    label: 'Restaurants',
    href: ROUTES.FOOD_GROCERIES_RESTAURANTS,
    icon: Building2,
  },
  {
    label: 'Grocery Stores',
    href: ROUTES.FOOD_GROCERIES_STORES,
    icon: Building2,
  },
  {
    label: 'Order Management',
    href: ROUTES.FOOD_GROCERIES_ORDERS,
    icon: FileText,
  },
  {
    label: 'Payouts',
    href: ROUTES.FOOD_GROCERIES_PAYOUTS,
    icon: CreditCard,
  },
] as const;

export const RESTAURANT_SIDEBAR_ITEMS = [
  {
    label: 'Dashboard',
    href: ROUTES.RESTAURANTS_DASHBOARD,
    icon: LayoutDashboard,
  },
  {
    label: 'Restaurant Management',
    href: ROUTES.RESTAURANTS_REGISTRATIONS,
    icon: Building2,
  },
  {
    label: 'Menu Management',
    href: ROUTES.RESTAURANTS_MENUS,
    icon: UtensilsCrossed,
  },
  {
    label: 'Order Management',
    href: ROUTES.RESTAURANTS_ORDERS,
    icon: FileText,
  },
  {
    label: 'Payouts & Settlements',
    href: ROUTES.RESTAURANTS_PAYOUTS,
    icon: CreditCard,
  },
] as const;

export const GROCERY_STORE_SIDEBAR_ITEMS = [
  {
    label: 'Dashboard',
    href: ROUTES.GROCERY_STORES_DASHBOARD,
    icon: LayoutDashboard,
  },
  {
    label: 'Store Management',
    href: ROUTES.GROCERY_STORES_REGISTRATIONS,
    icon: Building2,
  },
  {
    label: 'Catalogue Management',
    href: ROUTES.GROCERY_STORES_CATALOGUE,
    icon: ShoppingBasket,
  },
  {
    label: 'Order Management',
    href: ROUTES.GROCERY_STORES_ORDERS,
    icon: FileText,
  },
  {
    label: 'Payouts & Settlements',
    href: ROUTES.GROCERY_STORES_PAYOUTS,
    icon: CreditCard,
  },
] as const;

export const CAB_DRIVERS_SIDEBAR_ITEMS = [
  {
    label: 'Dashboard',
    href: ROUTES.CAB_DRIVERS_DASHBOARD,
    icon: LayoutDashboard,
  },
  {
    label: 'Drivers Management',
    href: ROUTES.CAB_DRIVERS_DRIVERS,
    icon: Users,
  },
  {
    label: 'Booking Management',
    href: ROUTES.CAB_DRIVERS_BOOKINGS,
    icon: MapPin,
  },
  {
    label: 'Driver Settlements',
    href: ROUTES.CAB_DRIVERS_SETTLEMENTS,
    icon: CreditCard,
  },
  {
    label: 'Expiring Documents',
    href: ROUTES.CAB_DRIVERS_EXPIRING_DOCS,
    icon: FileCheck,
  },
] as const;

export const DRIVER_VERIFICATION_SIDEBAR_ITEMS = [
  {
    label: 'Cab Drivers',
    href: ROUTES.DRIVER_VERIFICATION,
    icon: Camera,
  },
  {
    label: 'Food & Grocery Drivers',
    href: ROUTES.DRIVER_VERIFICATION_FOOD_GROCERY,
    icon: Users,
  },
] as const;

export const FOOD_GROCERY_DRIVERS_SIDEBAR_ITEMS = [
  {
    label: 'Drivers Management',
    href: ROUTES.FOOD_GROCERY_DRIVERS,
    icon: Users,
  },
  {
    label: 'Settlements',
    href: ROUTES.FOOD_GROCERY_DRIVERS_SETTLEMENTS,
    icon: CreditCard,
  },
  {
    label: 'Expiring Documents',
    href: ROUTES.FOOD_GROCERY_DRIVERS_EXPIRING_DOCS,
    icon: FileCheck,
  },
] as const;

export const SUPPORT_TICKETS_SIDEBAR_ITEMS = [
  {
    label: 'Support Tickets',
    href: ROUTES.SUPPORT_TICKETS,
    icon: Ticket,
  },
] as const;

export const SIGNOUT_ITEM = {
  label: 'Sign Out',
  icon: LogOut,
} as const;

export const AUTH_COOKIE_NAME = 'gozolt-access-token';
export const REFRESH_COOKIE_NAME = 'gozolt-refresh-token';
