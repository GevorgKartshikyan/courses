-- ============================================================================
-- Bitrix24 CRM ՈՒՍՈՒՑՄԱՆ ՀԱՐԹԱԿ — Supabase Schema
-- Գործարկիր այս ամբողջ ֆայլը Supabase Dashboard → SQL Editor-ում։
-- ============================================================================

-- ---------- PROFILES (օգտատերերի լրացուցիչ տվյալներ) ----------
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text,
  email       text,
  phone       text,
  telegram    text,
  age         int,
  city        text,
  is_admin    boolean default false,
  created_at  timestamptz default now()
);

-- ---------- COURSE PROGRESS (մոդուլների ավարտվածություն) ----------
create table if not exists public.course_progress (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references auth.users(id) on delete cascade,
  module_id   text not null,
  completed   boolean default false,
  completed_at timestamptz,
  unique (user_id, module_id)
);

-- ---------- QUIZ RESULTS (յուրաքանչյուր մոդուլի quiz) ----------
create table if not exists public.quiz_results (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references auth.users(id) on delete cascade,
  module_id   text not null,
  score_pct   int not null,
  answers     jsonb,
  created_at  timestamptz default now(),
  unique (user_id, module_id)
);

-- ---------- PRACTICE ANSWERS (Module 9 + final-ի բաց պատասխաններ) ----------
create table if not exists public.practice_answers (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references auth.users(id) on delete cascade,
  kind        text not null,            -- 'mini' | 'final'
  answer_text text,
  answers     jsonb,                    -- final-ի դեպքում՝ 3 պատասխանի զանգված
  admin_score int,                      -- ADMIN-ը ձեռքով է լրացնում
  admin_feedback text,                  -- ADMIN-ի feedback
  created_at  timestamptz default now(),
  unique (user_id, kind)
);

-- ---------- FINAL RESULTS (եզրափակիչ թեստ) ----------
create table if not exists public.final_results (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid references auth.users(id) on delete cascade unique,
  theory_pct    int,
  logic_pct     int,
  practical_pct int,                    -- ADMIN-ի գնահատումից հետո (սկզբում null)
  final_pct     int,                    -- հաշվարկվում է admin-ի գնահատումից հետո
  theory_answers jsonb,
  logic_answers  jsonb,
  practical_answers jsonb,
  duration_sec  int,
  status        text default 'pending', -- 'pending' | 'graded'
  created_at    timestamptz default now()
);

-- ---------- ADMIN NOTES / DECISIONS (թեկնածուի որոշում) ----------
create table if not exists public.admin_decisions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references auth.users(id) on delete cascade unique,
  decision    text,                     -- 'rejected' | 'maybe' | 'internship'
  note        text,
  updated_at  timestamptz default now()
);

-- ============================================================================
-- ROW LEVEL SECURITY
-- ============================================================================
alter table public.profiles         enable row level security;
alter table public.course_progress  enable row level security;
alter table public.quiz_results      enable row level security;
alter table public.practice_answers  enable row level security;
alter table public.final_results     enable row level security;
alter table public.admin_decisions   enable row level security;

-- helper: ստուգում է՝ ընթացիկ user-ը admin է, թե ոչ
create or replace function public.is_admin()
returns boolean language sql security definer stable as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false);
$$;

-- ---------- PROFILES policies ----------
drop policy if exists "own profile read"  on public.profiles;
drop policy if exists "own profile write" on public.profiles;
drop policy if exists "admin profile read" on public.profiles;

create policy "own profile read"  on public.profiles for select using (auth.uid() = id);
create policy "own profile write" on public.profiles for all    using (auth.uid() = id) with check (auth.uid() = id);
create policy "admin profile read" on public.profiles for select using (public.is_admin());

-- ---------- generic owner policies (progress, quizzes, practice, final) ----------
do $$
declare tbl text;
begin
  foreach tbl in array array['course_progress','quiz_results','practice_answers','final_results']
  loop
    execute format('drop policy if exists "owner all %1$s" on public.%1$s;', tbl);
    execute format('drop policy if exists "admin read %1$s" on public.%1$s;', tbl);
    execute format('create policy "owner all %1$s" on public.%1$s for all using (auth.uid() = user_id) with check (auth.uid() = user_id);', tbl);
    execute format('create policy "admin read %1$s" on public.%1$s for select using (public.is_admin());', tbl);
  end loop;
end $$;

-- admin-ը պետք է կարողանա UPDATE անել practice/final-ի գնահատականները
drop policy if exists "admin grade practice" on public.practice_answers;
create policy "admin grade practice" on public.practice_answers for update using (public.is_admin());

drop policy if exists "admin grade final" on public.final_results;
create policy "admin grade final" on public.final_results for update using (public.is_admin());

-- ---------- ADMIN DECISIONS ----------
drop policy if exists "owner read decision" on public.admin_decisions;
drop policy if exists "admin all decision"  on public.admin_decisions;
create policy "owner read decision" on public.admin_decisions for select using (auth.uid() = user_id);
create policy "admin all decision"  on public.admin_decisions for all    using (public.is_admin()) with check (public.is_admin());

-- ============================================================================
-- TRIGGER: նոր auth user → ստեղծել profile (is_admin ճիշտ դրվում է email-ով)
-- ============================================================================
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, email, full_name, phone, telegram, age, city, is_admin)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.raw_user_meta_data->>'phone', ''),
    coalesce(new.raw_user_meta_data->>'telegram', ''),
    nullif(new.raw_user_meta_data->>'age','')::int,
    coalesce(new.raw_user_meta_data->>'city', ''),
    -- ⬇️ փոխիր այս email-ը քո admin email-ով (նույնը՝ .env.local-ում)
    (new.email = 'admin@b24training.am')
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
