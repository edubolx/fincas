import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDatos } from '../lib/store';
import type { NuevoMovimiento } from '../lib/types';

export const movVacio = (fecha: string): Omit<NuevoMovimiento, 'tipo' | 'lineas'> => ({
  fecha, contraparte: null, precio_kg: null, kilos_total: null, flete: null, comision: null, motivo: null, notas: null,
});

/** guarda un movimiento y vuelve al inicio con un mensaje */
export function useGuardar() {
  const { registrar } = useDatos();
  const nav = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const guardar = async (m: NuevoMovimiento, ok: string, faltante?: string | null) => {
    if (faltante) { setError(faltante); return; }
    setGuardando(true);
    const e = await registrar(m);
    setGuardando(false);
    if (e) setError(e);
    else nav('/', { state: { ok } });
  };
  const limpiar = () => { if (error) setError(null); };
  return { error, guardando, guardar, limpiar };
}
