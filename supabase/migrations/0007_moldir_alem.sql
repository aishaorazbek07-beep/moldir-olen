-- ============================================================================
--  Мөлдір әлем: три проекта с заявками и обнуление голосов.
--
--  Прогоняется целиком в Supabase → SQL Editor. Повторный запуск безопасен.
-- ============================================================================

-- --- Заявки ------------------------------------------------------------------
-- project: olen (Мөлдір өлең), oqushy (Мөлдір өлең · оқушылар), auen (Мөлдір әуен)
-- status:  new      — заявка с подписью отправлена, оплаты ещё нет
--          claimed  — человек сообщил, что оплатил (ФИО и номер плательщика)
--          paid     — оплата найдена в выписке
--          rejected — оплаты нет или заявка отклонена
create table if not exists applications (
  id            bigserial primary key,
  project       text        not null check (project in ('olen', 'oqushy', 'auen')),
  region        text        not null,
  full_name     text        not null,
  phone         text        not null,
  bio           text        not null,
  works         text        not null default '',
  links         jsonb       not null default '[]'::jsonb,
  signature     text        not null,
  contract_text text        not null default '',
  amount        integer     not null check (amount >= 0),
  payer_name    text        not null default '',
  payer_phone   text        not null default '',
  status        text        not null default 'new'
                  check (status in ('new', 'claimed', 'paid', 'rejected')),
  token         text        not null,
  ip            text,
  created_at    timestamptz not null default now(),
  claimed_at    timestamptz,
  reviewed_at   timestamptz
);

-- Анкета из раздела 1 договора (у взрослых и у школьников разная) и подпись родителя.
alter table applications add column if not exists details          jsonb not null default '{}'::jsonb;
alter table applications add column if not exists parent_signature text  not null default '';

create index if not exists applications_project_idx on applications (project, status, created_at desc);
create index if not exists applications_ip_idx      on applications (ip, created_at desc);

-- Фотографии отдельно: список заявок в админке не должен тянуть мегабайты картинок.
create table if not exists application_photos (
  id             bigserial primary key,
  application_id bigint      not null references applications (id) on delete cascade,
  position       smallint    not null,
  mime           text        not null,
  data           text        not null,
  unique (application_id, position)
);

alter table applications       enable row level security;
alter table application_photos enable row level security;

-- --- Настройки проектов ------------------------------------------------------
insert into settings (key, value) values
  ('price_olen',    '50000'),
  ('price_oqushy',  '25000'),
  ('price_auen',    '50000'),
  ('pay_url_olen',  ''),
  ('pay_url_oqushy',''),
  ('pay_url_auen',  ''),
  ('open_olen',     'true'),
  ('open_oqushy',   'true'),
  ('open_auen',     'true'),
  ('contract_olen',   ''),
  ('contract_oqushy', ''),
  ('contract_auen',   ''),
  ('votes_since',   ''),
  ('pay_card',      '')
on conflict (key) do nothing;

-- --- Обнуление голосов -------------------------------------------------------
-- Голоса не удаляются: счётчик считает только то, что пришло после этой отметки.
-- Старые заявки остаются в базе, и обнуление можно отменить, очистив значение.
update settings set value = to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'), updated_at = now()
where key = 'votes_since';
