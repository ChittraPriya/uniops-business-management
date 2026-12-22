import mongoose from 'mongoose';
import { supportsTransactions } from '../config/db.js';

/**
 * Executes `work(session)` inside a MongoDB multi-document transaction when
 * the deployment supports transactions (replica set / sharded cluster).
 * On standalone local MongoDB servers, calls `work(null)` so callers use
 * conditional atomic updates and explicit compensating rollback logic.
 */
export async function runWithOptionalTransaction(work) {
  const canTransact = await supportsTransactions();
  if (!canTransact) {
    return work(null, false);
  }

  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session, true);
    });
    return result;
  } finally {
    await session.endSession();
  }
}
