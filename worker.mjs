import { createHandler, initializeDatabase } from './core.mjs';
import { Buffer } from 'node:buffer';
import { assets } from './worker-assets.mjs';

// Security headers
const security = {
  'Permissions-Policy': 'geolocation=(self)',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'same-origin',
  'X-Frame-Options': 'DENY',
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow',
  'Content-Security-Policy':
    "default-src 'self'; img-src 'self' data: blob:; style-src 'self'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"
};

const respond = (message, status, headers = {}) =>
  new Response(message, {
    status,
    headers: {
      ...security,
      'Content-Type': 'text/plain; charset=utf-8',
      ...headers
    }
  });

// Public website access — no DEMO_ACCESS_KEY required
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Public frontend access
    if (!url.pathname.startsWith('/api/')) {
      if (
        request.method !== 'GET' &&
        request.method !== 'HEAD'
      ) {
        return respond('Method not allowed', 405);
      }

      const asset = assets[url.pathname];

      if (!asset) {
        return respond('Not found', 404);
      }

      return new Response(
        request.method === 'HEAD' ? null : asset.body,
        {
          headers: {
            ...security,
            'Content-Type': asset.type
          }
        }
      );
    }

    // Forward API requests with existing session cookies
    return env.DEMO_STORE
      .get(
        env.DEMO_STORE.idFromName('oorderit-showcase-v1')
      )
      .fetch(request);
  }
};

// Native Request/Response adapter
export async function handleFetch(request, options) {
  const url = new URL(request.url);
  const headers = Object.fromEntries(request.headers);

  headers.host = url.host;

  const req = {
    url: url.pathname + url.search,
    method: request.method,
    headers,
    secure: url.protocol === 'https:',

    async *[Symbol.asyncIterator]() {
      if (!request.body) return;

      const reader = request.body.getReader();

      try {
        while (true) {
          const { done, value } = await reader.read();

          if (done) break;

          yield value;
        }
      } finally {
        await reader.cancel().catch(() => {});
        reader.releaseLock();
      }
    }
  };

  let status = 200;
  let responseBody = null;

  const out = new Headers(security);

  const res = {
    setHeader(k, v) {
      out.delete(k);

      for (const item of Array.isArray(v) ? v : [v]) {
        out.append(k, String(item));
      }
    },

    writeHead(s, h = {}) {
      status = s;

      for (const [k, v] of Object.entries(h)) {
        this.setHeader(k, v);
      }
    },

    end(v) {
      responseBody = v ?? null;
    }
  };

  await createHandler({
    ...options,
    publicUrl: url.origin,
    hostedDemo: true
  })(req, res);

  return new Response(responseBody, {
    status,
    headers: out
  });
}

// Durable Object database configuration
const CHUNK = 200_000;
const MAX_BYTES = 24 * 1024 * 1024;

// Existing SQLite-backed persistent storage
export class DemoStore {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
    this.tail = Promise.resolve();

    ctx.storage.sql.exec(
      'CREATE TABLE IF NOT EXISTS snapshot (seq INTEGER PRIMARY KEY, chunk BLOB NOT NULL)'
    );
  }

  fetch(request) {
    const task = this.tail.then(() => this.run(request));

    this.tail = task.then(
      () => {},
      () => {}
    );

    return task;
  }

  async run(request) {
    try {
      const sql = this.ctx.storage.sql;

      const rows = [
        ...sql.exec(
          'SELECT chunk FROM snapshot ORDER BY seq'
        )
      ];

      const db = rows.length
        ? JSON.parse(
            Buffer.concat(
              rows.map(r => Buffer.from(r.chunk))
            ).toString('utf8')
          )
        : initializeDatabase();

      let dirty = !rows.length;

      const response = await handleFetch(request, {
        db,

        save: () => {
          dirty = true;
        },

        readAsset: p => assets[p]?.body
      });

      if (dirty) {
        const data = Buffer.from(JSON.stringify(db));

        if (data.length > MAX_BYTES) {
          return respond(
            JSON.stringify({
              error: 'Demo storage is full. Use smaller food images or a fresh demo deployment.'
            }),
            507,
            { 'Content-Type': 'application/json' }
          );
        }

        this.ctx.storage.transactionSync(() => {
          sql.exec('DELETE FROM snapshot');

          for (let i = 0; i < data.length; i += CHUNK) {
            sql.exec(
              'INSERT INTO snapshot (seq,chunk) VALUES (?,?)',
              i / CHUNK,
              new Uint8Array(
                data.subarray(i, i + CHUNK)
              ).buffer
            );
          }
        });
      }

      return response;

    } catch (e) {
      console.error('Demo request failed', e?.message);

      return respond(
        JSON.stringify({
          error: 'Demo storage unavailable. Please retry.'
        }),
        503,
        { 'Content-Type': 'application/json' }
      );
    }
  }
}