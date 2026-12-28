import { useMemo, useState } from 'react';
import { useDatos } from '../lib/store';
import { estadoEn, totales } from '../lib/engine';
import { fechaMedia, millones } from '../lib/format';

export default function Inventario() {
  const { datos, hoy, fincasActivas, rotacionesDe } = useDatos();
  const [fecha, setFecha] = useState(hoy);
  const estado = useMemo(() => estadoEn(datos, fecha).estado, [datos, fecha]);
  const t = totales(datos, estado, fecha);

  return (
    <>
      <div className="encabezado">
        <div>
          <h1 className="titulo">Inventario</h1>
          <p className="subtitulo">{fecha === hoy ? 'Hoy' : `Al ${fechaMedia(fecha)}`} · precio de referencia ${t.precio.toLocaleString('es-CO')}/kg</p>
        </div>
        <label className="fechas" style={{ fontSize: 16, color: 'var(--suave)' }}>Ver a la fecha
          <input type="date" value={fecha} max={hoy} onChange={(e) => e.target.value && setFecha(e.target.value)} />
        </label>
      </div>

      <section className="panel-verde">
        <div><p className="t">Cabezas</p><p className="cifra-l">{t.cabezas}</p></div>
        <div className="separador-v" />
        <div><p className="t">Kilos (último pesaje)</p><p className="cifra-l">{Math.round(t.kilosAct).toLocaleString('es-CO')}</p></div>
        <div><p className="t">Valor (último pesaje)</p><p className="cifra-l">{millones(t.valorAct)}</p></div>
        <div><p className="t">Valor esperado</p><p className="cifra-l oro">{millones(t.valorEsp)}</p></div>
      </section>

      {fincasActivas.map((f) => {
        const rots = rotacionesDe(f.id, true).filter((r) => r.activa || (estado.get(r.id)?.cabezas ?? 0) > 0);
        const tf = totales(datos, estado, fecha, (id) => rots.some((r) => r.id === id));
        return (
          <section key={f.id} className="tarjeta">
            <div className="encabezado"><h2>{f.nombre}</h2><p className="subtitulo"><strong style={{ fontSize: 22, color: 'var(--tinta)' }}>{tf.cabezas}</strong> cabezas · {millones(tf.valorAct)}</p></div>
            <div className="caja-tabla">
              <table className="tabla">
                <thead><tr><th>Rotación</th><th className="num">Cabezas</th><th className="num">Peso último pesaje</th><th className="num">Peso esperado</th><th className="num">Valor</th></tr></thead>
                <tbody>
                  {rots.map((r) => {
                    const e = estado.get(r.id);
                    const c = e?.cabezas ?? 0;
                    return (
                      <tr key={r.id}>
                        <td style={{ fontWeight: 600 }}>{r.nombre}</td>
                        <td className="num" style={{ fontSize: 20, fontWeight: 800 }}>{c}</td>
                        <td className="num">{c ? `${Math.round(e!.pesoAct)} kg` : '—'}</td>
                        <td className="num">{c ? `${Math.round(e!.pesoEsp)} kg` : '—'}</td>
                        <td className="num">{c ? millones(c * e!.pesoAct * t.precio) : '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}
    </>
  );
}
