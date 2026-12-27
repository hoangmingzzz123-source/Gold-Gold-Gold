-- Apply with a migration role, not with the read/write application role.
create table if not exists sv_orders (
  code bigint primary key,
  recovery_hash text unique not null,
  edition text not null check (edition='plus-v1'),
  amount int not null check (amount=19000),
  terms text not null,
  placed timestamptz not null default now(),
  status text not null default 'creating'
    check (status in ('creating','pending','paid','closed','revoked')),
  link_id text unique,
  checkout text,
  settled timestamptz,
  revoked timestamptz,
  check (status <> 'paid' or (link_id is not null and settled is not null))
);
create index if not exists sv_recent on sv_orders(placed);
create table if not exists sv_sessions (
  digest text primary key,
  code bigint not null references sv_orders(code) on delete cascade,
  expires timestamptz not null default now() + interval '30 days'
);
create index if not exists sv_expiry on sv_sessions(expires);
