import { describe, expect, it } from 'vitest';
import { estadoEn, gananciaEntre, resumen, totales, validar } from './engine';
import type { Datos, Movimiento } from './types';

let n = 0;
const mov = (p: Partial<Movimiento> & Pick<Movimiento, 'fecha' | 'tipo' | 'lineas'>): Movimiento => ({
  id: 'm' + ++n, contraparte: null, precio_kg: null, kilos_total: null, flete: null, comision: null,
  motivo: null, notas: null, created_at: String(n).padStart(4, '0'), ...p,
});
const L = (o: string | null, de: string | null, cabezas: number, peso: number | null = null) =>
  ({ rotacion_origen_id: o, rotacion_destino_id: de, cabezas, peso_promedio: peso });

const base = (movimientos: Movimiento[], kg = 0): Datos => ({
  fincas: [{ id: 'F', nombre: 'La Gloria', activa: true, orden: 0 }],
  rotaciones: ['A', 'B', 'C'].map((id, i) => ({ id, finca_id: 'F', nombre: 'Rot ' + id, activa: true, orden: i })),
  precios: [{ id: 'p1', fecha: '2026-01-01', precio_kg: 10000 }],
  ganancias: kg ? [{ id: 'g1', fecha: '2026-01-01', kg_dia: kg }] : [],
  movimientos,
});

describe('motor de inventario', () => {
  it('carga inicial, traslado con promedio ponderado y venta desde varias rotaciones', () => {
    const d = base([
      mov({ fecha: '2026-01-01', tipo: 'inventario_inicial', lineas: [L(null, 'A', 10, 300), L(null, 'B', 10, 200)] }),
      mov({ fecha: '2026-01-05', tipo: 'traslado', lineas: [L('A', 'B', 5)] }),
      mov({ fecha: '2026-01-10', tipo: 'venta', kilos_total: 2400, precio_kg: 10000, flete: 100000, lineas: [L('A', null, 5), L('B', null, 3, 230)] }),
    ]);
    const { estado, errores } = estadoEn(d, '2026-01-31');
    expect(errores).toEqual([]);
    expect(estado.get('A')!.cabezas).toBe(0);
    expect(estado.get('B')!.cabezas).toBe(12);
    expect(estado.get('B')!.pesoAct).toBe(230); // ajustado tras la venta
    const t = totales(d, estado, '2026-01-31');
    expect(t.valorAct).toBe(12 * 230 * 10000);
  });

  it('peso esperado suma la ganancia diaria y el pesaje lo reinicia', () => {
    const d = base([
      mov({ fecha: '2026-01-01', tipo: 'inventario_inicial', lineas: [L(null, 'A', 10, 300)] }),
      mov({ fecha: '2026-01-21', tipo: 'pesaje', lineas: [L('A', null, 10, 305)] }),
    ], 0.5);
    expect(estadoEn(d, '2026-01-11').estado.get('A')!.pesoEsp).toBe(305);
    const e = estadoEn(d, '2026-01-31').estado.get('A')!;
    expect(e.pesoAct).toBe(305);
    expect(e.pesoEsp).toBe(310);
  });

  it('ganancia diaria por tramos', () => {
    const g = [{ id: '1', fecha: '2026-01-01', kg_dia: 0.5 }, { id: '2', fecha: '2026-01-11', kg_dia: 1 }];
    expect(gananciaEntre(g, '2026-01-01', '2026-01-21')).toBe(15);
  });

  it('compra repartida en varias rotaciones usa el promedio de báscula', () => {
    const d = base([
      mov({ fecha: '2026-01-01', tipo: 'compra', kilos_total: 2000, precio_kg: 11000, lineas: [L(null, 'A', 6), L(null, 'C', 4)] }),
    ]);
    const e = estadoEn(d, '2026-01-01').estado;
    expect(e.get('A')!.pesoAct).toBe(200);
    expect(e.get('C')!.cabezas).toBe(4);
  });

  it('detecta cuando se sacan más animales de los que hay', () => {
    const d = base([mov({ fecha: '2026-01-01', tipo: 'inventario_inicial', lineas: [L(null, 'A', 3, 300)] })]);
    const errs = validar(d, { fecha: '2026-01-02', tipo: 'baja', motivo: 'muerte', contraparte: null, precio_kg: null, kilos_total: null, flete: null, comision: null, notas: null, lineas: [L('A', null, 4)] });
    expect(errs).toHaveLength(1);
  });

  it('borrar un movimiento que deja el inventario negativo se detecta', () => {
    const ini = mov({ fecha: '2026-01-01', tipo: 'compra', kilos_total: 1000, precio_kg: 1, lineas: [L(null, 'A', 5)] });
    const d = base([ini, mov({ fecha: '2026-01-02', tipo: 'baja', motivo: 'robo', lineas: [L('A', null, 2)] })]);
    expect(validar(d, undefined, ini.id)).toHaveLength(1);
  });

  it('utilidad = ventas − compras + variación de inventario; la carga inicial no es ganancia', () => {
    const d = base([
      mov({ fecha: '2026-01-01', tipo: 'inventario_inicial', lineas: [L(null, 'A', 10, 300)] }),
      mov({ fecha: '2026-02-10', tipo: 'compra', kilos_total: 1000, precio_kg: 11000, flete: 50000, lineas: [L(null, 'B', 5)] }),
      mov({ fecha: '2026-02-20', tipo: 'venta', kilos_total: 1500, precio_kg: 10000, lineas: [L('A', null, 4, 290)] }),
    ]);
    const r = resumen(d, '2025-12-01', '2026-02-28');
    expect(r.ventas).toBe(15_000_000);
    expect(r.compras).toBe(11_050_000);
    // inicio: 10×300×10000 = 30 M; fin: 6×290 + 5×200 = 2740 kg → 27,4 M
    expect(r.variacionAct).toBe(27_400_000 - 30_000_000);
    expect(r.utilidadAct).toBe(15_000_000 - 11_050_000 - 2_600_000);
  });
});
