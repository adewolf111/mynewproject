/**
 * Metadata store.
 *
 * Deliberately a single JSON file guarded by a write queue: it keeps the app
 * dependency-free and inspectable while you learn. The public functions below
 * are the only contract the rest of the app depends on, so swapping this for
 * Postgres/Mongo later touches no other file.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { config, resolveStoredPath } from '../config/index.js';

const EMPTY = { files: [] };
let writeChain = Promise.resolve();

async function ensureDirs() {
  await Promise.all([
    fs.mkdir(config.paths.uploads, { recursive: true }),
    fs.mkdir(config.paths.outputs, { recursive: true }),
  ]);
}

async function readDb() {
  try {
    return JSON.parse(await fs.readFile(config.paths.db, 'utf8'));
  } catch {
    return structuredClone(EMPTY);
  }
}

/** Serialise writes so two concurrent uploads can't clobber each other. */
function writeDb(mutator) {
  writeChain = writeChain.then(async () => {
    await ensureDirs();
    const db = await readDb();
    const result = await mutator(db);
    await fs.writeFile(config.paths.db, JSON.stringify(db, null, 2));
    return result;
  });
  return writeChain;
}

export async function listFiles() {
  const db = await readDb();
  return [...db.files].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getFile(id) {
  const db = await readDb();
  return db.files.find((f) => f.id === id) || null;
}

/**
 * Register a file that already exists on disk.
 * @param {{storedName:string, originalName:string, mime:string, kind:string,
 *          bucket:'uploads'|'outputs', origin:string, sourceIds?:string[]}} meta
 */
export async function addFile(meta) {
  const now = new Date().toISOString();
  const bucket = meta.bucket || 'uploads';
  const stat = await fs.stat(path.join(config.paths[bucket], meta.storedName));

  const record = {
    id: meta.id || randomUUID(),
    originalName: meta.originalName,
    storedName: meta.storedName,
    ext: path.extname(meta.storedName).toLowerCase(),
    mime: meta.mime,
    kind: meta.kind,
    size: stat.size,
    bucket,
    origin: meta.origin || 'upload',
    sourceIds: meta.sourceIds || [],
    version: 1,
    createdAt: now,
    updatedAt: now,
  };

  return writeDb((db) => {
    db.files.push(record);
    return record;
  });
}

/** Patch a record and bump its version/timestamp. */
export async function updateFile(id, patch) {
  return writeDb(async (db) => {
    const record = db.files.find((f) => f.id === id);
    if (!record) return null;
    Object.assign(record, patch, {
      updatedAt: new Date().toISOString(),
      version: record.version + 1,
    });
    const stat = await fs.stat(resolveStoredPath(record)).catch(() => null);
    if (stat) record.size = stat.size;
    return record;
  });
}

export async function removeFile(id) {
  return writeDb(async (db) => {
    const i = db.files.findIndex((f) => f.id === id);
    if (i === -1) return null;
    const [record] = db.files.splice(i, 1);
    await fs.rm(resolveStoredPath(record), { force: true });
    return record;
  });
}

export { ensureDirs };
