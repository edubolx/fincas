// Tipos del dominio. Las fechas son siempre texto 'AAAA-MM-DD'.

export type Finca = { id: string; nombre: string; activa: boolean; orden: number };
export type Rotacion = { id: string; finca_id: string; nombre: string; activa: boolean; orden: number };
export type Precio = { id: string; fecha: string; precio_kg: number };
export type Ganancia = { id: string; fecha: string; kg_dia: number };

export type TipoMovimiento =
  | 'inventario_inicial'
  | 'compra'
  | 'venta'
  | 'traslado'
  | 'baja'
  | 'pesaje';

export type MotivoBaja = 'muerte' | 'robo' | 'consumo';

export type Linea = {
  id?: string;
  rotacion_origen_id: string | null;
  rotacion_destino_id: string | null;
  cabezas: number;
  /** kg/cabeza: inventario inicial, pesaje, o nuevo promedio de lo que queda tras una venta */
  peso_promedio: number | null;
};

export type Movimiento = {
  id: string;
  fecha: string;
  tipo: TipoMovimiento;
  contraparte: string | null;
  precio_kg: number | null;
  kilos_total: number | null;
  flete: number | null;
  comision: number | null;
  motivo: MotivoBaja | null;
  notas: string | null;
  created_at: string;
  lineas: Linea[];
};

export type NuevoMovimiento = Omit<Movimiento, 'id' | 'created_at'>;

export type Datos = {
  fincas: Finca[];
  rotaciones: Rotacion[];
  precios: Precio[];
  ganancias: Ganancia[];
  movimientos: Movimiento[];
};
