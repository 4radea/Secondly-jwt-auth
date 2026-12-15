/**
 * Menjalankan server PostgreSQL lokal (binari Postgres asli) tanpa perlu
 * instalasi sistem/administrator. Data disimpan permanen di .localdb/pgdata.
 *
 * Jalankan: npm run db:start   (Ctrl+C untuk menghentikan server)
 */
import EmbeddedPostgres from 'embedded-postgres';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const DATABASE_DIR = join(import.meta.dirname, '..', '.localdb', 'pgdata');
const PORT = Number(process.env.PGPORT ?? 5432);
const USER = 'postgres';
const PASSWORD = 'postgres';
const DATABASE = 'secondly';

const pg = new EmbeddedPostgres({
  databaseDir: DATABASE_DIR,
  port: PORT,
  user: USER,
  password: PASSWORD,
  persistent: true,
  autoRehydrateSymlinks: true,
  onLog: () => {},
  onError: (error) => console.error('[postgres]', error),
});

async function main() {
  const sudahAda = existsSync(join(DATABASE_DIR, 'PG_VERSION'));

  if (!sudahAda) {
    console.log(`[db] Membuat cluster PostgreSQL baru di ${DATABASE_DIR} ...`);
    await pg.initialise();
  }

  await pg.start();
  console.log(`[db] PostgreSQL berjalan di port ${PORT}`);

  try {
    await pg.createDatabase(DATABASE);
    console.log(`[db] Database "${DATABASE}" dibuat.`);
  } catch {
    console.log(`[db] Database "${DATABASE}" sudah ada.`);
  }

  console.log(
    `[db] DATABASE_URL="postgresql://${USER}:${PASSWORD}@localhost:${PORT}/${DATABASE}?schema=public"`,
  );
  console.log('[db] Tekan Ctrl+C untuk menghentikan server PostgreSQL.');

  const matikan = async () => {
    console.log('\n[db] Menghentikan PostgreSQL ...');
    await pg.stop();
    process.exit(0);
  };
  process.on('SIGINT', matikan);
  process.on('SIGTERM', matikan);

  // Jaga proses tetap hidup selama server database dipakai
  setInterval(() => {}, 1 << 30);
}

main().catch(async (error) => {
  console.error('[db] Gagal menjalankan PostgreSQL:', error);
  try {
    await pg.stop();
  } catch {
    // server memang belum berjalan
  }
  process.exit(1);
});
