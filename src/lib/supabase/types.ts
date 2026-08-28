// `supabase gen types typescript` needs a Docker-hosted postgres-meta
// container, which this sandbox can't pull (see report: Docker Hub CDN is
// blocked by the environment's egress policy). Generate this for real once
// a project has network access:
//   npx supabase gen types typescript --db-url <connection-string> > src/lib/supabase/types.ts
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Database = any;
