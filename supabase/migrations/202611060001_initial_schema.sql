create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  role text not null default 'pending' check (role in ('admin', 'pending')),
  created_at timestamptz not null default now()
);

create table if not exists public.excavators (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  registration_number text,
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now()
);

create table if not exists public.daily_expenses (
  id uuid primary key default gen_random_uuid(),
  excavator_id uuid references public.excavators(id) on delete restrict,
  entry_type text not null default 'expense' check (entry_type in ('expense', 'received')),
  expense_date date not null,
  operator_bata numeric(12,2) not null default 0 check (operator_bata >= 0),
  helper_bata numeric(12,2) not null default 0 check (helper_bata >= 0),
  labour_charges numeric(12,2) not null default 0 check (labour_charges >= 0),
  diesel_quantity numeric(12,2) not null default 0 check (diesel_quantity >= 0),
  diesel_price numeric(12,2) not null default 0 check (diesel_price >= 0),
  diesel_amount numeric(14,2) not null default 0 check (diesel_amount >= 0),
  received_money numeric(14,2) not null default 0 check (received_money >= 0),
  received_source text,
  working_hours numeric(12,2) not null default 0 check (working_hours >= 0),
  work_location text,
  remarks text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.additional_expenses (
  id uuid primary key default gen_random_uuid(),
  daily_expense_id uuid not null references public.daily_expenses(id) on delete cascade,
  description text not null,
  amount numeric(12,2) not null check (amount >= 0),
  remarks text,
  created_at timestamptz not null default now()
);

create index if not exists daily_expenses_date_idx on public.daily_expenses(expense_date desc);
create index if not exists daily_expenses_excavator_date_idx on public.daily_expenses(excavator_id, expense_date desc);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'); $$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

alter table public.profiles enable row level security;
alter table public.excavators enable row level security;
alter table public.daily_expenses enable row level security;
alter table public.additional_expenses enable row level security;

create policy "Admins can read own profile" on public.profiles for select to authenticated using (id = auth.uid() and public.is_admin());
create policy "Admins can read excavators" on public.excavators for select to authenticated using (public.is_admin());
create policy "Admins can update excavators" on public.excavators for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins can read daily expenses" on public.daily_expenses for select to authenticated using (public.is_admin());
create policy "Admins can insert daily expenses" on public.daily_expenses for insert to authenticated with check (public.is_admin());
create policy "Admins can update daily expenses" on public.daily_expenses for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins can delete daily expenses" on public.daily_expenses for delete to authenticated using (public.is_admin());
create policy "Admins can read additional expenses" on public.additional_expenses for select to authenticated using (public.is_admin());
create policy "Admins can insert additional expenses" on public.additional_expenses for insert to authenticated with check (public.is_admin());
create policy "Admins can update additional expenses" on public.additional_expenses for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins can delete additional expenses" on public.additional_expenses for delete to authenticated using (public.is_admin());

grant select, update on public.excavators to authenticated;
grant select, insert, update, delete on public.daily_expenses to authenticated;
grant select, insert, update, delete on public.additional_expenses to authenticated;
grant select on public.profiles to authenticated;

create or replace function public.save_daily_expense(p_expense jsonb)
returns uuid language plpgsql security invoker set search_path = public
as $$
declare expense_id uuid; additional_item jsonb;
begin
  if not public.is_admin() then raise exception 'Administrator access required'; end if;
  if nullif(p_expense->>'id', '') is not null then
    expense_id := (p_expense->>'id')::uuid;
    update public.daily_expenses set
      excavator_id = nullif(p_expense->>'excavator_id', '')::uuid,
      entry_type = coalesce(nullif(p_expense->>'entry_type', ''), 'expense'),
      expense_date = (p_expense->>'expense_date')::date,
      operator_bata = coalesce(nullif(p_expense->>'operator_bata', '')::numeric, 0),
      helper_bata = coalesce(nullif(p_expense->>'helper_bata', '')::numeric, 0),
      labour_charges = coalesce(nullif(p_expense->>'labour_charges', '')::numeric, 0),
      diesel_quantity = coalesce(nullif(p_expense->>'diesel_quantity', '')::numeric, 0),
      diesel_price = coalesce(nullif(p_expense->>'diesel_price', '')::numeric, 0),
      diesel_amount = coalesce(nullif(p_expense->>'diesel_amount', '')::numeric, 0),
      received_money = coalesce(nullif(p_expense->>'received_money', '')::numeric, 0),
      received_source = nullif(p_expense->>'received_source', ''),
      working_hours = coalesce(nullif(p_expense->>'working_hours', '')::numeric, 0),
      work_location = nullif(p_expense->>'work_location', ''), remarks = nullif(p_expense->>'remarks', ''), updated_at = now()
    where id = expense_id;
    if not found then raise exception 'Expense record not found'; end if;
    delete from public.additional_expenses where daily_expense_id = expense_id;
  else
    insert into public.daily_expenses (excavator_id, entry_type, expense_date, operator_bata, helper_bata, labour_charges, diesel_quantity, diesel_price, diesel_amount, received_money, received_source, working_hours, work_location, remarks)
    values (
      nullif(p_expense->>'excavator_id', '')::uuid,
      coalesce(nullif(p_expense->>'entry_type', ''), 'expense'),
      (p_expense->>'expense_date')::date,
      coalesce(nullif(p_expense->>'operator_bata', '')::numeric, 0), coalesce(nullif(p_expense->>'helper_bata', '')::numeric, 0),
      coalesce(nullif(p_expense->>'labour_charges', '')::numeric, 0), coalesce(nullif(p_expense->>'diesel_quantity', '')::numeric, 0),
      coalesce(nullif(p_expense->>'diesel_price', '')::numeric, 0),
      coalesce(nullif(p_expense->>'diesel_amount', '')::numeric, 0),
      coalesce(nullif(p_expense->>'received_money', '')::numeric, 0),
      nullif(p_expense->>'received_source', ''),
      coalesce(nullif(p_expense->>'working_hours', '')::numeric, 0),
      nullif(p_expense->>'work_location', ''), nullif(p_expense->>'remarks', '')
    ) returning id into expense_id;
  end if;
  for additional_item in select * from jsonb_array_elements(coalesce(p_expense->'additional_expenses', '[]'::jsonb)) loop
    if nullif(additional_item->>'description', '') is not null and coalesce(nullif(additional_item->>'amount', '')::numeric, 0) > 0 then
      insert into public.additional_expenses (daily_expense_id, description, amount, remarks)
      values (expense_id, additional_item->>'description', (additional_item->>'amount')::numeric, nullif(additional_item->>'remarks', ''));
    end if;
  end loop;
  return expense_id;
end;
$$;

grant execute on function public.save_daily_expense(jsonb) to authenticated;

insert into public.excavators (name, registration_number) values
  ('Excavator 1', null), ('Excavator 2', null), ('Excavator 3', null);

-- After creating the admin user in Supabase Auth, promote the account explicitly:
-- insert into public.profiles (id, email, role)
-- select id, email, 'admin' from auth.users where email = 'admin@example.com'
-- on conflict (id) do update set role = 'admin', email = excluded.email;