import { useState } from 'react';
import { useDatos } from '../lib/store';
import { nombreRot, validar } from '../lib/engine';
import { fechaMedia, NOMBRE_TIPO, pesos } from '../lib/format';
import { Aviso } from '../components/ui';
import { textoMovimiento } from './Inicio';
import type { TipoMovimiento } from '../lib/types';

const FILTROS: { c: TipoMovimiento | 'todos'; t: string }[] = [
  { c: 'todos', t: 'Todos' }, { c: 'venta', t: 'Ventas' }, { c: 'compra', t: 'Compras' }, { c: 'traslado', t: 'Traslados' },
  { c: 'pesaje', t: 'Pesajes' }, { c: 'baja', t: 'Bajas' }, { c: 'inventario_inicial', t: 'Inventario inicial' },
];

export default function Movimientos() {
  const { datos, borrar, erroresHistoria } = useDatos();
  const [filtro, setFiltro] = useState<string>('todos');
  const [abierto, setAbierto] = useState<string | null>(null);
  const [confirmar, setConfirmar] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const nr = (id: string | null) => (id ? nombreRot(datos, id) : '');
  const conError = new Set(erroresHistoria.map((e) => e.movimientoId));

  const lista = datos.movimientos
    .filter((m) => filtro === 'todos' || m.tipo === filtro)
    .sort((a, b) => (b.fecha + b.created_at).localeCompare(a.fecha + a.created_at));

  const hacerBorrado = async (id: string) => {
    const e = await borrar(id);
    setConfirmar(null);
    setMsg(e);
    if (!e) setAbierto(null);
  };

  return (
    <>
      <h1 className="titulo">Movimientos</h1>
      <div className="periodos" role="group" aria-label="Filtrar">
        {FILTROS.map((f) => (
          <button key={f.c} type="button" className={filtro === f.c ? 'activo' : ''} aria-pressed={filtro === f.c} onClick={() => setFiltro(f.c)}>{f.t}</button>
        ))}
      </div>
      <Aviso texto={msg} />
      <section className="tarjeta">
        {lista.length === 0 && <p className="nota">No hay movimientos.</p>}
        <div className="lista-mov">
          {lista.map((m) => {
            const x = textoMovimiento(m, nr);
            const abiertoAqui = abierto === m.id;
            return (
              <div key={m.id} style={{ borderTop: '1px solid var(--linea2)' }}>
                <button type="button" onClick={() => { setAbierto(abiertoAqui ? null : m.id); setConfirmar(null); }} aria-expanded={abiertoAqui}
                  style={{ all: 'unset', boxSizing: 'border-box', width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: '12px 4px', cursor: 'pointer' }}>
                  <div>
                    <p className="t">{x.t}{conError.has(m.id) && <span style={{ color: 'var(--rojo)' }}> · revisar</span>}</p>
                    <p className="d">{fechaMedia(m.fecha)} · {x.d}</p>
                  </div>
                  <p className="v">{x.v}</p>
                </button>
                {abiertoAqui && (
                  <div style={{ background: 'var(--fondo)', borderRadius: 14, padding: 14, margin: '0 0 12px', display: 'flex', flexDirection: 'column', gap: 6, fontSize: 16 }}>
                    <p><strong>{NOMBRE_TIPO[m.tipo]}</strong>{m.contraparte ? ` · ${m.contraparte}` : ''}</p>
                    {m.lineas.map((l, i) => (
                      <p key={i}>
                        {l.cabezas} cab. {l.rotacion_origen_id ? `de ${nr(l.rotacion_origen_id)}` : ''}{l.rotacion_destino_id ? ` a ${nr(l.rotacion_destino_id)}` : ''}
                        {l.peso_promedio ? ` · ${Math.round(l.peso_promedio)} kg prom.` : ''}
                      </p>
                    ))}
                    {m.kilos_total ? <p>{m.kilos_total.toLocaleString('es-CO')} kg × {pesos(m.precio_kg ?? 0)} · flete {pesos(m.flete ?? 0)} · comisión {pesos(m.comision ?? 0)}</p> : null}
                    {m.notas && <p className="nota">{m.notas}</p>}
                    {confirmar === m.id ? (
                      <div className="acciones" style={{ marginTop: 6 }}>
                        <p style={{ alignSelf: 'center', fontWeight: 600 }}>¿Borrar este movimiento? No se puede deshacer.</p>
                        <button type="button" className="boton peligro" onClick={() => hacerBorrado(m.id)}>Sí, borrar</button>
                        <button type="button" className="boton" onClick={() => setConfirmar(null)}>No</button>
                      </div>
                    ) : (
                      <div className="acciones" style={{ marginTop: 6 }}>
                        <button type="button" className="boton peligro" onClick={() => { setMsg(null); setConfirmar(m.id); }}
                          disabled={validar(datos, undefined, m.id).length > erroresHistoria.length}>
                          Borrar
                        </button>
                        <p className="nota" style={{ alignSelf: 'center' }}>Para corregir un dato, bórrelo y regístrelo de nuevo.</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}
