import mongoose from 'mongoose';
import { env } from './env.js';

const READY_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

let listenersRegistered = false;

function registerConnectionListeners() {
  if (listenersRegistered) return;
  listenersRegistered = true;

  mongoose.connection.on('connected', () => {
    const dbName = mongoose.connection.name || 'unknown';
    console.log(`[db] Connected to MongoDB database "${dbName}"`);
  });

  mongoose.connection.on('error', (err) => {
    console.error(`[db] MongoDB connection error: ${err.message}`);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[db] MongoDB disconnected');
  });
}

export async function connectDB() {
  registerConnectionListeners();

  mongoose.set('strictQuery', true);

  await mongoose.connect(env.mongodbUri, {
    autoIndex: !env.isProduction,
    serverSelectionTimeoutMS: 8000,
    socketTimeoutMS: 45000,
  });

  return mongoose.connection;
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
}

export function getDatabaseStatus() {
  const stateCode = mongoose.connection.readyState;
  return {
    state: READY_STATES[stateCode] || 'unknown',
    readyState: stateCode,
    database: mongoose.connection.name || null,
    host: mongoose.connection.host || null,
  };
}

/**
 * Checks whether the connected MongoDB deployment supports multi-document
 * transactions (replica set / sharded cluster). Standalone local mongod
 * instances return false so Phase 5/6 services can fall back safely to
 * atomic single-document updates with compensating rollback.
 */
export async function supportsTransactions() {
  if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
    return false;
  }
  try {
    const admin = mongoose.connection.db.admin();
    const info = await admin.command({ hello: 1 });
    return Boolean(info.setName || info.msg === 'isdbgrid');
  } catch {
    return false;
  }
}
