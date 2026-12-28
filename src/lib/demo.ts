// Datos de ejemplo para el modo demostración (no son datos reales).
import type { Datos, Linea, Movimiento } from './types';

export function datosDemo(): Datos {
  const fincas = [
    { id: 'g', nombre: 'La Gloria', activa: true, orden: 0 },
    { id: 'f', nombre: 'La Fé', activa: true, orden: 1 },
  ];
  const rotaciones = fincas.flatMap((f) =>
    [1, 2, 3, 4].map((i) => ({ id: `${f.id}${i}`, finca_id: f.id, nombre: `Rotación ${i}`, activa: true, orden: i })),
  );
  let n = 0;
  const L = (o: string | null, d: string | null, cabezas: number, peso: number | null = null): Linea =>
    ({ rotacion_origen_id: o, rotacion_destino_id: d, cabezas, peso_promedio: peso });
  const M = (fecha: string, tipo: Movimiento['tipo'], lineas: Linea[], extra: Partial<Movimiento> = {}): Movimiento => ({
    id: 'demo' + ++n, fecha, tipo, lineas, created_at: `${fecha}T12:00:${String(n).padStart(2, '0')}Z`,
    contraparte: null, precio_kg: null, kilos_total: null, flete: null, comision: null, motivo: null, notas: null, ...extra,
  });
  const movimientos: Movimiento[] = [
    M('2026-06-01', 'inventario_inicial', [
      L(null, 'g1', 20, 250), L(null, 'g2', 18, 230), L(null, 'g3', 22, 240), L(null, 'g4', 15, 210),
      L(null, 'f1', 14, 260), L(null, 'f2', 18, 235), L(null, 'f3', 12, 220), L(null, 'f4', 16, 245),
    ]),
    M('2026-07-10', 'traslado', [L('g1', 'g2', 8)]),
    M('2026-07-25', 'pesaje', [L('g3', null, 22, 262)]),
    M('2026-08-15', 'venta', [L('g1', null, 6, 270), L('f1', null, 6, 275)], { contraparte: 'Comprador ejemplo', kilos_total: 3840, precio_kg: 9200, flete: 500000, comision: 0 }),
    M('2026-09-05', 'compra', [L(null, 'g4', 10), L(null, 'f4', 10)], { contraparte: 'Subasta ejemplo', kilos_total: 4000, precio_kg: 10200, flete: 600000, comision: 0 }),
    M('2026-10-12', 'baja', [L('f3', null, 1)], { motivo: 'muerte' }),
    M('2026-10-20', 'traslado', [L('f2', 'f3', 6)]),
    M('2026-11-08', 'venta', [L('g3', null, 10), L('f2', null, 4)], { contraparte: 'Comprador ejemplo', kilos_total: 4620, precio_kg: 9500, flete: 550000, comision: 150000 }),
    M('2026-11-20', 'pesaje', [L('f4', null, 26, 260)]),
    M('2026-12-01', 'pesaje', [L('g2', null, 26, 305), L('g4', null, 25, 280), L('f1', null, 8, 330), L('f2', null, 8, 298), L('f3', null, 17, 300)]),
    M('2026-12-10', 'compra', [L(null, 'g2', 8), L(null, 'f2', 6)], { contraparte: 'Vecino ejemplo', kilos_total: 2968, precio_kg: 10500, flete: 450000, comision: 0 }),
    M('2026-12-22', 'venta', [L('g1', null, 6), L('f3', null, 8, 250)], { contraparte: 'Comprador ejemplo', kilos_total: 4690, precio_kg: 9800, flete: 650000, comision: 0 }),
  ];
  return {
    fincas, rotaciones, movimientos,
    precios: [
      { id: 'p1', fecha: '2026-06-01', precio_kg: 9000 },
      { id: 'p2', fecha: '2026-09-01', precio_kg: 9300 },
      { id: 'p3', fecha: '2026-10-01', precio_kg: 9500 },
      { id: 'p4', fecha: '2026-12-15', precio_kg: 9800 },
    ],
    ganancias: [{ id: 'k1', fecha: '2026-06-01', kg_dia: 0.5 }],
  };
}
