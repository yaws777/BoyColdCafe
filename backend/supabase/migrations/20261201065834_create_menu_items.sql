create table public.menu_items (
  id bigint primary key generated always as identity,
  name text not null,
  price numeric(10, 2) not null check (price >= 0)
);

alter table public.menu_items enable row level security;

grant select on public.menu_items to anon, authenticated;

create policy "anyone can read menu items"
  on public.menu_items for select
  to anon, authenticated
  using (true);

insert into public.menu_items (name, price) values ('Iced Latte', 120);
