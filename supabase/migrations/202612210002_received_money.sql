alter table public.daily_expenses
  alter column excavator_id drop not null;

alter table public.daily_expenses
  add column if not exists entry_type text not null default 'expense'
  constraint daily_expenses_entry_type_check check (entry_type in ('expense', 'received'));

alter table public.daily_expenses
  add column if not exists working_hours numeric(12,2) not null default 0
  constraint daily_expenses_working_hours_nonnegative check (working_hours >= 0);

alter table public.daily_expenses
  drop column if exists diesel_supplier,
  drop column if exists starting_hour,
  drop column if exists ending_hour;

alter table public.daily_expenses
  drop column if exists diesel_amount;

alter table public.daily_expenses
  add column diesel_amount numeric(14,2) not null default 0
  constraint daily_expenses_diesel_amount_nonnegative check (diesel_amount >= 0);

alter table public.daily_expenses
  add column if not exists received_source text;

alter table public.daily_expenses
  add column if not exists received_money numeric(14,2) not null default 0
  constraint daily_expenses_received_money_nonnegative check (received_money >= 0);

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
      work_location = nullif(p_expense->>'work_location', ''),
      remarks = nullif(p_expense->>'remarks', ''),
      updated_at = now()
    where id = expense_id;
    if not found then raise exception 'Expense record not found'; end if;
    delete from public.additional_expenses where daily_expense_id = expense_id;
  else
    insert into public.daily_expenses (
      excavator_id, entry_type, expense_date, operator_bata, helper_bata, labour_charges,
      diesel_quantity, diesel_price, diesel_amount, received_money, received_source, working_hours, work_location, remarks
    ) values (
      nullif(p_expense->>'excavator_id', '')::uuid,
      coalesce(nullif(p_expense->>'entry_type', ''), 'expense'),
      (p_expense->>'expense_date')::date,
      coalesce(nullif(p_expense->>'operator_bata', '')::numeric, 0),
      coalesce(nullif(p_expense->>'helper_bata', '')::numeric, 0),
      coalesce(nullif(p_expense->>'labour_charges', '')::numeric, 0),
      coalesce(nullif(p_expense->>'diesel_quantity', '')::numeric, 0),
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
