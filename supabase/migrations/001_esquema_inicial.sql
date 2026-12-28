-- =============================================================
-- App de inventario ganadero — esquema inicial (Supabase / Postgres)
-- Modelo: el inventario NO se guarda como saldo; se calcula
-- reproduciendo los movimientos en orden de fecha. Así se puede
-- consultar el inventario y su valor en cualquier fecha pasada.
-- =============================================================

-- ---------- Estructura de las fincas ----------
create table fincas (
  id          uuid primary key default gen_random_uuid(),
  nombre      text not null,
  activa      boolean not null default true,
  orden       int not null default 0,
  created_at  timestamptz not null default now()
);

create table rotaciones (
  id          uuid primary key default gen_random_uuid(),
  finca_id    uuid not null references fincas(id),
  nombre      text not null,              -- "Rotación 1", "La Loma", etc.
  activa      boolean not null default true, -- se desactiva, nunca se borra (conserva historia)
  orden       int not null default 0,
  created_at  timestamptz not null default now()
);

-- ---------- Parámetros que actualiza el usuario ----------
-- Precio de referencia por kilo en pie (historial: vale el último vigente a cada fecha)
create table precios_referencia (
  id          uuid primary key default gen_random_uuid(),
  fecha       date not null,
  precio_kg   numeric(12,2) not null check (precio_kg > 0),
  created_at  timestamptz not null default now()
);

-- Ganancia diaria esperada (kg/día) para calcular el "peso esperado"
create table ganancia_diaria (
  id          uuid primary key default gen_random_uuid(),
  fecha       date not null,              -- vigente desde
  kg_dia      numeric(6,3) not null check (kg_dia >= 0),
  created_at  timestamptz not null default now()
);

-- ---------- Movimientos ----------
create type tipo_movimiento as enum (
  'inventario_inicial', -- carga inicial por rotación
  'compra',             -- entra a una o varias rotaciones
  'venta',              -- sale de una o varias rotaciones (un "viaje")
  'traslado',           -- de una rotación a otra (misma u otra finca)
  'baja',               -- muerte, robo o consumo
  'pesaje'              -- actualiza el peso promedio de una rotación
);

create type motivo_baja as enum ('muerte', 'robo', 'consumo');

create table movimientos (
  id            uuid primary key default gen_random_uuid(),
  fecha         date not null,
  tipo          tipo_movimiento not null,
  contraparte   text,                     -- comprador o vendedor
  precio_kg     numeric(12,2),            -- compra/venta
  kilos_total   numeric(10,1),            -- compra/venta: kilos de báscula del viaje
  flete         numeric(12,2) default 0,
  comision      numeric(12,2) default 0,
  motivo        motivo_baja,              -- solo bajas
  notas         text,
  created_by    uuid references auth.users(id) default auth.uid(),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- Cada movimiento tiene una o varias líneas (orígenes/destinos)
--  compra / inventario_inicial: solo destino
--  venta / baja:                solo origen
--  traslado:                    origen y destino
--  pesaje:                      rotación en "origen", con peso_promedio
create table movimiento_lineas (
  id                  uuid primary key default gen_random_uuid(),
  movimiento_id       uuid not null references movimientos(id) on delete cascade,
  rotacion_origen_id  uuid references rotaciones(id),
  rotacion_destino_id uuid references rotaciones(id),
  cabezas             int not null check (cabezas >= 0),
  peso_promedio       numeric(7,1),       -- kg/cabeza: inventario inicial, pesaje,
                                          -- o nuevo promedio de los que quedan tras una venta
  check (rotacion_origen_id is not null or rotacion_destino_id is not null)
);

create index on movimientos (fecha);
create index on movimiento_lineas (movimiento_id);

-- Valor neto de compras/ventas (para reportes)
create view movimientos_valor with (security_invoker = true) as
select
  m.*,
  coalesce(m.kilos_total * m.precio_kg, 0)                          as valor_bruto,
  coalesce(m.kilos_total * m.precio_kg, 0)
    - coalesce(m.flete, 0) - coalesce(m.comision, 0)                as valor_neto_venta,
  coalesce(m.kilos_total * m.precio_kg, 0)
    + coalesce(m.flete, 0) + coalesce(m.comision, 0)                as costo_total_compra,
  (select sum(cabezas) from movimiento_lineas l where l.movimiento_id = m.id) as cabezas
from movimientos m;

-- ---------- Seguridad: solo los 2 usuarios autenticados ----------
alter table fincas              enable row level security;
alter table rotaciones          enable row level security;
alter table precios_referencia  enable row level security;
alter table ganancia_diaria     enable row level security;
alter table movimientos         enable row level security;
alter table movimiento_lineas   enable row level security;

do $$
declare t text;
begin
  foreach t in array array['fincas','rotaciones','precios_referencia',
                           'ganancia_diaria','movimientos','movimiento_lineas']
  loop
    execute format(
      'create policy "usuarios autenticados" on %I for all
         to authenticated using (true) with check (true);', t);
  end loop;
end $$;
-- El registro público se desactiva en Supabase Auth; las 2 cuentas se crean a mano.

-- =============================================================
-- Lógica de cálculo (vive en la app, src/lib/engine.ts):
-- Por cada rotación se reproduce la historia y se lleva:
--   cabezas, peso_actualizado, peso_esperado, fecha del último dato
--   · inventario_inicial / pesaje -> fija ambos pesos al valor medido
--   · compra -> entran con el promedio de la compra (kilos_total / cabezas)
--   · traslado -> el destino queda con el promedio ponderado
--   · venta -> salen cabezas; si se da peso_promedio, se ajusta lo que queda
--   · baja -> salen cabezas, el promedio no cambia
--   · peso_esperado suma kg_dia × días transcurridos; peso_actualizado no
-- Valor = cabezas × peso × precio de referencia vigente a la fecha
-- Utilidad(periodo) = ventas netas − compras totales
--                     + valor inventario fin − valor inventario inicio
-- =============================================================

-- ---------- Registrar un movimiento con sus líneas en una sola operación ----------
create or replace function crear_movimiento(mov jsonb, lineas jsonb)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare nuevo uuid;
begin
  insert into movimientos (fecha, tipo, contraparte, precio_kg, kilos_total, flete, comision, motivo, notas)
  values (
    (mov->>'fecha')::date,
    (mov->>'tipo')::tipo_movimiento,
    nullif(mov->>'contraparte', ''),
    (mov->>'precio_kg')::numeric,
    (mov->>'kilos_total')::numeric,
    coalesce((mov->>'flete')::numeric, 0),
    coalesce((mov->>'comision')::numeric, 0),
    (mov->>'motivo')::motivo_baja,
    nullif(mov->>'notas', '')
  )
  returning id into nuevo;

  insert into movimiento_lineas (movimiento_id, rotacion_origen_id, rotacion_destino_id, cabezas, peso_promedio)
  select nuevo,
         (l->>'rotacion_origen_id')::uuid,
         (l->>'rotacion_destino_id')::uuid,
         (l->>'cabezas')::int,
         (l->>'peso_promedio')::numeric
  from jsonb_array_elements(lineas) as l;

  return nuevo;
end $$;

grant execute on function crear_movimiento(jsonb, jsonb) to authenticated;

-- ---------- Datos iniciales ----------
with f as (
  insert into fincas (nombre, orden) values ('La Gloria', 0), ('La Fé', 1)
  returning id
)
insert into rotaciones (finca_id, nombre, orden)
select f.id, 'Rotación ' || n, n from f cross join generate_series(1, 4) as n;
