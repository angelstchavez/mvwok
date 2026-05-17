// ─── Auth ───────────────────────────────────────────────────────────────────

export interface LoginRequest {
  Email: string;
  Password: string;
}

export interface ChangePasswordRequest {
  CurrentPassword: string;
  NewPassword: string;
}

export interface AuthResponse {
  Token: string;
  RefreshToken: string;
  Expiration: string;
  User: UserResponse;
}

// ─── Users ──────────────────────────────────────────────────────────────────

export interface UserResponse {
  Id: number;
  FullName: string;
  Email: string;
  PhoneNumber: string;
  IsActive: boolean;
  CreatedAt: string;
}

export interface CreateUserRequest {
  FirstName: string;
  LastName: string;
  Email: string;
  Password: string;
  PhoneNumber: string;
}

export interface UpdateUserRequest {
  FirstName: string;
  LastName: string;
  PhoneNumber: string;
}

// ─── Categories ─────────────────────────────────────────────────────────────

export interface CategoryResponse {
  Id: number;
  Name: string;
  IsActive: boolean;
}

export interface CreateCategoryRequest {
  Name: string;
}

export interface UpdateCategoryRequest {
  Name: string;
}

// ─── Products ───────────────────────────────────────────────────────────────

export interface ProductResponse {
  Id: number;
  Name: string;
  Description: string;
  Price: number;
  IsAvailable: boolean;
  CategoryName: string;
}

export interface CreateProductRequest {
  Name: string;
  Description: string;
  Price: number;
  CategoryId: number;
}

export interface UpdateProductRequest {
  Name: string;
  Description: string;
  Price: number;
  CategoryId: number;
}

// ─── Orders ─────────────────────────────────────────────────────────────────

export interface OrderItemRequest {
  ProductId: number;
  Quantity: number;
}

export interface CreateOrderRequest {
  UserId: number;
  Notes?: string;
  Items: OrderItemRequest[];
}

export interface AddItemToOrderRequest {
  ProductId: number;
  Quantity: number;
}

export interface SaleDetailResponse {
  Id: number;
  ProductId: number;
  ProductName: string;
  Quantity: number;
  UnitPrice: number;
  Subtotal: number;
  Notes?: string;
}

export interface SaleResponse {
  Id: number;
  UserId: number;
  Status: "Pending" | "Paid" | "Cancelled";
  Total: number;
  Notes?: string;
  CreatedAt: string;
  PaidAt?: string;
  Details: SaleDetailResponse[];
}

export interface SaleSummaryResponse {
  Id: number;
  Status: "Pending" | "Paid" | "Cancelled";
  Total: number;
  CreatedAt: string;
  ItemCount: number;
}

// ─── Reports ────────────────────────────────────────────────────────────────

export interface ProductSoldResponse {
  ProductId: number;
  ProductName: string;
  QuantitySold: number;
  TotalRevenue: number;
}

export interface SalesReportResponse {
  From: string;
  To: string;
  TotalSales: number;
  TotalRevenue: number;
  ProductsSold: ProductSoldResponse[];
}

// ─── Common ─────────────────────────────────────────────────────────────────

export interface ApiError {
  message: string;
  status: number;
}
