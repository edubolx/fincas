import { useMemo } from 'react';
import { useDatos } from '../lib/store';
import { cabezasMov, costoCompra, netoVenta, resumen } from '../lib/engine';
import { fechaCorta, fechaMedia, millones, pesos } from '../lib/format';
import { SelectorPeriodo, usePeriodo } from '../components/ui';

export default function Reportes() {
  const { datos } = useDatos();
  const [p, setP] = usePeriodo('mes');
  const r = useMemo(() => resumen(datos, p.desde, p.hasta), [datos, p.desde, p.hasta]);
  const enPeriodo = datos.movimientos
    .filter((m) => m.fecha >= p.desde && m.fecha <= p.hasta && (m.tipo === 'venta' || m.tipo === 'compra'))
    .sort((a, b) => a.fecha.localeCompare(b.fecha));
  const precioProm = r.kilosVendidos ? enPeriodo.filter((m) => m.tipo === 'venta').reduce((s, m) => s + (m.kilos_total ?? 0) * (m.precio_kg ?? 0), 0) / r.kilosVendidos : 0;

  return (
    <>
      <h1 className="titulo">Reportes</h1>
      <section className="tarjeta"><SelectorPeriodo p={p} cambiar={setP} /></section>

      <section className="panel-verde">
        <div>
          <p className="t">Utilidad estimada · {fechaMedia(p.desde)} a {fechaMedia(p.hasta)}</p>
          <p style={{ fontSize: 52, fontWeight: 800, lineHeight: 1.05 }}>{millones(r.utilidadAct)}</p>
          <p className="s">Entre {millones(Math.min(r.utilidadAct, r.utilidadEsp))} y {millones(Math.max(r.utilidadAct, r.utilidadEsp))} según se use el último pesaje o el peso esperado</p>
        </div>
      </section>

      <div className="grid4">
        <div className="mini" style={{ background: 'var(--blanco)' }}><p className="t">Ventas (netas)</p><p className="cifra-m">{millones(r.ventas)}</p></div>
        <div className="mini" style={{ background: 'var(--blanco)' }}><p className="t">Compras (con flete)</p><p className="cifra-m">{millones(r.compras)}</p></div>
        <div className="mini" style={{ background: 'var(--blanco)' }}><p className="t">Plata en mano</p><p className="cifra-m">{millones(r.flujo)}</p></div>
        <div className="mini" style={{ background: 'var(--blanco)' }}><p className="t">Ganado en potrero</p><p className="cifra-m">{millones(r.variacionAct, true)}</p></div>
        <div className="mini" style={{ background: 'var(--blanco)' }}><p className="t">Cabezas vendidas</p><p className="cifra-m">{r.cabezasVendidas}</p></div>
        <div className="mini" style={{ background: 'var(--blanco)' }}><p className="t">Cabezas compradas</p><p className="cifra-m">{r.cabezasCompradas}</p></div>
        <div className="mini" style={{ background: 'var(--blanco)' }}><p className="t">Bajas</p><p className="cifra-m">{r.bajas}</p></div>
        <div className="mini" style={{ background: 'var(--blanco)' }}><p className="t">Precio prom. de venta</p><p className="cifra-m">{precioProm ? pesos(precioProm) + '/kg' : '—'}</p></div>
      </div>

      <section className="tarjeta">
        <h2>Inventario al inicio y al final</h2>
        <div className="caja-tabla">
          <table className="tabla">
            <thead><tr><th></th><th className="num">Cabezas</th><th className="num">Kilos</th><th className="num">Precio ref.</th><th className="num">Valor</th></tr></thead>
            <tbody>
              <tr><td>Inicio</td><td className="num">{r.inicio.cabezas}</td><td className="num">{Math.round(r.inicio.kilosAct).toLocaleString('es-CO')}</td><td className="num">{pesos(r.inicio.precio)}</td><td className="num">{millones(r.inicio.valorAct)}</td></tr>
              <tr><td>Final</td><td className="num">{r.fin.cabezas}</td><td className="num">{Math.round(r.fin.kilosAct).toLocaleString('es-CO')}</td><td className="num">{pesos(r.fin.precio)}</td><td className="num">{millones(r.fin.valorAct)}</td></tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="tarjeta">
        <h2>Compras y ventas del periodo</h2>
        {enPeriodo.length === 0 ? <p className="nota">No hay compras ni ventas en este periodo.</p> : (
          <div className="caja-tabla">
            <table className="tabla">
              <thead><tr><th>Fecha</th><th>Tipo</th><th>Con quién</th><th className="num">Cabezas</th><th className="num">Kilos</th><th className="num">$/kg</th><th className="num">Total</th></tr></thead>
              <tbody>
                {enPeriodo.map((m) => (
                  <tr key={m.id}>
                    <td>{fechaCorta(m.fecha)}</td>
                    <td>{m.tipo === 'venta' ? 'Venta' : 'Compra'}</td>
                    <td>{m.contraparte ?? '—'}</td>
                    <td className="num">{cabezasMov(m)}</td>
                    <td className="num">{(m.kilos_total ?? 0).toLocaleString('es-CO')}</td>
                    <td className="num">{pesos(m.precio_kg ?? 0)}</td>
                    <td className="num" style={{ fontWeight: 700, color: m.tipo === 'venta' ? 'var(--verde)' : 'var(--tinta)' }}>
                      {m.tipo === 'venta' ? '+' + pesos(netoVenta(m)) : '−' + pesos(costoCompra(m))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
