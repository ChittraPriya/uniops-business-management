import * as invoiceService from '../services/invoiceService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

export const listInvoices = asyncHandler(async (req, res) => {
  const { items, meta } = await invoiceService.listInvoices(
    req.query,
    req.tenantOrgId
  );
  return sendSuccess(res, {
    message: 'Invoices fetched.',
    data: items,
    meta,
  });
});

export const getInvoiceById = asyncHandler(async (req, res) => {
  const invoice = await invoiceService.getInvoiceById(
    req.params.id,
    req.tenantOrgId
  );
  return sendSuccess(res, {
    message: 'Invoice fetched.',
    data: invoice,
  });
});

export const getPrintableInvoice = asyncHandler(async (req, res) => {
  const printable = await invoiceService.getPrintableInvoice(
    req.params.id,
    req.tenantOrgId
  );
  return sendSuccess(res, {
    message: 'Printable invoice data fetched.',
    data: printable,
  });
});

export const recordPayment = asyncHandler(async (req, res) => {
  const invoice = await invoiceService.recordInvoicePayment(
    req.params.id,
    req.body,
    req.tenantOrgId,
    req.user,
    req.ip
  );
  return sendSuccess(res, {
    message: `Payment recorded. Invoice status is now ${invoice.paymentStatus}.`,
    data: invoice,
  });
});
