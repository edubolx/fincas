import { useState, type ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useDatos } from '../lib/store';
import { hoy as hoyF, sumarDias } from '../lib/engine';
import { leerNumero } from '../lib/format';

// ---------- íconos ----------
const P: Record<string, ReactNode> = {
  inicio: <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  inventario: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
  reportes: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  movimientos: <path d="M4 6h16M4 12h16M4 18h10" />,
  ajustes: <><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" /></>,
  atras: <path d="M15 5l-7 7 7 7" />,
};
export const Icono = ({ n, t = 24 }: { n: keyof typeof P | string; t?: number }) => (
  <svg width={t} height={t} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{P[n]}</svg>
);

const SECCIONES = [
  { to: '/', n: 'inicio', t: 'Inicio' },
  { to: '/inventario', n: 'inventario', t: 'Inventario' },
  { to: '/reportes', n: 'reportes', t: 'Reportes' },
  { to: '/movimientos', n: 'movimientos', t: 'Movimientos' },
  { to: '/ajustes', n: 'ajustes', t: 'Ajustes' },
];

export function Marco({ children }: { children: ReactNode }) {
  const { demo } = useDatos();
  const clase = ({ isActive }: { isActive: boolean }) => (isActive ? 'activo' : '');
  return (
    <div className="app">
      <nav className="menu" aria-label="Secciones">
        <p className="marca">Mis fincas</p>
        {SECCIONES.map((s) => (
          <NavLink key={s.to} to={s.to} end={s.to === '/'} className={clase}><Icono n={s.n} />{s.t}</NavLink>
        ))}
        {demo && <p className="pie">Modo demostración: los datos se guardan solo en este equipo.</p>}
      </nav>
      <main className="contenido">{children}</main>
      <nav className="barra-abajo" aria-label="Secciones">
        {SECCIONES.map((s) => (
          <NavLink key={s.to} to={s.to} end={s.to === '/'} className={clase}><Icono n={s.n} t={22} />{s.t}</NavLink>
        ))}
      </nav>
    </div>
  );
}

export function CabeceraForm({ titulo }: { titulo: string }) {
  return (
    <div className="cabecera-form">
      <Link to="/" className="volver" aria-label="Volver al inicio"><Icono n="atras" /></Link>
      <h1 className="titulo">{titulo}</h1>
    </div>
  );
}

export const Aviso = ({ texto, tipo = '' }: { texto: string | null; tipo?: '' | 'info' | 'ok' }) =>
  texto ? <p className={'aviso ' + tipo} role={tipo ? 'status' : 'alert'}>{texto}</p> : null;

/** número con botones − y + (también se puede escribir) */
export function Contador({ valor, cambiar, max, etiqueta }: { valor: number; cambiar: (n: number) => void; max?: number; etiqueta: string }) {
  const lim = (n: number) => Math.max(0, max === undefined ? n : Math.min(max, n));
  return (
    <div className="contador">
      <button type="button" aria-label={`Quitar uno en ${etiqueta}`} onClick={() => cambiar(lim(valor - 1))}>−</button>
      <input inputMode="numeric" aria-label={etiqueta} value={valor} onFocus={(e) => e.target.select()}
        onChange={(e) => cambiar(lim(Math.floor(leerNumero(e.target.value))))} />
      <button type="button" className="mas" aria-label={`Agregar uno en ${etiqueta}`} onClick={() => cambiar(lim(valor + 1))}>+</button>
    </div>
  );
}

/** campo de texto numérico que muestra lo escrito tal cual */
export function CampoNumero({ etiqueta, valor, cambiar, placeholder }: { etiqueta: string; valor: string; cambiar: (s: string) => void; placeholder?: string }) {
  return (
    <label className="campo">{etiqueta}
      <input inputMode="decimal" value={valor} placeholder={placeholder} onChange={(e) => cambiar(e.target.value)} />
    </label>
  );
}

