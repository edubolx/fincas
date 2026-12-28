import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { repo } from './repo';
import type { Datos, Finca, NuevoMovimiento, Rotacion } from './types';
import { estadoEn, hoy, validar, type Estado, type ErrorMov } from './engine';

type Ctx = {
  datos: Datos;
  cargando: boolean;
  error: string | null;
  hoy: string;
  estadoHoy: Estado;
  erroresHistoria: ErrorMov[];
  fincasActivas: Finca[];
  rotacionesDe: (fincaId: string, incluirInactivas?: boolean) => Rotacion[];
  recargar: () => Promise<void>;
  /** devuelve un mensaje de error o null si se guardó */
  registrar: (m: NuevoMovimiento) => Promise<string | null>;
  borrar: (id: string) => Promise<string | null>;
  accion: (fn: () => Promise<void>) => Promise<string | null>;
  demo: boolean;
};

const vacio: Datos = { fincas: [], rotaciones: [], precios: [], ganancias: [], movimientos: [] };
const C = createContext<Ctx | null>(null);

const mensaje = (e: unknown) => (e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String((e as { message: unknown }).message) : String(e));

export function DatosProvider({ children }: { children: ReactNode }) {
  const [datos, setDatos] = useState<Datos>(vacio);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const f = hoy();

  const recargar = useCallback(async () => {
    try { setDatos(await repo.cargar()); setError(null); }
    catch (e) { setError('No se pudieron cargar los datos: ' + mensaje(e)); }
    finally { setCargando(false); }
  }, []);
  useEffect(() => { void recargar(); }, [recargar]);

  const { estado: estadoHoy, errores: erroresHistoria } = useMemo(() => {
    const ultima = datos.movimientos.reduce((mx, m) => (m.fecha > mx ? m.fecha : mx), f);
    const r = estadoEn(datos, f);
    return { estado: r.estado, errores: estadoEn(datos, ultima).errores };
  }, [datos, f]);

  const accion = useCallback(async (fn: () => Promise<void>) => {
    try { await fn(); await recargar(); return null; }
    catch (e) { return 'No se pudo guardar: ' + mensaje(e); }
  }, [recargar]);

  const registrar = useCallback(async (m: NuevoMovimiento) => {
    const errs = validar(datos, m);
    if (errs.length) return errs[0].mensaje + ` (${errs[0].fecha}).`;
    return accion(() => repo.crearMovimiento(m));
  }, [datos, accion]);

  const borrar = useCallback(async (id: string) => {
    const errs = validar(datos, undefined, id);
    if (errs.length > erroresHistoria.length) return 'No se puede borrar: después quedarían cuentas negativas. ' + errs[0].mensaje + '.';
    return accion(() => repo.borrarMovimiento(id));
  }, [datos, accion, erroresHistoria]);

  const fincasActivas = useMemo(() => datos.fincas.filter((x) => x.activa).sort((a, b) => a.orden - b.orden), [datos]);
  const rotacionesDe = useCallback(
    (fincaId: string, todas = false) =>
      datos.rotaciones.filter((r) => r.finca_id === fincaId && (todas || r.activa)).sort((a, b) => a.orden - b.orden),
    [datos],
  );

  return (
    <C.Provider value={{ datos, cargando, error, hoy: f, estadoHoy, erroresHistoria, fincasActivas, rotacionesDe, recargar, registrar, borrar, accion, demo: repo.demo }}>
      {children}
    </C.Provider>
  );
}

export function useDatos() {
  const c = useContext(C);
  if (!c) throw new Error('useDatos fuera de DatosProvider');
  return c;
}
