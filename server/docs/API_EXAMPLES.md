# UniOps API v1 — Postman & HTTP Examples

**Base URL:** `http://localhost:5000/api/v1`  
**Currency default:** `INR` (Indian Rupees, `₹`)  
**Auth Header:** `Authorization: Bearer <JWT_TOKEN>`  
**Optional Platform Admin Tenant Header:** `x-organization-id: <ORG_OBJECT_ID>` (only honored for `SUPER_ADMIN`; ignored for tenant roles).

> All responses follow the standard envelope:
> ```json
> {
>   "success": true,
>   "message": "...",
>   "data": { ... },
>   "meta": { "page": 1, "limit": 20, "total": 1, "totalPages": 1, "hasNextPage": false, "hasPrevPage": false }
> }
> ```

---

## 1. Health Check
```http
GET /api/v1/health
```
No auth required. Returns `200` when connected to MongoDB (`readyState: 1`) or `503` otherwise.

---

## 2. Authentication

### One-Time Super Admin Bootstrap
Locks automatically once any `SUPER_ADMIN` user exists.
```http
POST /api/v1/auth/setup
Content-Type: application/json

{
  "name": "Platform Admin",
  "email": "admin@yourcompany.example",
  "password": "ReplaceWithStrongPassword1!",
  "phone": "+91-98400-10000"
}
```

### Login
```http
POST /api/v1/auth/login
Content-Type: application/json

{
  "email": "admin@yourcompany.example",
  "password": "ReplaceWithStrongPassword1!"
}
```

### Admin-Controlled User Registration (`SUPER_ADMIN`, `BUSINESS_ADMIN`)
```http
POST /api/v1/auth/register
Authorization: Bearer <TOKEN>
Content-Type: application/json

{
  "name": "Divya Natarajan",
  "email": "divya@yourcompany.example",
  "password": "ReplaceWithStrongPassword1!",
  "phone": "+91-98400-10002",
  "role": "SALES_EXECUTIVE",
  "organizationId": "<ORG_ID_FOR_SUPER_ADMIN_ONLY>"
}
```

### Current User & Logout
```http
GET /api/v1/auth/me
Authorization: Bearer <TOKEN>

POST /api/v1/auth/logout
Authorization: Bearer <TOKEN>
```
**Logout strategy:** Authentication uses stateless signed JWTs (24h dev / 8h prod). Calling `POST /api/v1/auth/logout` records an audit log entry and instructs the client to discard the token from browser storage. To enforce immediate server-side revocation in high-security deployments, introduce a Redis/MongoDB token denylist indexed by `jti`.

---

## 3. Organizations (`SUPER_ADMIN` except `/current`)
```http
GET /api/v1/organizations/current
GET /api/v1/organizations?page=1&limit=20&search=chennai

POST /api/v1/organizations
{
  "name": "Chennai Fresh Wholesale",
  "code": "CFW",
  "gstin": "33ABCDE1234F1Z5",
  "email": "ops@cfw.example",
  "phone": "+91-44-2400-1122",
  "currency": "INR",
  "invoicePrefix": "INV",
  "orderPrefix": "SO",
  "address": {
    "line1": "24 Industrial Estate, Guindy",
    "city": "Chennai",
    "state": "Tamil Nadu",
    "postalCode": "600032",
    "country": "India"
  }
}

PATCH /api/v1/organizations/:id
PATCH /api/v1/organizations/:id/status
{ "isActive": true }
```

---

## 4. Users & Roles (`SUPER_ADMIN`, `BUSINESS_ADMIN`)
```http
GET /api/v1/users?page=1&limit=20&role=SALES_EXECUTIVE&search=divya

POST /api/v1/users
{
  "name": "Senthil Kumar",
  "email": "senthil@yourcompany.example",
  "password": "ReplaceWithStrongPassword1!",
  "role": "INVENTORY_MANAGER"
}

PATCH /api/v1/users/:id
{ "name": "Senthil K.", "phone": "+91-98400-22222" }

PATCH /api/v1/users/:id/role
{ "role": "LOGISTICS_MANAGER" }

PATCH /api/v1/users/:id/status
{ "isActive": false }
```

---

## 5. Customers
Roles: Read (`SUPER_ADMIN`, `BUSINESS_ADMIN`, `SALES_EXECUTIVE`, `LOGISTICS_MANAGER`), Write (`SUPER_ADMIN`, `BUSINESS_ADMIN`, `SALES_EXECUTIVE`), Delete/Archive (`SUPER_ADMIN`, `BUSINESS_ADMIN`).
```http
GET /api/v1/customers?page=1&limit=20&search=madurai
GET /api/v1/customers/:id

POST /api/v1/customers
{
  "businessName": "Madurai Mini Mart",
  "contactPerson": "Meenakshi Iyer",
  "businessType": "Supermarket Chain",
  "email": "orders@maduraimart.example",
  "phone": "+91-98400-33445",
  "gstin": "33FGHIJ5678K1Z2",
  "creditLimit": 100000,
  "address": {
    "line1": "18 West Masi Street",
    "city": "Madurai",
    "state": "Tamil Nadu",
    "postalCode": "625001",
    "country": "India"
  }
}

PATCH /api/v1/customers/:id
{ "creditLimit": 150000 }

DELETE /api/v1/customers/:id
```

---

