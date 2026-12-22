# UniOps Backend (`server/`)

Modular monolithic **Node.js + Express + MongoDB (Mongoose)** API for **UniOps – Unified Business Operations Platform** (multi-tenant FMCG wholesale & distribution management).

## Folder Structure
```text
server/
├── config/          # Zod-validated env.js and MongoDB connection db.js
├── controllers/     # Thin HTTP request/response handlers
├── docs/            # Postman-compatible API_EXAMPLES.md
├── middleware/      # JWT auth, RBAC, tenant scoping, Zod validation, rate limits, errors
├── models/          # 10 Mongoose schemas matching Compass collections
├── routes/          # Express /api/v1 REST routers
├── services/        # Business logic, GST math, atomic stock ledger, audit logs
├── tests/           # Built-in node:test unit & integration suites
├── utils/           # AppError, JWT, pagination, code generator, tx helper, constants
├── validators/      # Zod request schemas
├── app.js           # Express app configuration (CORS, Helmet, routes, error handlers)
├── server.js        # Entrypoint (connectDB + graceful shutdown)
├── .env.example     # Safe environment template
└── package.json
```

## Collections Used (`uniops` database)
1. `organizations`
2. `users`
3. `customers`
4. `products`
5. `suppliers`
6. `orders`
7. `invoices`
8. `inventorytransactions`
9. `shipments`
10. `auditlogs`

## Quick Start (Local MongoDB Community Server)

1. **Install dependencies**
   ```bash
   cd server
   npm install
   ```

2. **Create `server/.env`** (copy from `server/.env.example`)
   ```bash
   cp .env.example .env
   ```
   Update values inside `server/.env`:
   - `MONGODB_URI=mongodb://localhost:27017/uniops`
   - `JWT_SECRET=<generate a strong random 32+ character string>`  
     Example: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
   - `CLIENT_URL=http://localhost:5173,http://localhost:3000` (comma-separated to allow both Vite default port `5173` and AI Studio preview port `3000`).

3. **Run the backend**
   ```bash
   npm run dev     # watches files via node --watch server.js
   # or
   npm start       # production start
   ```

4. **Verify server health**
   ```bash
   curl http://localhost:5000/api/v1/health
   ```

5. **Connect the React frontend**
   In the project root `.env` (not `server/.env`):
   ```env
   VITE_API_BASE_URL=http://localhost:5000/api/v1
   ```
   Restart Vite after updating `.env`. Never put backend secrets (`MONGODB_URI`, `JWT_SECRET`) in the frontend `.env`.

## Running Automated Tests
```bash
cd server
npm test
```
- **Unit tests (`tests/validators.test.js`)** test password rules, Zod validators, pagination, regex escaping, doc codes, and JWT sign/verify without needing MongoDB.
- **Integration tests (`tests/api.integration.test.js`)** automatically connect to `mongodb://127.0.0.1:27017/uniops_test` (override via `TEST_MONGODB_URI`, which must end in `_test` for safety). They verify DB health, one-time Super Admin bootstrap, login, RBAC, tenant isolation, customer/product CRUD, inventory ledger protections, order confirmation + GST invoice generation + cancellation stock restoration, shipment lifecycle transitions, dashboard aggregations, and audit logs.
- If local MongoDB is not running, integration tests skip cleanly rather than failing or touching your `uniops` database.

## Transactions on Local Standalone MongoDB
Multi-document MongoDB transactions require a replica set or Atlas cluster. On a standard standalone local `mongod`, `supportsTransactions()` detects the deployment automatically and services fall back safely to atomic conditional `$inc` updates (`stockQuantity: { $gte: qty }`) with compensating rollbacks if a subsequent write fails.

## API Reference
See [`docs/API_EXAMPLES.md`](./docs/API_EXAMPLES.md) for Postman-compatible request payloads and role requirements across all 12 modules.
