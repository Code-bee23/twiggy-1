import type {
  Cart,
  ConversationDetail,
  ConversationSummary,
  DietType,
  MenuResponse,
  Order,
  OrderPreview,
  Restaurant,
  ToolTraceEntry,
  UserProfile,
} from "./types";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(/\/$/, "");
const TOKEN_KEY = "twiggy_genie_token";

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (typeof window === "undefined") return;
  if (token) {
    window.localStorage.setItem(TOKEN_KEY, token);
  } else {
    window.localStorage.removeItem(TOKEN_KEY);
  }
}

async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  tokenOverride?: string | null
): Promise<T> {
  const token = tokenOverride !== undefined ? tokenOverride : getStoredToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      message = data.detail || data.error || message;
    } catch {
      const text = await res.text();
      if (text) message = text;
    }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

export const api = {
  baseUrl: API_BASE,

  health() {
    return apiFetch<{
      status: string;
      restaurants: number;
      dishes: number;
      llm_provider: string;
      mcp_endpoint: string;
    }>("/health", {}, null);
  },

  signup(payload: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    diet: DietType;
    allergens: string[];
    city: string;
    budget?: number | null;
    delivery_address?: string;
  }) {
    return apiFetch<{ token: string; user: UserProfile }>(
      "/api/auth/signup",
      { method: "POST", body: JSON.stringify(payload) },
      null
    );
  },

  login(email: string, password: string) {
    return apiFetch<{ token: string; user: UserProfile }>(
      "/api/auth/login",
      { method: "POST", body: JSON.stringify({ email, password }) },
      null
    );
  },

  evalGuestToken(payload: {
    diet: DietType;
    allergens: string[];
    city: string;
    budget?: number | null;
  }) {
    return apiFetch<{ token: string }>(
      "/api/eval/token",
      { method: "POST", body: JSON.stringify(payload) },
      null
    );
  },

  me() {
    return apiFetch<UserProfile>("/api/auth/me");
  },

  updateProfile(payload: Partial<UserProfile>) {
    return apiFetch<UserProfile>("/api/profile", {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },

  searchRestaurants(params: {
    city?: string;
    cuisine?: string;
    max_price?: number;
    max_delivery_minutes?: number;
    min_rating?: number;
    min_spice_level?: number;
    q?: string;
    open_only?: boolean;
    limit?: number;
  }) {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== "" && v !== null) {
        qs.set(k, String(v));
      }
    });
    return apiFetch<Restaurant[]>(`/api/restaurants?${qs.toString()}`);
  },

  getMenu(restaurantId: string) {
    return apiFetch<MenuResponse>(`/api/restaurants/${encodeURIComponent(restaurantId)}/menu`);
  },

  getCart() {
    return apiFetch<Cart>("/api/cart");
  },

  addToCart(dish_id: string, quantity = 1) {
    return apiFetch<Cart>("/api/cart/items", {
      method: "POST",
      body: JSON.stringify({ dish_id, quantity }),
    });
  },

  updateCartItem(itemId: string, quantity: number) {
    return apiFetch<Cart>(`/api/cart/items/${encodeURIComponent(itemId)}`, {
      method: "PUT",
      body: JSON.stringify({ quantity }),
    });
  },

  removeCartItem(itemId: string) {
    return apiFetch<Cart>(`/api/cart/items/${encodeURIComponent(itemId)}`, {
      method: "DELETE",
    });
  },

  clearCart() {
    return apiFetch<Cart>("/api/cart", { method: "DELETE" });
  },

  previewOrder(delivery_address?: string) {
    return apiFetch<OrderPreview>("/api/orders/preview", {
      method: "POST",
      body: JSON.stringify({ delivery_address: delivery_address || null }),
    });
  },

  placeOrder(confirmation_id: string, high_value_confirmed = false) {
    return apiFetch<Order>("/api/orders/place", {
      method: "POST",
      body: JSON.stringify({ confirmation_id, high_value_confirmed }),
    });
  },

  listOrders() {
    return apiFetch<Order[]>("/api/orders");
  },

  cancelOrder(orderId: string, reason = "Cancelled by user") {
    return apiFetch<Order>(`/api/orders/${encodeURIComponent(orderId)}/cancel`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    });
  },

  listConversations() {
    return apiFetch<ConversationSummary[]>("/api/conversations");
  },

  getConversation(id: string) {
    return apiFetch<ConversationDetail>(`/api/conversations/${encodeURIComponent(id)}`);
  },

  deleteConversation(id: string) {
    return apiFetch<{ ok: boolean }>(`/api/conversations/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  },
};

export interface StreamHandlers {
  onMeta?: (meta: { conversation_id: string; provider: string; model: string }) => void;
  onToolStart?: (ev: { tool: string; arguments: Record<string, unknown> }) => void;
  onToolEnd?: (ev: ToolTraceEntry) => void;
  onToken?: (text: string) => void;
  onCart?: (cart: Cart) => void;
  onDone?: (ev: {
    message_id?: string;
    conversation_id: string;
    content: string;
    tool_trace: ToolTraceEntry[];
    provider: string;
    model: string;
  }) => void;
  onError?: (msg: string) => void;
}

export async function streamChat(
  message: string,
  conversationId: string | null,
  handlers: StreamHandlers
): Promise<void> {
  const token = getStoredToken();
  const res = await fetch(`${API_BASE}/api/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ message, conversation_id: conversationId }),
  });

  if (!res.ok || !res.body) {
    const errText = await res.text();
    throw new Error(errText || `Chat stream failed (${res.status})`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let currentEvent = "message";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      if (line.startsWith("event:")) {
        currentEvent = line.slice(6).trim();
      } else if (line.startsWith("data:")) {
        const raw = line.slice(5).trim();
        if (!raw) continue;
        try {
          const data = JSON.parse(raw);
          if (currentEvent === "meta") handlers.onMeta?.(data);
          else if (currentEvent === "tool_start") handlers.onToolStart?.(data);
          else if (currentEvent === "tool_end") handlers.onToolEnd?.(data);
          else if (currentEvent === "token") handlers.onToken?.(data.text || "");
          else if (currentEvent === "cart") handlers.onCart?.(data);
          else if (currentEvent === "done") handlers.onDone?.(data);
          else if (currentEvent === "error") handlers.onError?.(data.message || "Error");
        } catch {
          // ignore malformed partial frame
        }
      } else if (line.trim() === "") {
        currentEvent = "message";
      }
    }
  }
}
