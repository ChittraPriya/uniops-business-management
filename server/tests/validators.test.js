import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

// Provide safe test defaults before importing modules that validate env.js
process.env.NODE_ENV = 'test';
process.env.MONGODB_URI ||= 'mongodb://127.0.0.1:27017/uniops_test';
process.env.CLIENT_URL ||= 'http://localhost:5173';

const { generateDocCode } = await import('../utils/codeGenerator.js');
const { buildPaginationMeta, escapeRegex, parsePagination } = await import(
  '../utils/pagination.js'
);
const { signAccessToken, verifyAccessToken } = await import('../utils/jwt.js');
const { passwordSchema, loginSchema } = await import(
  '../validators/authValidators.js'
);
const { createProductSchema } = await import(
  '../validators/productValidators.js'
);
const { stockAdjustSchema } = await import(
  '../validators/inventoryValidators.js'
);
const { stockOutSchema } = await import('../validators/inventoryValidators.js');
const { createOrderSchema } = await import('../validators/orderValidators.js');
const { updateDeliveryPartnerSchema } = await import(
  '../validators/shipmentValidators.js'
);
const { recordPaymentSchema } = await import(
  '../validators/invoiceValidators.js'
);

describe('Utility unit tests', () => {
  it('generateDocCode produces prefixed uppercase hex tokens', () => {
    const code = generateDocCode('inv', 3);
    assert.match(code, /^INV-[A-F0-9]{6}$/);
  });

  it('parsePagination clamps page/limit and computes skip', () => {
    assert.deepEqual(parsePagination({ page: '-2', limit: '999' }), {
      page: 1,
      limit: 100,
      skip: 0,
    });
    assert.deepEqual(parsePagination({ page: '3', limit: '15' }), {
      page: 3,
      limit: 15,
      skip: 30,
    });
  });

  it('buildPaginationMeta calculates page flags accurately', () => {
    const meta = buildPaginationMeta({ page: 2, limit: 10, total: 25 });
    assert.equal(meta.totalPages, 3);
    assert.equal(meta.hasNextPage, true);
    assert.equal(meta.hasPrevPage, true);
  });

  it('escapeRegex escapes regex metacharacters safely', () => {
    assert.equal(escapeRegex('a+b*(c)?'), 'a\\+b\\*\\(c\\)\\?');
  });

  it('JWT helper signs and verifies claims cleanly', () => {
    const token = signAccessToken({
      _id: '507f1f77bcf86cd799439011',
      role: 'BUSINESS_ADMIN',
      organizationId: '507f1f77bcf86cd799439012',
    });
    const decoded = verifyAccessToken(token);
    assert.equal(decoded.sub, '507f1f77bcf86cd799439011');
    assert.equal(decoded.role, 'BUSINESS_ADMIN');
    assert.equal(decoded.organizationId, '507f1f77bcf86cd799439012');
    assert.equal(decoded.iss, 'uniops-api');
  });
});

describe('Zod validator unit tests', () => {
  it('enforces strong password rules', () => {
    assert.equal(passwordSchema.safeParse('weak').success, false);
    assert.equal(passwordSchema.safeParse('AllLower1!').success, true);
    assert.equal(passwordSchema.safeParse('NoSpecial123').success, false);
    assert.equal(passwordSchema.safeParse('NoNumber!Ab').success, false);
  });

  it('normalizes login email to lowercase', () => {
    const res = loginSchema.body.parse({
      email: '  Priya.S@UniOps.Example ',
      password: 'SecretValue1!',
    });
    assert.equal(res.email, 'priya.s@uniops.example');
  });

  it('blocks unsafe non-http(s) product imageUrl schemes', () => {
    const bad = createProductSchema.body.safeParse({
      sku: 'bev-01',
      name: 'Filter Coffee Pack',
      category: 'Beverages',
      purchasePrice: 120,
      sellingPrice: 180,
      imageUrl: 'javascript:alert(1)',
    });
    assert.equal(bad.success, false);

    const good = createProductSchema.body.safeParse({
      sku: 'bev-01',
      name: 'Filter Coffee Pack',
      category: 'Beverages',
      purchasePrice: 120,
      sellingPrice: 180,
      imageUrl: 'https://cdn.example.com/coffee.jpg',
    });
    assert.equal(good.success, true);
    assert.equal(good.data.sku, 'BEV-01');
  });

  it('requires either newQuantity or delta for stock adjustments', () => {
    const base = {
      productId: '507f1f77bcf86cd799439011',
      reason: 'Cycle count',
    };
    assert.equal(stockAdjustSchema.body.safeParse(base).success, false);
    assert.equal(
      stockAdjustSchema.body.safeParse({ ...base, newQuantity: 10, delta: 2 })
        .success,
      false
    );
    assert.equal(
      stockAdjustSchema.body.safeParse({ ...base, newQuantity: 10 }).success,
      true
    );
    assert.equal(
      stockAdjustSchema.body.safeParse({ ...base, delta: -3 }).success,
      true
    );
  });

  it('requires a non-empty reason for manual stock-out', () => {
    const base = {
      productId: '507f1f77bcf86cd799439011',
      quantity: 2,
    };
    assert.equal(stockOutSchema.body.safeParse(base).success, false);
    assert.equal(stockOutSchema.body.safeParse({ ...base, reason: ' ' }).success, false);
    assert.equal(stockOutSchema.body.safeParse({ ...base, reason: 'Damaged stock' }).success, true);
  });

  it('validates order creation, delivery partner wrapper, and payment amount', () => {
    assert.equal(
      createOrderSchema.body.safeParse({
        customerId: '507f1f77bcf86cd799439011',
        items: [{ productId: '507f1f77bcf86cd799439012', quantity: 5 }],
      }).success,
      true
    );
    assert.equal(
      updateDeliveryPartnerSchema.body.safeParse({
        deliveryPartner: { driverName: 'Karthik Sundaram', vehicleNumber: 'TN-01-AB-1234' },
      }).success,
      true
    );
    assert.equal(
      recordPaymentSchema.body.safeParse({ amount: 0, idempotencyKey: 'payment-test-001' }).success,
      false
    );
    assert.equal(
      recordPaymentSchema.body.safeParse({ amount: 500, idempotencyKey: 'payment-test-001' }).success,
      true
    );
  });
});