/** kilos: se pueden escribir como promedio por cabeza o como total de báscula */
export type ModoKilos = 'prom' | 'total';
export function kilosTotales(modo: ModoKilos, valor: string, cabezas: number) {
  const v = leerNumero(valor);
  return modo === 'prom' ? v * cabezas : v;
}
export function CampoKilos({ modo, cambiarModo, valor, cambiar, cabezas }: {
  modo: ModoKilos; cambiarModo: (m: ModoKilos) => void; valor: string; cambiar: (s: string) => void; cabezas: number;
}) {
  const v = leerNumero(valor);
  const total = modo === 'prom' ? v * cabezas : v;
  const prom = cabezas > 0 ? total / cabezas : 0;
  const raro = v > 0 && cabezas > 0 && (prom < 60 || prom > 900);
  return (
    <div className="campo" style={{ gridColumn: '1 / -1' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <span>Kilos</span>
        <div className="periodos" role="group" aria-label="Cómo escribir los kilos" style={{ padding: 3 }}>
          <button type="button" className={modo === 'prom' ? 'activo' : ''} aria-pressed={modo === 'prom'} style={{ minHeight: 38, fontSize: 15 }} onClick={() => cambiarModo('prom')}>Por cabeza</button>
          <button type="button" className={modo === 'total' ? 'activo' : ''} aria-pressed={modo === 'total'} style={{ minHeight: 38, fontSize: 15 }} onClick={() => cambiarModo('total')}>Total</button>
        </div>
      </div>
      <input inputMode="decimal" value={valor} placeholder={modo === 'prom' ? 'kg por cabeza' : 'kg de todos'} aria-label={modo === 'prom' ? 'Kilos promedio por cabeza' : 'Kilos totales'} onChange={(e) => cambiar(e.target.value)} />
      {v > 0 && cabezas > 0 && (
        <span style={{ fontSize: 15, color: raro ? 'var(--rojo)' : 'var(--suave)', fontWeight: raro ? 600 : 400 }}>
          {modo === 'prom'
            ? `Total: ${Math.round(total).toLocaleString('es-CO')} kg`
            : `Promedio: ${Math.round(prom).toLocaleString('es-CO')} kg por cabeza`}
          {raro ? ` · revise: ${Math.round(prom)} kg por cabeza no parece correcto` : ''}
        </span>
      )}
    </div>
  );
}

export function CampoFecha({ valor, cambiar, etiqueta = 'Fecha' }: { valor: string; cambiar: (s: string) => void; etiqueta?: string }) {
  return (
    <label className="campo">{etiqueta}
      <input type="date" value={valor} max={hoyF()} onChange={(e) => cambiar(e.target.value)} />
    </label>
  );
}

/** botones grandes para elegir una rotación */
export function ElegirRotacion({ valor, cambiar, deshabilitar, titulo }: {
  valor: string | null; cambiar: (id: string) => void; deshabilitar?: (id: string) => boolean; titulo: string;
}) {
  const { fincasActivas, rotacionesDe, estadoHoy } = useDatos();
  return (
    <div className="tarjeta">
      <h2>{titulo}</h2>
      {fincasActivas.map((f) => (
        <div key={f.id} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <p className="etiqueta-seccion">{f.nombre}</p>
          <div className="opciones">
            {rotacionesDe(f.id).map((r) => {
              const e = estadoHoy.get(r.id);
              return (
                <button key={r.id} type="button" className={'opcion' + (valor === r.id ? ' on' : '')}
                  disabled={deshabilitar?.(r.id)} aria-pressed={valor === r.id} onClick={() => cambiar(r.id)}>
                  <span className="n">{r.nombre}</span>
                  <span className="m">{e?.cabezas ?? 0} cabezas{e?.cabezas ? ` · ${Math.round(e.pesoAct)} kg` : ''}</span>
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

// ---------- periodo ----------
export type Periodo = { clave: string; desde: string; hasta: string };
const inicioDe = (clave: string, h: string) => {
  const y = +h.slice(0, 4), m = +h.slice(5, 7);
  const pad = (n: number) => String(n).padStart(2, '0');
  if (clave === 'mes') return `${y}-${pad(m)}-01`;
  if (clave === 'trim') return `${y}-${pad(Math.floor((m - 1) / 3) * 3 + 1)}-01`;
  if (clave === 'sem') return `${y}-${m <= 6 ? '01' : '07'}-01`;
  if (clave === 'ano') return `${y}-01-01`;
  return sumarDias(h, -30);
};
const OPC = [
  { c: 'mes', t: 'Mes' }, { c: 'trim', t: 'Trimestre' }, { c: 'sem', t: 'Semestre' }, { c: 'ano', t: 'Año' }, { c: 'pers', t: 'Personalizado' },
];

export function usePeriodo(inicial = 'mes') {
  const h = hoyF();
  const [p, setP] = useState<Periodo>({ clave: inicial, desde: inicioDe(inicial, h), hasta: h });
  return [p, setP] as const;
}

export function SelectorPeriodo({ p, cambiar }: { p: Periodo; cambiar: (p: Periodo) => void }) {
  const h = hoyF();
  return (
    <div className="encabezado">
      <div className="periodos" role="group" aria-label="Periodo">
        {OPC.map((o) => (
          <button key={o.c} type="button" className={p.clave === o.c ? 'activo' : ''} aria-pressed={p.clave === o.c}
            onClick={() => cambiar(o.c === 'pers' ? { ...p, clave: 'pers' } : { clave: o.c, desde: inicioDe(o.c, h), hasta: h })}>
            {o.t}
          </button>
        ))}
      </div>
      <div className={'fechas' + (p.clave === 'pers' ? ' personal' : '')}>
        <label>Desde <input type="date" value={p.desde} onChange={(e) => e.target.value && cambiar({ ...p, clave: 'pers', desde: e.target.value })} /></label>
        <label>Hasta <input type="date" value={p.hasta} onChange={(e) => e.target.value && cambiar({ ...p, clave: 'pers', hasta: e.target.value })} /></label>
      </div>
    </div>
  );
}
