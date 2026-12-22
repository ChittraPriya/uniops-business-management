import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { after, before, describe, it } from 'node:test';

// Always point integration tests at a dedicated *_test database
const TEST_URI =
  process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/uniops_test';

process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = TEST_URI;
process.env.CLIENT_URL = 'http://localhost:5173';

const { default: app } = await import('../app.js');
const { connectDB, disconnectDB } = await import('../config/db.js');

const API_BASE = '/api/v1';

let server;
let baseUrl;
let dbAvailable = false;

const state = {
  superToken: null,
  orgA: null,
  orgB: null,
  adminAToken: null,
  adminBToken: null,
  salesAToken: null,
  inventoryAToken: null,
  logisticsAToken: null,
  customerA: null,
  productA: null,
  orderA: null,
  cancelOrder: null,
  invoiceA: null,
  shipmentA: null,
};

async function api(path, { method = 'GET', token, body, headers = {} } = {}) {
  const reqHeaders = {
    'Content-Type': 'application/json',
    ...headers,
  };
  if (token) reqHeaders.Authorization = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}${API_BASE}${path}`, {
    method,
    headers: reqHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const payload = await res.json().catch(() => ({}));
  return { status: res.status, payload };
}

before(async () => {
  try {
    await connectDB();
    const dbName = mongoose.connection.name;
    if (!dbName.endsWith('_test')) {
      throw new Error(
        `Refusing to run integration tests on non-test database "${dbName}". Use a URI ending with _test.`
      );
    }
    await mongoose.connection.db.dropDatabase();
    dbAvailable = true;

    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;
  } catch (err) {
    console.warn(
      `[integration-test] Skipping live MongoDB tests (MongoDB not reachable at ${TEST_URI}): ${err.message}`
    );
  }
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  if (dbAvailable && mongoose.connection.name.endsWith('_test')) {
    await mongoose.connection.db.dropDatabase();
  }
  await disconnectDB();
});

function requireDb(t) {
  if (!dbAvailable) {
    t.skip('Local MongoDB test instance is not running');
    return false;
  }
  return true;
}

describe('UniOps Backend Integration Tests', () => {
  it('connects to MongoDB and responds healthy on GET /api/v1/health', async (t) => {
    if (!requireDb(t)) return;
    const { status, payload } = await api('/health');
    assert.equal(status, 200);
    assert.equal(payload.success, true);
    assert.equal(payload.data.database.readyState, 1);
  });

  it('bootstraps SUPER_ADMIN once, locks duplicate setup, and validates auth flow', async (t) => {
    if (!requireDb(t)) return;

    const setup = await api('/auth/setup', {
      method: 'POST',
      body: {
        name: 'Platform Admin',
        email: 'superadmin@uniops.test',
        password: 'TestPassword1!',
      },
    });
    assert.equal(setup.status, 201);
    assert.equal(setup.payload.data.user.role, 'SUPER_ADMIN');
    assert.equal(setup.payload.data.user.passwordHash, undefined);
    state.superToken = setup.payload.data.token;

    const secondSetup = await api('/auth/setup', {
      method: 'POST',
      body: {
        name: 'Intruder',
        email: 'intruder@uniops.test',
        password: 'TestPassword1!',
      },
    });
    assert.equal(secondSetup.status, 403);

    const badLogin = await api('/auth/login', {
      method: 'POST',
      body: {
        email: 'superadmin@uniops.test',
        password: 'WrongPassword1!',
      },
    });
    assert.equal(badLogin.status, 401);

    const goodLogin = await api('/auth/login', {
      method: 'POST',
      body: {
        email: 'superadmin@uniops.test',
        password: 'TestPassword1!',
      },
    });
    assert.equal(goodLogin.status, 200);
    assert.ok(goodLogin.payload.data.token);

    const me = await api('/auth/me', { token: state.superToken });
    assert.equal(me.status, 200);
    assert.equal(me.payload.data.email, 'superadmin@uniops.test');

    const logout = await api('/auth/logout', {
      method: 'POST',
      token: state.superToken,
    });
    assert.equal(logout.status, 200);
  });

  it('creates two isolated organizations and role-specific users', async (t) => {
    if (!requireDb(t)) return;

    const orgARes = await api('/organizations', {
      method: 'POST',
      token: state.superToken,
      body: {
        name: 'Chennai Fresh Wholesale',
        code: 'CFW',
        currency: 'INR',
        address: { city: 'Chennai', state: 'Tamil Nadu', country: 'India' },
      },
    });
    assert.equal(orgARes.status, 201);
    assert.equal(orgARes.payload.data.currency, 'INR');
    state.orgA = orgARes.payload.data;

    const orgBRes = await api('/organizations', {
      method: 'POST',
      token: state.superToken,
      body: {
        name: 'Coimbatore Retail Supply',
        code: 'CRS',
        currency: 'INR',
        address: { city: 'Coimbatore', state: 'Tamil Nadu', country: 'India' },
      },
    });
    assert.equal(orgBRes.status, 201);
    state.orgB = orgBRes.payload.data;

    const registerAndLogin = async (name, email, role, organizationId) => {
      const reg = await api('/auth/register', {
        method: 'POST',
        token: state.superToken,
        body: {
          name,
          email,
          password: 'TestPassword1!',
          role,
          organizationId,
        },
      });
      assert.equal(reg.status, 201, `Failed registering ${email}`);
      const login = await api('/auth/login', {
        method: 'POST',
        body: { email, password: 'TestPassword1!' },
      });
      assert.equal(login.status, 200);
      return login.payload.data.token;
    };

    state.adminAToken = await registerAndLogin(
      'Priya Subramanian',
      'admin.a@uniops.test',
      'BUSINESS_ADMIN',
      state.orgA._id
    );
    state.adminBToken = await registerAndLogin(
      'Ramesh Velu',
      'admin.b@uniops.test',
      'BUSINESS_ADMIN',
      state.orgB._id
    );
    state.salesAToken = await registerAndLogin(
      'Divya Natarajan',
      'sales.a@uniops.test',
      'SALES_EXECUTIVE',
      state.orgA._id
    );
    state.inventoryAToken = await registerAndLogin(
      'Senthil Kumar',
      'inv.a@uniops.test',
      'INVENTORY_MANAGER',
      state.orgA._id
    );
    state.logisticsAToken = await registerAndLogin(
      'Karthik Sundaram',
      'log.a@uniops.test',
      'LOGISTICS_MANAGER',
      state.orgA._id
    );
  });

  it('performs Customer CRUD and enforces RBAC & tenant isolation', async (t) => {
    if (!requireDb(t)) return;

    const created = await api('/customers', {
      method: 'POST',
      token: state.salesAToken,
      body: {
        businessName: 'Madurai Mini Mart',
        contactPerson: 'Meenakshi Iyer',
        phone: '+91-98400-11223',
        creditLimit: 50000,
        address: { city: 'Madurai', state: 'Tamil Nadu', country: 'India' },
      },
    });
    assert.equal(created.status, 201);
    state.customerA = created.payload.data;

    // Cross-tenant read must fail
    const crossRead = await api(`/customers/${state.customerA._id}`, {
      token: state.adminBToken,
    });
    assert.equal(crossRead.status, 404);

    // Search works within owning tenant
    const search = await api('/customers?search=Madurai', {
      token: state.adminAToken,
    });
    assert.equal(search.status, 200);
    assert.equal(search.payload.data.length, 1);

    // Update customer
    const updated = await api(`/customers/${state.customerA._id}`, {
      method: 'PATCH',
      token: state.salesAToken,
      body: { creditLimit: 75000 },
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.payload.data.creditLimit, 75000);

    // RBAC: Logistics manager cannot delete customer
    const forbiddenDelete = await api(`/customers/${state.customerA._id}`, {
      method: 'DELETE',
      token: state.logisticsAToken,
    });
    assert.equal(forbiddenDelete.status, 403);

    // RBAC: Business admin cannot list all platform orgs
    const forbiddenOrgs = await api('/organizations', {
      token: state.adminAToken,
    });
    assert.equal(forbiddenOrgs.status, 403);

    // Create & archive a disposable customer via DELETE
    const temp = await api('/customers', {
      method: 'POST',
      token: state.adminAToken,
      body: {
        businessName: 'Temp Retail Shop',
        phone: '+91-98400-00001',
      },
    });
    assert.equal(temp.status, 201);
    const archived = await api(`/customers/${temp.payload.data._id}`, {
      method: 'DELETE',
      token: state.adminAToken,
    });
    assert.equal(archived.status, 200);
  });

  it('performs Product CRUD and enforces Inventory ledger protections', async (t) => {
    if (!requireDb(t)) return;

    // RBAC: Sales executive cannot create product
    const forbiddenProduct = await api('/products', {
      method: 'POST',
      token: state.salesAToken,
      body: {
        sku: 'UNAUTHORIZED-1',
        name: 'Blocked Product',
        category: 'Beverages',
        purchasePrice: 100,
        sellingPrice: 150,
      },
    });
    assert.equal(forbiddenProduct.status, 403);

    const created = await api('/products', {
      method: 'POST',
      token: state.inventoryAToken,
      body: {
        sku: 'BEV-TN-01',
        name: 'Madras Filter Coffee (12 x 200g)',
        category: 'Beverages',
        purchasePrice: 400,
        sellingPrice: 500,
        gstPercent: 18,
        stockQuantity: 20,
        minStockLevel: 10,
      },
    });
    assert.equal(created.status, 201);
    state.productA = created.payload.data;

    // PATCH cannot bypass ledger to alter stockQuantity
    const patch = await api(`/products/${state.productA._id}`, {
      method: 'PATCH',
      token: state.inventoryAToken,
      body: { sellingPrice: 600, stockQuantity: 999 },
    });
    assert.equal(patch.status, 200);
    assert.equal(patch.payload.data.sellingPrice, 600);
    assert.equal(patch.payload.data.stockQuantity, 20);

    // Stock in (+30 => 50)
    const stockIn = await api('/inventory/stock-in', {
      method: 'POST',
      token: state.inventoryAToken,
      body: { productId: state.productA._id, quantity: 30, reason: 'Initial truck load' },
    });
    assert.equal(stockIn.status, 201);
    assert.equal(stockIn.payload.data.product.stockQuantity, 50);

    // Stock out exceeding available stock must fail (prevent negative stock)
    const negativeStock = await api('/inventory/stock-out', {
      method: 'POST',
      token: state.inventoryAToken,
      body: { productId: state.productA._id, quantity: 999, reason: 'Should fail' },
    });
    assert.equal(negativeStock.status, 400);

    // Stock adjustment (-5 => 45)
    const adjust = await api('/inventory/adjust', {
      method: 'POST',
      token: state.inventoryAToken,
      body: { productId: state.productA._id, delta: -5, reason: 'Damaged cartons' },
    });
    assert.equal(adjust.status, 201);
    assert.equal(adjust.payload.data.product.stockQuantity, 45);

    const txns = await api('/inventory/transactions', {
      token: state.inventoryAToken,
    });
    assert.equal(txns.status, 200);
    assert.ok(txns.payload.data.length >= 2);
  });

  it('confirms sales order, deducts stock, generates GST invoice, records payment, and handles cancellation', async (t) => {
    if (!requireDb(t)) return;

    const draft = await api('/orders', {
      method: 'POST',
      token: state.salesAToken,
      body: {
        customerId: state.customerA._id,
        asDraft: true,
        items: [
          {
            productId: state.productA._id,
            quantity: 10,
            discountPercent: 0,
            unitPrice: 1, // ignored by server
          },
        ],
      },
    });
    assert.equal(draft.status, 201);
    state.orderA = draft.payload.data;
    // 10 * 600 = 6000 subtotal + 18% GST (1080) = 7080
    assert.equal(state.orderA.subtotal, 6000);
    assert.equal(state.orderA.gstTotal, 1080);
    assert.equal(state.orderA.grandTotal, 7080);

    const confirmed = await api(`/orders/${state.orderA._id}/confirm`, {
      method: 'POST',
      token: state.salesAToken,
    });
    assert.equal(confirmed.status, 200);
    assert.equal(confirmed.payload.data.order.status, 'CONFIRMED');
    assert.ok(confirmed.payload.data.invoice.invoiceNumber);
    state.invoiceA = confirmed.payload.data.invoice;

    // Stock deducted from 45 -> 35
    const productAfter = await api(`/products/${state.productA._id}`, {
      token: state.inventoryAToken,
    });
    assert.equal(productAfter.payload.data.stockQuantity, 35);

    // Printable invoice includes intra-state CGST + SGST split (540 + 540)
    const printable = await api(`/invoices/${state.invoiceA._id}/print`, {
      token: state.salesAToken,
    });
    assert.equal(printable.status, 200);
    assert.equal(printable.payload.data.invoice.cgstAmount, 540);
    assert.equal(printable.payload.data.invoice.sgstAmount, 540);
    assert.equal(printable.payload.data.invoice.igstAmount, 0);

    // Cross-tenant invoice access blocked
    const crossInvoice = await api(`/invoices/${state.invoiceA._id}`, {
      token: state.adminBToken,
    });
    assert.equal(crossInvoice.status, 404);

    // Record partial then final payment
    const pay1 = await api(`/invoices/${state.invoiceA._id}/payment`, {
      method: 'PATCH',
      token: state.adminAToken,
      body: { amount: 2080, notes: 'NEFT advance' },
    });
    assert.equal(pay1.status, 200);
    assert.equal(pay1.payload.data.paymentStatus, 'PARTIALLY_PAID');

    const pay2 = await api(`/invoices/${state.invoiceA._id}/payment`, {
      method: 'PATCH',
      token: state.adminAToken,
      body: { amount: 5000, notes: 'Final UPI settlement' },
    });
    assert.equal(pay2.status, 200);
    assert.equal(pay2.payload.data.paymentStatus, 'PAID');

    // Second order confirmed and cancelled => restores stock
    const order2 = await api('/orders', {
      method: 'POST',
      token: state.salesAToken,
      body: {
        customerId: state.customerA._id,
        asDraft: true,
        items: [{ productId: state.productA._id, quantity: 5 }],
      },
    });
    state.cancelOrder = order2.payload.data;
    await api(`/orders/${state.cancelOrder._id}/confirm`, {
      method: 'POST',
      token: state.salesAToken,
    });
    const cancelled = await api(`/orders/${state.cancelOrder._id}/status`, {
      method: 'PATCH',
      token: state.adminAToken,
      body: { status: 'CANCELLED', cancellationReason: 'Customer changed qty' },
    });
    assert.equal(cancelled.status, 200);

    const productRestored = await api(`/products/${state.productA._id}`, {
      token: state.inventoryAToken,
    });
    assert.equal(productRestored.payload.data.stockQuantity, 35);
  });

  it('creates shipment, updates partner, advances delivery statuses, and verifies dashboard & audit logs', async (t) => {
    if (!requireDb(t)) return;

    const createdShipment = await api('/shipments', {
      method: 'POST',
      token: state.logisticsAToken,
      body: {
        orderId: state.orderA._id,
        deliveryPartner: {
          carrierName: 'Southern Fleet Logistics',
          driverName: 'Karthik Sundaram',
          driverPhone: '+91-98400-55667',
          vehicleNumber: 'TN-01-CD-4321',
        },
      },
    });
    assert.equal(createdShipment.status, 201);
    assert.match(createdShipment.payload.data.trackingNumber, /^TRK-/);
    state.shipmentA = createdShipment.payload.data;

    // Update partner using wrapped payload
    const updatedPartner = await api(`/shipments/${state.shipmentA._id}/partner`, {
      method: 'PATCH',
      token: state.logisticsAToken,
      body: {
        deliveryPartner: {
          carrierName: 'Southern Fleet Logistics',
          driverName: 'Aravind Rajendran',
          driverPhone: '+91-98400-99887',
          vehicleNumber: 'TN-09-EF-7890',
        },
      },
    });
    assert.equal(updatedPartner.status, 200);
    assert.equal(updatedPartner.payload.data.deliveryPartner.driverName, 'Aravind Rajendran');

    // Invalid jump PENDING -> OUT_FOR_DELIVERY rejected
    const badJump = await api(`/shipments/${state.shipmentA._id}/status`, {
      method: 'PATCH',
      token: state.logisticsAToken,
      body: { status: 'OUT_FOR_DELIVERY' },
    });
    assert.equal(badJump.status, 400);

    // Valid lifecycle progression
    for (const nextStatus of ['PACKED', 'DISPATCHED', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED']) {
      const step = await api(`/shipments/${state.shipmentA._id}/status`, {
        method: 'PATCH',
        token: state.logisticsAToken,
        body: { status: nextStatus, note: `Reached ${nextStatus}` },
      });
      assert.equal(step.status, 200, `Failed advancing shipment to ${nextStatus}`);
    }

    // Linked order should now be DELIVERED
    const deliveredOrder = await api(`/orders/${state.orderA._id}`, {
      token: state.salesAToken,
    });
    assert.equal(deliveredOrder.payload.data.status, 'DELIVERED');

    // Dashboard metrics for Org A using SUPER_ADMIN x-organization-id header (tests ObjectId normalization)
    const dashboard = await api('/dashboard', {
      token: state.superToken,
      headers: { 'x-organization-id': state.orgA._id },
    });
    assert.equal(dashboard.status, 200);
    assert.equal(dashboard.payload.data.totalSales, 7080);
    assert.equal(dashboard.payload.data.totalOrders, 2);
    assert.equal(dashboard.payload.data.totalCustomers, 1);
    assert.equal(dashboard.payload.data.totalProducts, 1);
    assert.equal(dashboard.payload.data.salesChartData.length, 14);

    // RBAC: Inventory manager cannot read audit logs
    const forbiddenLogs = await api('/audit-logs', {
      token: state.inventoryAToken,
    });
    assert.equal(forbiddenLogs.status, 403);

    // Admin can read tenant audit logs
    const logs = await api('/audit-logs', {
      token: state.adminAToken,
    });
    assert.equal(logs.status, 200);
    assert.ok(logs.payload.data.length >= 5);
  });
});
