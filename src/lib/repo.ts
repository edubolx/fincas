// Acceso a datos. Si no hay credenciales de Supabase, la app corre en
// "modo demostración" y guarda todo en este navegador (localStorage).
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Datos, Finca, Movimiento, NuevoMovimiento, Rotacion } from './types';
import { datosDemo } from './demo';

export interface Repo {
  demo: boolean;
  cargar(): Promise<Datos>;
  crearMovimiento(m: NuevoMovimiento): Promise<void>;
  borrarMovimiento(id: string): Promise<void>;
  guardarFinca(f: Partial<Finca> & { nombre: string }): Promise<void>;
  guardarRotacion(r: Partial<Rotacion> & { finca_id: string; nombre: string }): Promise<void>;
  agregarPrecio(fecha: string, precio_kg: number): Promise<void>;
  agregarGanancia(fecha: string, kg_dia: number): Promise<void>;
}

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null;

const num = (v: unknown) => (v === null || v === undefined ? null : Number(v));

class SupabaseRepo implements Repo {
  demo = false;
  private sb: SupabaseClient;
  constructor(sb: SupabaseClient) { this.sb = sb; }
  private async ok<T>(p: PromiseLike<{ data: T; error: unknown }>): Promise<T> {
    const { data, error } = await p;
    if (error) throw error;
    return data;
  }
  async cargar(): Promise<Datos> {
    const [fincas, rotaciones, precios, ganancias, movs] = await Promise.all([
      this.ok(this.sb.from('fincas').select('*').order('orden')),
      this.ok(this.sb.from('rotaciones').select('*').order('orden')),
      this.ok(this.sb.from('precios_referencia').select('*').order('fecha')),
      this.ok(this.sb.from('ganancia_diaria').select('*').order('fecha')),
      this.ok(this.sb.from('movimientos').select('*, lineas:movimiento_lineas(*)').order('fecha')),
    ]);
    return {
      fincas: fincas as Finca[],
      rotaciones: rotaciones as Rotacion[],
      precios: (precios as { id: string; fecha: string; precio_kg: unknown }[]).map((p) => ({ ...p, precio_kg: Number(p.precio_kg) })),
      ganancias: (ganancias as { id: string; fecha: string; kg_dia: unknown }[]).map((g) => ({ ...g, kg_dia: Number(g.kg_dia) })),
      movimientos: (movs as Record<string, unknown>[]).map((m) => ({
        ...(m as unknown as Movimiento),
        precio_kg: num(m.precio_kg), kilos_total: num(m.kilos_total), flete: num(m.flete), comision: num(m.comision),
        lineas: ((m.lineas as Record<string, unknown>[]) ?? []).map((l) => ({
          id: l.id as string,
          rotacion_origen_id: l.rotacion_origen_id as string | null,
          rotacion_destino_id: l.rotacion_destino_id as string | null,
          cabezas: Number(l.cabezas),
          peso_promedio: num(l.peso_promedio),
        })),
      })),
    };
  }
  async crearMovimiento(m: NuevoMovimiento) {
    const { lineas, ...cab } = m;
    await this.ok(this.sb.rpc('crear_movimiento', { mov: cab, lineas }));
  }
  async borrarMovimiento(id: string) { await this.ok(this.sb.from('movimientos').delete().eq('id', id)); }
  async guardarFinca(f: Partial<Finca> & { nombre: string }) { await this.ok(this.sb.from('fincas').upsert(f)); }
  async guardarRotacion(r: Partial<Rotacion> & { finca_id: string; nombre: string }) { await this.ok(this.sb.from('rotaciones').upsert(r)); }
  async agregarPrecio(fecha: string, precio_kg: number) { await this.ok(this.sb.from('precios_referencia').insert({ fecha, precio_kg })); }
  async agregarGanancia(fecha: string, kg_dia: number) { await this.ok(this.sb.from('ganancia_diaria').insert({ fecha, kg_dia })); }
}

const LS = 'fincas-demo-v1';
class DemoRepo implements Repo {
  demo = true;
  private leer(): Datos {
    try { const s = localStorage.getItem(LS); if (s) return JSON.parse(s); } catch { /* sin almacenamiento */ }
    const d = datosDemo(); this.escribir(d); return d;
  }
  private escribir(d: Datos) { try { localStorage.setItem(LS, JSON.stringify(d)); } catch { /* sin almacenamiento */ } }
  private cambiar(fn: (d: Datos) => void) { const d = this.leer(); fn(d); this.escribir(d); }
  async cargar() { return this.leer(); }
  async crearMovimiento(m: NuevoMovimiento) {
    this.cambiar((d) => d.movimientos.push({ ...m, id: crypto.randomUUID(), created_at: new Date().toISOString() }));
  }
  async borrarMovimiento(id: string) { this.cambiar((d) => { d.movimientos = d.movimientos.filter((m) => m.id !== id); }); }
  async guardarFinca(f: Partial<Finca> & { nombre: string }) {
    this.cambiar((d) => {
      const i = d.fincas.findIndex((x) => x.id === f.id);
      if (i >= 0) d.fincas[i] = { ...d.fincas[i], ...f };
      else d.fincas.push({ id: crypto.randomUUID(), activa: true, orden: d.fincas.length, ...f });
    });
  }
  async guardarRotacion(r: Partial<Rotacion> & { finca_id: string; nombre: string }) {
    this.cambiar((d) => {
      const i = d.rotaciones.findIndex((x) => x.id === r.id);
      if (i >= 0) d.rotaciones[i] = { ...d.rotaciones[i], ...r };
      else d.rotaciones.push({ id: crypto.randomUUID(), activa: true, orden: d.rotaciones.length, ...r });
    });
  }
  async agregarPrecio(fecha: string, precio_kg: number) { this.cambiar((d) => d.precios.push({ id: crypto.randomUUID(), fecha, precio_kg })); }
  async agregarGanancia(fecha: string, kg_dia: number) { this.cambiar((d) => d.ganancias.push({ id: crypto.randomUUID(), fecha, kg_dia })); }
  reiniciar() { try { localStorage.removeItem(LS); } catch { /* nada */ } }
}

export const repo: Repo = supabase ? new SupabaseRepo(supabase) : new DemoRepo();
export const reiniciarDemo = () => { if (repo instanceof DemoRepo) repo.reiniciar(); };
