// Motor de inventario: reproduce los movimientos en orden y calcula,
// para cada rotación, cabezas, peso actualizado (último dato de báscula)
// y peso esperado (último dato + ganancia diaria × días).
import type { Datos, Ganancia, Movimiento, NuevoMovimiento } from './types';

export type EstadoRotacion = {
  cabezas: number;
  pesoAct: number; // kg/cabeza
  pesoEsp: number; // kg/cabeza
  fecha: string;   // hasta dónde está calculado el peso esperado
};
export type Estado = Map<string, EstadoRotacion>;
export type ErrorMov = { movimientoId: string; fecha: string; mensaje: string };

// ---------- fechas ----------
const DIA = 86_400_000;
export const aMs = (f: string) => Date.UTC(+f.slice(0, 4), +f.slice(5, 7) - 1, +f.slice(8, 10));
export const deMs = (ms: number) => new Date(ms).toISOString().slice(0, 10);
export const dias = (a: string, b: string) => Math.round((aMs(b) - aMs(a)) / DIA);
export const sumarDias = (f: string, n: number) => deMs(aMs(f) + n * DIA);
export const hoy = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// ---------- parámetros vigentes ----------
export function vigente<T extends { fecha: string }>(lista: T[], fecha: string): T | null {
  let mejor: T | null = null;
  for (const x of lista) if (x.fecha <= fecha && (!mejor || x.fecha >= mejor.fecha)) mejor = x;
  return mejor;
}
export const precioEn = (d: Datos, fecha: string) => vigente(d.precios, fecha)?.precio_kg ?? 0;

/** kilos ganados por cabeza entre dos fechas, respetando cambios de ganancia diaria */
export function gananciaEntre(ganancias: Ganancia[], desde: string, hasta: string): number {
  if (hasta <= desde) return 0;
  const cambios = ganancias.filter((g) => g.fecha > desde && g.fecha < hasta).map((g) => g.fecha).sort();
  let total = 0;
  let tramo = desde;
  for (const c of [...cambios, hasta]) {
    const kg = vigente(ganancias, tramo)?.kg_dia ?? 0;
    total += kg * dias(tramo, c);
    tramo = c;
  }
  return total;
}

// ---------- reproducción ----------
const ordenar = (movs: Movimiento[]) =>
  [...movs].sort((a, b) => (a.fecha === b.fecha ? a.created_at.localeCompare(b.created_at) : a.fecha.localeCompare(b.fecha)));

function avanzar(e: EstadoRotacion, fecha: string, g: Ganancia[]) {
  if (fecha > e.fecha) {
    if (e.cabezas > 0) e.pesoEsp += gananciaEntre(g, e.fecha, fecha);
    e.fecha = fecha;
  }
}

function entrar(e: EstadoRotacion, cabezas: number, pAct: number, pEsp: number) {
  const total = e.cabezas + cabezas;
  if (total <= 0) return;
  e.pesoAct = (e.cabezas * e.pesoAct + cabezas * pAct) / total;
  e.pesoEsp = (e.cabezas * e.pesoEsp + cabezas * pEsp) / total;
  e.cabezas = total;
}

export type Resultado = { estado: Estado; errores: ErrorMov[] };

/** Estado de todas las rotaciones al final del día `fecha` (incluye los movimientos de ese día). */
export function estadoEn(d: Datos, fecha: string, movs: Movimiento[] = d.movimientos): Resultado {
  const estado: Estado = new Map();
  const errores: ErrorMov[] = [];
  const get = (id: string, f: string) => {
    let e = estado.get(id);
    if (!e) { e = { cabezas: 0, pesoAct: 0, pesoEsp: 0, fecha: f }; estado.set(id, e); }
    avanzar(e, f, d.ganancias);
    return e;
  };
  const sacar = (m: Movimiento, id: string, n: number) => {
    const e = get(id, m.fecha);
    if (n > e.cabezas) {
      errores.push({ movimientoId: m.id, fecha: m.fecha, mensaje: `Se sacan ${n} cabezas de ${nombreRot(d, id)} pero solo hay ${e.cabezas}` });
      n = e.cabezas;
    }
    e.cabezas -= n;
    if (e.cabezas === 0) { e.pesoAct = 0; e.pesoEsp = 0; }
    return e;
  };

  for (const m of ordenar(movs)) {
    if (m.fecha > fecha) break;
    switch (m.tipo) {
      case 'inventario_inicial':
        for (const l of m.lineas) {
          if (!l.rotacion_destino_id || l.cabezas <= 0) continue;
          const p = l.peso_promedio ?? 0;
          entrar(get(l.rotacion_destino_id, m.fecha), l.cabezas, p, p);
        }
        break;
      case 'compra': {
        const cab = m.lineas.reduce((s, l) => s + l.cabezas, 0);
        const prom = cab > 0 && m.kilos_total ? m.kilos_total / cab : 0;
        for (const l of m.lineas) {
          if (!l.rotacion_destino_id || l.cabezas <= 0) continue;
          const p = l.peso_promedio ?? prom;
          entrar(get(l.rotacion_destino_id, m.fecha), l.cabezas, p, p);
        }
        break;
      }
      case 'venta':
        for (const l of m.lineas) {
          if (!l.rotacion_origen_id) continue;
          const e = sacar(m, l.rotacion_origen_id, l.cabezas);
          if (l.peso_promedio && e.cabezas > 0) { e.pesoAct = l.peso_promedio; e.pesoEsp = l.peso_promedio; }
        }
        break;
      case 'baja':
        for (const l of m.lineas) if (l.rotacion_origen_id) sacar(m, l.rotacion_origen_id, l.cabezas);
        break;
      case 'traslado':
        for (const l of m.lineas) {
          if (!l.rotacion_origen_id || !l.rotacion_destino_id) continue;
          const o = get(l.rotacion_origen_id, m.fecha);
          const pAct = o.pesoAct, pEsp = o.pesoEsp;
          const antes = o.cabezas;
          sacar(m, l.rotacion_origen_id, l.cabezas);
          entrar(get(l.rotacion_destino_id, m.fecha), Math.min(l.cabezas, antes), pAct, pEsp);
        }
        break;
      case 'pesaje':
        for (const l of m.lineas) {
          const id = l.rotacion_origen_id ?? l.rotacion_destino_id;
          if (!id || !l.peso_promedio) continue;
          const e = get(id, m.fecha);
          e.pesoAct = l.peso_promedio;
          e.pesoEsp = l.peso_promedio;
        }
        break;
    }
  }
  for (const e of estado.values()) avanzar(e, fecha, d.ganancias);
  return { estado, errores };
}

