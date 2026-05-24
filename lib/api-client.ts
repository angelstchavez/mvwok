/* eslint-disable @typescript-eslint/no-explicit-any */
import {
  AddItemToOrderRequest,
  AuthResponse,
  CategoryResponse,
  ChangePasswordRequest,
  CreateCategoryRequest,
  CreateOrderRequest,
  CreateProductRequest,
  CreateUserRequest,
  LoginRequest,
  ProductResponse,
  SaleResponse,
  SalesReportResponse,
  SaleSummaryResponse,
  UpdateCategoryRequest,
  UpdateProductRequest,
  UpdateUserRequest,
  UserResponse,
} from "@/types";

const BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "https://localhost:7044/api";

// ─── Core fetch ─────────────────────────────────────────────────────────────

async function request<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const token =
    typeof window !== "undefined" ? localStorage.getItem("token") : null;

  const headers: HeadersInit = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${endpoint}`, { ...options, headers });
  } catch {
    throw new Error(
      "No se pudo conectar con el servidor. Verifica tu conexión.",
    );
  }

  if (!response.ok) {
    let message = `Error ${response.status}${response.statusText ? ": " + response.statusText : ""}`;
    try {
      const text = await response.text();
      if (text.trim()) {
        try {
          const json = JSON.parse(text);
          const extracted =
            json?.message ??
            json?.Message ??
            json?.error ??
            json?.Error ??
            json?.title ??
            json?.Title ??
            (typeof json === "string" ? json : null);
          if (extracted) message = extracted;
        } catch {
          const trimmed = text.trim();
          if (trimmed.length < 300 && !trimmed.startsWith("<")) {
            message = trimmed;
          }
        }
      }
    } catch {
      // keep status-based message
    }
    const err = new Error(message);
    (err as any).status = response.status;
    throw err;
  }

  if (response.status === 204) return undefined as T;

  return response.json();
}

const get = <T>(endpoint: string) => request<T>(endpoint);

const post = <T>(endpoint: string, body?: unknown) =>
  request<T>(endpoint, { method: "POST", body: JSON.stringify(body) });

const put = <T>(endpoint: string, body?: unknown) =>
  request<T>(endpoint, { method: "PUT", body: JSON.stringify(body) });

const patch = <T>(endpoint: string, body?: unknown) =>
  request<T>(endpoint, { method: "PATCH", body: JSON.stringify(body) });

const del = <T>(endpoint: string) => request<T>(endpoint, { method: "DELETE" });

// ─── Auth ────────────────────────────────────────────────────────────────────
// POST /api/Auth/login
// PUT  /api/Auth/change-password

export const authApi = {
  login: (body: LoginRequest) => post<AuthResponse>("/Auth/login", body),

  changePassword: (body: ChangePasswordRequest) =>
    put<void>("/Auth/change-password", body),
};

// ─── Users ───────────────────────────────────────────────────────────────────
// GET    /api/Users
// GET    /api/Users/{id}
// POST   /api/Users
// PUT    /api/Users/{id}
// DELETE /api/Users/{id}

export const usersApi = {
  getAll: () => get<UserResponse[]>("/Users"),

  getById: (id: number) => get<UserResponse>(`/Users/${id}`),

  create: (body: CreateUserRequest) => post<UserResponse>("/Users", body),

  update: (id: number, body: UpdateUserRequest) =>
    put<UserResponse>(`/Users/${id}`, body),

  deactivate: (id: number) => del<void>(`/Users/${id}`),
};

// ─── Product Categories ───────────────────────────────────────────────────────
// GET    /api/ProductCategories
// GET    /api/ProductCategories/active
// GET    /api/ProductCategories/{id}
// POST   /api/ProductCategories
// PUT    /api/ProductCategories/{id}
// DELETE /api/ProductCategories/{id}

export const categoriesApi = {
  getAll: () => get<CategoryResponse[]>("/ProductCategories"),

  getActive: () => get<CategoryResponse[]>("/ProductCategories/active"),

  getById: (id: number) => get<CategoryResponse>(`/ProductCategories/${id}`),

  create: (body: CreateCategoryRequest) =>
    post<CategoryResponse>("/ProductCategories", body),

  update: (id: number, body: UpdateCategoryRequest) =>
    put<CategoryResponse>(`/ProductCategories/${id}`, body),

  deactivate: (id: number) => del<void>(`/ProductCategories/${id}`),
};

// ─── Products ─────────────────────────────────────────────────────────────────
// GET    /api/Products
// GET    /api/Products/available
// GET    /api/Products/category/{categoryId}
// GET    /api/Products/{id}
// POST   /api/Products
// PUT    /api/Products/{id}
// PATCH  /api/Products/{id}/availability
// DELETE /api/Products/{id}

export const productsApi = {
  getAll: () => get<ProductResponse[]>("/Products"),

  getAvailable: () => get<ProductResponse[]>("/Products/available"),

  getByCategory: (categoryId: number) =>
    get<ProductResponse[]>(`/Products/category/${categoryId}`),

  getById: (id: number) => get<ProductResponse>(`/Products/${id}`),

  create: (body: CreateProductRequest) =>
    post<ProductResponse>("/Products", body),

  update: (id: number, body: UpdateProductRequest) =>
    put<ProductResponse>(`/Products/${id}`, body),

  setAvailability: (id: number, isAvailable: boolean) =>
    patch<void>(`/Products/${id}/availability`, isAvailable),

  delete: (id: number) => del<void>(`/Products/${id}`),
};

// ─── Orders ───────────────────────────────────────────────────────────────────
// GET    /api/Orders/{id}
// GET    /api/Orders/pending
// POST   /api/Orders
// POST   /api/Orders/{id}/items
// DELETE /api/Orders/{id}/items/{detailId}
// POST   /api/Orders/{id}/pay
// POST   /api/Orders/{id}/cancel
// GET    /api/Orders/report/today
// GET    /api/Orders/report/date?date=
// GET    /api/Orders/report?from=&to=

export const ordersApi = {
  getById: (id: number) => get<SaleResponse>(`/Orders/${id}`),

  getPending: () => get<SaleSummaryResponse[]>("/Orders/pending"),

  create: (body: CreateOrderRequest) => post<SaleResponse>("/Orders", body),

  addItem: (saleId: number, body: AddItemToOrderRequest) =>
    post<SaleResponse>(`/Orders/${saleId}/items`, body),

  removeItem: (saleId: number, detailId: number) =>
    del<SaleResponse>(`/Orders/${saleId}/items/${detailId}`),

  pay: (saleId: number) => post<SaleResponse>(`/Orders/${saleId}/pay`),

  cancel: (saleId: number) => post<void>(`/Orders/${saleId}/cancel`),

  reportToday: () => get<SalesReportResponse>("/Orders/report/today"),

  reportByDate: (date: string) =>
    get<SalesReportResponse>(`/Orders/report/date?date=${date}`),

  reportByRange: (from: string, to: string) =>
    get<SalesReportResponse>(`/Orders/report?from=${from}&to=${to}`),
};

// ─── Backup ───────────────────────────────────────────────────────────────────
// GET /api/Backup?date=2025-01-15

export const backupApi = {
  download: async (date: string): Promise<void> => {
    const token =
      typeof window !== "undefined" ? localStorage.getItem("token") : null;

    const response = await fetch(`${BASE_URL}/Backup?date=${date}`, {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });

    if (!response.ok) throw new Error(`Error ${response.status}`);

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `MV_Backup_${date.replace(/-/g, "")}.bak`;
    a.click();
    URL.revokeObjectURL(url);
  },
};
