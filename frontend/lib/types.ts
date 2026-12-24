export type DietType = "veg" | "nonveg" | "jain" | "eggetarian";

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  diet: DietType;
  allergens: string[];
  city: string;
  budget?: number | null;
  delivery_address: string;
  lat: number;
  lng: number;
  preferences: Record<string, unknown>;
  created_at: string;
}

export interface Dish {
  id: string;
  restaurant_id: string;
  name: string;
  veg_type: "veg" | "egg" | "nonveg";
  jain_friendly: boolean;
  spice_level: number;
  allergens: string[];
  price: number;
  prep_minutes: number;
  rating: number;
  delivery_eta_minutes?: number | null;
  distance_km?: number | null;
  safe_for_user: boolean;
  safety_warnings: string[];
}

export interface Restaurant {
  id: string;
  name: string;
  city: string;
  cuisine: string;
  description: string;
  lat: number;
  lng: number;
  rating: number;
  open_hours: string;
  is_open: boolean;
  price_band: number;
  distance_km?: number | null;
  travel_minutes?: number | null;
  min_delivery_eta_minutes?: number | null;
  matching_dishes?: Dish[] | null;
}

export interface MenuResponse {
  restaurant: Restaurant;
  dishes: Dish[];
  total_dishes: number;
  filtered_safe_count: number;
}

export interface CartItem {
  item_id: string;
  dish_id: string;
  dish_name: string;
  restaurant_id: string;
  restaurant_name: string;
  veg_type: "veg" | "egg" | "nonveg";
  jain_friendly: boolean;
  spice_level: number;
  allergens: string[];
  unit_price: number;
  quantity: number;
  line_total: number;
  prep_minutes: number;
}

export interface Cart {
  cart_id: string;
  user_id: string;
  restaurant_id?: string | null;
  restaurant_name?: string | null;
  restaurant_is_open?: boolean | null;
  version: number;
  items: CartItem[];
  item_count: number;
  subtotal: number;
  delivery_fee: number;
  total: number;
  estimated_eta_minutes?: number | null;
  distance_km?: number | null;
  requires_high_value_confirm: boolean;
  warnings: string[];
  validation_errors: string[];
}

export interface OrderPreview {
  confirmation_id: string;
  restaurant_id: string;
  restaurant_name: string;
  delivery_address: string;
  items: Array<{
    dish_id: string;
    dish_name: string;
    unit_price: number;
    quantity: number;
    line_total: number;
  }>;
  subtotal: number;
  delivery_fee: number;
  total: number;
  eta_minutes: number;
  distance_km: number;
  expires_at: string;
  requires_high_value_confirm: boolean;
  high_value_message?: string | null;
  message: string;
}

export interface OrderItem {
  id: string;
  dish_id: string;
  dish_name: string;
  veg_type: string;
  jain_friendly: boolean;
  spice_level: number;
  allergens: string[];
  unit_price: number;
  quantity: number;
  line_total: number;
  prep_minutes: number;
}

export interface Order {
  id: string;
  user_id: string;
  restaurant_id: string;
  restaurant_name: string;
  confirmation_id?: string | null;
  status: "PLACED" | "ACCEPTED" | "PREPARING" | "OUT_FOR_DELIVERY" | "DELIVERED" | "CANCELLED";
  status_history: Array<{ status: string; timestamp: string; reason?: string }>;
  delivery_address: string;
  city: string;
  subtotal: number;
  delivery_fee: number;
  total: number;
  eta_minutes: number;
  distance_km: number;
  cancelled_reason?: string | null;
  created_at: string;
  updated_at: string;
  items: OrderItem[];
}

export interface ToolTraceEntry {
  tool: string;
  arguments: Record<string, unknown>;
  ok?: boolean;
  latency_ms?: number;
  summary?: string;
  status?: "running" | "done";
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  tool_trace: ToolTraceEntry[];
  meta?: { provider?: string; model?: string };
  created_at?: string;
}

export interface ConversationSummary {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface ConversationDetail extends ConversationSummary {
  messages: ChatMessage[];
}

export const ALLERGEN_OPTIONS = [
  "peanut",
  "tree_nut",
  "dairy",
  "gluten",
  "soy",
  "egg",
  "shellfish",
] as const;

export const CITIES = [
  "Bengaluru",
  "Mumbai",
  "Delhi",
  "Hyderabad",
  "Chennai",
  "Pune",
] as const;

export const CUISINES = [
  "South Indian",
  "North Indian",
  "Chinese",
  "Biryani",
  "Street Food",
  "Healthy",
  "Desserts",
  "Seafood",
] as const;
