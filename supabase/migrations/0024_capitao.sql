-- 0024: campos de uso exclusivo da associação (especificação 4.2): capitão e observações da comissão.
-- Só a comissão vê e mexe, no perfil do atleta. O atleta não vê.
alter table public.athletes
  add column if not exists is_captain boolean not null default false,
  add column if not exists staff_notes text check (staff_notes is null or char_length(staff_notes) <= 2000);
