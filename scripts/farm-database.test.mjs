import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

// Exercise the real SQL in memory. Only Supabase's auth identity and roles are simulated.
test('fresh database can add a friend, visit, water, collect rewards and roll back', async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      create role anon;
      create role authenticated;
      create schema auth;
      create table auth.users(id uuid primary key, is_anonymous boolean);
      create function auth.uid() returns uuid language sql stable as $$
        select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
      $$;
      grant usage on schema auth to authenticated;
    `);
    const root = new URL('../supabase/', import.meta.url);
    const files = (await readdir(new URL('migrations/', root))).filter(f => f.endsWith('.sql')).sort();
    const versions = files.map(f => f.split('_')[0]);
    assert.ok(files.length > 0);
    assert.equal(new Set(versions).size, files.length, 'Each migration needs its own version');
    for (const file of files) {
      await db.exec(await readFile(new URL('migrations/' + file, root), 'utf8'));
    }
    await db.exec(await readFile(new URL('tests/farm_social_smoke.sql', root), 'utf8'));
    const { rows } = await db.query(`
      select (select count(*) from auth.users) +
             (select count(*) from public.kuro_profiles) +
             (select count(*) from public.kuro_friendships) +
             (select count(*) from public.kuro_events) +
             (select count(*) from public.kuro_plots) +
             (select count(*) from public.kuro_rewards) as remaining
    `);
    assert.equal(Number(rows[0].remaining), 0);
  } finally {
    await db.close();
  }
});