export function nombreRot(d: Datos, id: string) {
  const r = d.rotaciones.find((x) => x.id === id);
  const f = r && d.fincas.find((x) => x.id === r.finca_id);
  return r ? `${f?.nombre ?? ''} · ${r.nombre}` : 'rotación';
}

// ---------- totales y valor ----------
export type Totales = { cabezas: number; kilosAct: number; kilosEsp: number; valorAct: number; valorEsp: number; precio: number };

export function totales(d: Datos, estado: Estado, fecha: string, filtro?: (rotId: string) => boolean): Totales {
  const precio = precioEn(d, fecha);
  let cabezas = 0, kilosAct = 0, kilosEsp = 0;
  for (const [id, e] of estado) {
    if (filtro && !filtro(id)) continue;
    cabezas += e.cabezas;
    kilosAct += e.cabezas * e.pesoAct;
    kilosEsp += e.cabezas * e.pesoEsp;
  }
  return { cabezas, kilosAct, kilosEsp, valorAct: kilosAct * precio, valorEsp: kilosEsp * precio, precio };
}

// ---------- utilidad del periodo ----------
export const brutoMov = (m: Movimiento) => (m.kilos_total ?? 0) * (m.precio_kg ?? 0);
export const netoVenta = (m: Movimiento) => brutoMov(m) - (m.flete ?? 0) - (m.comision ?? 0);
export const costoCompra = (m: Movimiento) => brutoMov(m) + (m.flete ?? 0) + (m.comision ?? 0);
export const cabezasMov = (m: Movimiento) => m.lineas.reduce((s, l) => s + l.cabezas, 0);

export type Resumen = {
  desde: string; hasta: string;
  ventas: number; compras: number; flujo: number;
  variacionAct: number; variacionEsp: number;
  utilidadAct: number; utilidadEsp: number;
  cabezasVendidas: number; cabezasCompradas: number; kilosVendidos: number; bajas: number;
  inicio: Totales; fin: Totales;
};

export function resumen(d: Datos, desde: string, hasta: string): Resumen {
  // El inventario inicial es el punto de partida: si el periodo empieza antes,
  // se toma como inicio el día de la carga (no se cuenta como ganancia).
  const cargas = d.movimientos.filter((m) => m.tipo === 'inventario_inicial').map((m) => m.fecha).sort();
  let fIni = sumarDias(desde, -1);
  if (cargas.length && fIni < cargas[0]) fIni = cargas[0];
  const inicio = totales(d, estadoEn(d, fIni).estado, fIni);
  const fin = totales(d, estadoEn(d, hasta).estado, hasta);

  const enPeriodo = d.movimientos.filter((m) => m.fecha >= desde && m.fecha <= hasta);
  const ventasM = enPeriodo.filter((m) => m.tipo === 'venta');
  const comprasM = enPeriodo.filter((m) => m.tipo === 'compra' && m.fecha > fIni);
  const ventas = ventasM.reduce((s, m) => s + netoVenta(m), 0);
  const compras = comprasM.reduce((s, m) => s + costoCompra(m), 0);
  const variacionAct = fin.valorAct - inicio.valorAct;
  const variacionEsp = fin.valorEsp - inicio.valorEsp;
  return {
    desde, hasta, ventas, compras, flujo: ventas - compras,
    variacionAct, variacionEsp,
    utilidadAct: ventas - compras + variacionAct,
    utilidadEsp: ventas - compras + variacionEsp,
    cabezasVendidas: ventasM.reduce((s, m) => s + cabezasMov(m), 0),
    cabezasCompradas: comprasM.reduce((s, m) => s + cabezasMov(m), 0),
    kilosVendidos: ventasM.reduce((s, m) => s + (m.kilos_total ?? 0), 0),
    bajas: enPeriodo.filter((m) => m.tipo === 'baja').reduce((s, m) => s + cabezasMov(m), 0),
    inicio, fin,
  };
}

// ---------- validación ----------
/** Errores que aparecerían si se agrega `nuevo` y/o se quita `quitarId`. */
export function validar(d: Datos, nuevo?: NuevoMovimiento, quitarId?: string): ErrorMov[] {
  const movs = d.movimientos.filter((m) => m.id !== quitarId);
  if (nuevo) movs.push({ ...nuevo, id: '__nuevo__', created_at: '9999' });
  const ultima = movs.reduce((mx, m) => (m.fecha > mx ? m.fecha : mx), '0000-01-01');
  return estadoEn(d, ultima, movs).errores;
}
