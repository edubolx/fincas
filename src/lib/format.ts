const miles = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/** $1.234.567 */
export const pesos = (n: number) => (n < 0 ? '−$' : '$') + miles(Math.abs(n));

/** $412,3 M  (millones, para cifras grandes) */
export function millones(n: number, signo = false) {
  const s = n < 0 ? '−' : signo && n > 0 ? '+' : '';
  const a = Math.abs(n);
  if (a < 1_000_000) return s + '$' + miles(a);
  return s + '$' + (a / 1_000_000).toFixed(1).replace('.', ',') + ' M';
}

export const kg = (n: number) => miles(n) + ' kg';
export const entero = miles;

/** Lee un número escrito por el usuario: "5.959", "9800", "0,5" */
export function leerNumero(s: string): number {
  const limpio = s.replace(/\$/g, '').replace(/\s/g, '');
  if (limpio.includes(',')) return Number(limpio.replace(/\./g, '').replace(',', '.')) || 0;
  // "5.959" con punto de miles
  if (/^\d{1,3}(\.\d{3})+$/.test(limpio)) return Number(limpio.replace(/\./g, '')) || 0;
  return Number(limpio) || 0;
}

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const MESES_L = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

export const fechaCorta = (f: string) => `${+f.slice(8, 10)} ${MESES[+f.slice(5, 7) - 1]}`;
export const fechaMedia = (f: string) => `${+f.slice(8, 10)} ${MESES[+f.slice(5, 7) - 1]} ${f.slice(0, 4)}`;
export function fechaLarga(f: string) {
  const d = new Date(Date.UTC(+f.slice(0, 4), +f.slice(5, 7) - 1, +f.slice(8, 10)));
  const dia = DIAS[d.getUTCDay()];
  return `${dia[0].toUpperCase() + dia.slice(1)} ${+f.slice(8, 10)} de ${MESES_L[+f.slice(5, 7) - 1]} de ${f.slice(0, 4)}`;
}

export const NOMBRE_TIPO: Record<string, string> = {
  inventario_inicial: 'Inventario inicial',
  compra: 'Compra',
  venta: 'Venta',
  traslado: 'Traslado',
  baja: 'Baja',
  pesaje: 'Pesaje',
};
export const NOMBRE_MOTIVO: Record<string, string> = { muerte: 'Muerte', robo: 'Robo', consumo: 'Consumo' };