## 6. Products
Roles: Read (all org roles), Create/Update (`SUPER_ADMIN`, `BUSINESS_ADMIN`, `INVENTORY_MANAGER`).
Note: `PATCH /api/v1/products/:id` ignores `stockQuantity`; use Inventory routes to change stock levels.
```http
GET /api/v1/products?page=1&limit=20&category=Beverages&lowStock=true&search=coffee
GET /api/v1/products/:id

POST /api/v1/products
{
  "sku": "BEV-2041",
  "name": "Madras Filter Coffee (12 x 200g)",
  "brand": "Kaveri Roasters",
  "category": "Beverages",
  "purchasePrice": 1200,
  "sellingPrice": 1550,
  "gstPercent": 18,
  "stockQuantity": 100,
  "minStockLevel": 25,
  "unit": "Carton",
  "unitsPerCarton": 12,
  "hsnCode": "0901"
}

PATCH /api/v1/products/:id
{ "sellingPrice": 1600, "minStockLevel": 30 }
```

---

## 7. Suppliers (`SUPER_ADMIN`, `BUSINESS_ADMIN`, `INVENTORY_MANAGER`)
```http
GET /api/v1/suppliers?page=1&limit=20&search=roasters
GET /api/v1/suppliers/:id

POST /api/v1/suppliers
{
  "companyName": "Kaveri Coffee Roasters Pvt Ltd",
  "contactPerson": "Natarajan S.",
  "email": "supply@kaveri.example",
  "phone": "+91-422-220-3344",
  "suppliedCategories": ["Beverages"]
}

PATCH /api/v1/suppliers/:id
{ "paymentTerms": "Net 30" }
```

---

## 8. Inventory Ledger
Roles: Read summary/low-stock (`SUPER_ADMIN`, `BUSINESS_ADMIN`, `INVENTORY_MANAGER`, `SALES_EXECUTIVE`); Stock mutations & transactions (`SUPER_ADMIN`, `BUSINESS_ADMIN`, `INVENTORY_MANAGER`).
```http
GET /api/v1/inventory/summary
GET /api/v1/inventory/low-stock?page=1&limit=20
GET /api/v1/inventory/transactions?page=1&limit=20&type=STOCK_IN

POST /api/v1/inventory/stock-in
{ "productId": "<PRODUCT_ID>", "quantity": 50, "reason": "Supplier delivery GRN-101" }

POST /api/v1/inventory/stock-out
{ "productId": "<PRODUCT_ID>", "quantity": 5, "reason": "Store sampling" }

POST /api/v1/inventory/adjust
{ "productId": "<PRODUCT_ID>", "delta": -2, "reason": "Damaged during unloading" }
```
*(In `/adjust`, supply either `delta` OR `newQuantity`, never both. Negative resulting stock is rejected with `400`.)*

---

## 9. Sales Orders
Roles: Read (all org roles), Create & Confirm (`SUPER_ADMIN`, `BUSINESS_ADMIN`, `SALES_EXECUTIVE`), Status updates (all org roles with transition guards).
Prices and GST are always calculated on the backend from current product catalog records.
```http
GET /api/v1/orders?page=1&limit=20&status=CONFIRMED
GET /api/v1/orders/:id

POST /api/v1/orders
{
  "customerId": "<CUSTOMER_ID>",
  "asDraft": true,
  "notes": "Deliver to loading bay 2",
  "items": [
    { "productId": "<PRODUCT_ID>", "quantity": 10, "discountPercent": 5 }
  ]
}

POST /api/v1/orders/:id/confirm

PATCH /api/v1/orders/:id/status
{ "status": "CANCELLED", "cancellationReason": "Customer updated order volume" }
```

---

## 10. Invoices
Roles: Read/Print (`SUPER_ADMIN`, `BUSINESS_ADMIN`, `SALES_EXECUTIVE`), Record payment (`SUPER_ADMIN`, `BUSINESS_ADMIN`).
```http
GET /api/v1/invoices?page=1&limit=20&paymentStatus=UNPAID
GET /api/v1/invoices/:id
GET /api/v1/invoices/:id/print

PATCH /api/v1/invoices/:id/payment
{ "amount": 5000, "notes": "UPI reference #839201" }
```
Intra-state sales (seller state === customer state) split GST 50/50 into `cgstAmount` + `sgstAmount`; inter-state sales compute `igstAmount`.

---

## 11. Shipments & Delivery
Roles: Read (all org roles), Create / Status / Partner (`SUPER_ADMIN`, `BUSINESS_ADMIN`, `LOGISTICS_MANAGER`).
Statuses: `PENDING` → `PACKED` → `DISPATCHED` → `IN_TRANSIT` → `OUT_FOR_DELIVERY` → `DELIVERED` (or `CANCELLED` before transit).
```http
GET /api/v1/shipments?page=1&limit=20&status=IN_TRANSIT
GET /api/v1/shipments/:id

POST /api/v1/shipments
{
  "orderId": "<CONFIRMED_ORDER_ID>",
  "deliveryPartner": {
    "carrierName": "Southern Fleet Logistics",
    "driverName": "Karthik Sundaram",
    "driverPhone": "+91-98400-55667",
    "vehicleNumber": "TN-01-CD-4321"
  },
  "notes": "Fragile glass bottles on top rack"
}

PATCH /api/v1/shipments/:id/partner
{
  "deliveryPartner": {
    "carrierName": "Southern Fleet Logistics",
    "driverName": "Aravind Rajendran",
    "driverPhone": "+91-98400-99887",
    "vehicleNumber": "TN-09-EF-7890"
  }
}

PATCH /api/v1/shipments/:id/status
{ "status": "DISPATCHED", "note": "Left Guindy depot at 9:15 AM" }
```

---

## 12. Dashboard & Audit Logs
```http
GET /api/v1/dashboard
# All authenticated org roles; SUPER_ADMIN passes x-organization-id header

GET /api/v1/audit-logs?page=1&limit=20&entity=ORDER&action=ORDER_CONFIRMED
# SUPER_ADMIN and BUSINESS_ADMIN only
```
