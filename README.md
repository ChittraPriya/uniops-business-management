# UniOps – Business Management Platform

UniOps is a MERN-stack, multi-tenant business management platform designed to manage business operations through a centralized application.

It brings together customer management, product management, inventory, sales orders, invoicing, and delivery operations with role-based access control and organization-level data isolation.

**Repository:** https://github.com/ChittraPriya/uniops-business-management

## Project Overview

UniOps is designed to support multiple organizations while ensuring that users can access only the data and operations permitted by their roles and organization context.

### Key Features

- **Role-Based Access Control (RBAC):** Restricts backend operations according to user roles.
- **Multi-Tenant Architecture:** Supports organization-level data isolation.
- **Customer Management:** Manage customer information and related business records.
- **Product Management:** Manage product catalogue information.
- **Inventory Management:** Track inventory-related operations.
- **Sales Order Management:** Manage orders and order status transitions.
- **Invoicing:** Support invoice-related business operations.
- **Delivery Management:** Support logistics and delivery workflows.
- **REST API:** Provides backend endpoints for frontend integration.
- **Security:** Includes authentication, request validation, security headers, and API rate limiting.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite |
| Styling | Tailwind CSS 4 |
| Routing | React Router |
| Data Visualization | Recharts |
| HTTP Client | Axios |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcryptjs |
| Validation | Zod |
| Security | Helmet, CORS, Express Rate Limit |
| Testing | Node.js Test Runner |

## Application Architecture

The application follows a frontend/backend architecture.

```text
UniOps
│
├── Frontend
│   ├── React
│   ├── TypeScript
│   ├── Vite
│   ├── Tailwind CSS
│   └── Axios
│
├── Backend
│   ├── Node.js
│   ├── Express.js
│   ├── Routes
│   ├── Controllers
│   ├── Middleware
│   ├── Services
│   └── Validators
│
└── Database
    └── MongoDB
        └── Mongoose Models
```

## User Roles

The application implements role-based access control for its business workflows.

The intended role groups include:

- Super Admin
- Business Admin
- Sales Executive
- Inventory / Operations
- Logistics

Access to protected backend operations is controlled by authorization rules and organization context.

## Project Structure

```text
uniops-business-management/
│
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── tests/
│   ├── validators/
│   ├── .env.example
│   ├── app.js
│   ├── server.js
│   └── package.json
│
├── src/
│   └── Frontend application source
│
├── public/
├── .env.example
├── package.json
└── README.md
```

## Getting Started

### Prerequisites

Install the following before running the project:

- Node.js 18.18 or later
- npm
- MongoDB Community Server or MongoDB Atlas
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/ChittraPriya/uniops-business-management.git

cd uniops-business-management
```

### 2. Install Frontend Dependencies

```bash
npm install
```

### 3. Configure Frontend Environment

Create a `.env.local` file in the project root.

```env
VITE_API_BASE_URL=http://localhost:5000/api/v1
```

### 4. Install Backend Dependencies

```bash
cd server
npm install
```

### 5. Configure Backend Environment

Create a `.env` file inside the `server` directory.

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/uniops
JWT_SECRET=replace_with_a_secure_random_secret
CLIENT_URL=http://localhost:3000
```

Use your own secure JWT secret. Do not commit environment files or production credentials to GitHub.

For MongoDB Atlas, replace the local MongoDB URI with your own connection string.

### 6. Start the Backend

From the `server` directory:

```bash
npm run dev
```

The backend runs at:

```text
http://localhost:5000
```

Health check:

```text
http://localhost:5000/api/v1/health
```

### 7. Start the Frontend

Open another terminal in the project root:

```bash
npm run dev
```

The frontend runs at:

```text
http://localhost:3000
```

## Backend API

The backend uses a versioned REST API prefix:

```text
/api/v1
```

The health endpoint is:

```text
GET /api/v1/health
```

Protected endpoints use authentication and authorization middleware. Organization-scoped requests may require the `x-organization-id` header.

For detailed endpoint information, refer to the backend route files in `server/routes/`.

## Testing

Backend tests use the Node.js built-in test runner.

From the `server` directory:

```bash
npm test
```

Integration tests require a properly configured isolated test database. Follow the explicit test database authorization requirements in the test setup before running them.

Do not use a production database for integration tests.

## Frontend Build

From the project root:

```bash
npm run build
```

To run the frontend TypeScript check:

```bash
npm run lint
```

## Development Focus

The development work includes:

1. Backend role-based authorization.
2. Organization-level tenant isolation.
3. Order status transition permissions.
4. Integration-test database safety.
5. Order and inventory integrity improvements.

Some integrity-related improvements may still be under development. Refer to the current repository implementation and test results for the latest verified status.

## Learning Outcomes

This project provides practical experience with:

- Full-stack MERN application development.
- REST API development using Express.js.
- MongoDB database integration.
- JWT-based authentication and authorization.
- Multi-tenant application architecture.
- Backend security and validation.
- Integration testing and debugging.
- AI-assisted development and code review.

## Application Screenshots

### Login
![Login](screenshots/01-login.png)

### Super Admin Dashboard
![Super Admin Dashboard](screenshots/02-super-admin-dashboard.png)

### Business Admin Dashboard
![Business Admin Dashboard](screenshots/03-business-admin.png)

### Inventory Management
![Inventory Management](screenshots/04-inventory-management.png)

### Sales Management
![Sales Executive](screenshots/05-sales-executive.png)

### Logistics Dashboard
![Logistics](screenshots/06-logistics-manager.png)

## Author

**Chittra Priya K**

Full Stack Developer | MERN Stack

- GitHub: https://github.com/ChittraPriya
- Portfolio: https://chittrapriya.netlify.app
- LinkedIn: https://www.linkedin.com/in/chittra-priya-k-136b77134/

---

*UniOps – Unified Business Operations Platform.*
