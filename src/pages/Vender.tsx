import { useState } from 'react';
import { useDatos } from '../lib/store';
import { leerNumero, pesos } from '../lib/format';
import { Aviso, CabeceraForm, CampoFecha, CampoKilos, CampoNumero, Contador, kilosTotales, type ModoKilos } from '../components/ui';
import { movVacio, useGuardar } from './formulario';

export default function Vender() {
  const { hoy, fincasActivas, rotacionesDe, estadoHoy } = useDatos();
  const [fecha, setFecha] = useState(hoy);
  const [comprador, setComprador] = useState('');
  const [sel, setSel] = useState<Record<string, number>>({});
  const [quedan, setQuedan] = useState<Record<string, string>>({});
  const [kilos, setKilos] = useState('');
  const [modoKilos, setModoKilos] = useState<ModoKilos>('prom');
  const [precio, setPrecio] = useState('');
  const [flete, setFlete] = useState('');
  const [comision, setComision] = useState('');
  const { error, guardando, guardar, limpiar } = useGuardar();

  const total = Object.values(sel).reduce((s, n) => s + n, 0);
  const kg = kilosTotales(modoKilos, kilos, total), pr = leerNumero(precio);
  const bruto = kg * pr;
  const neto = bruto - leerNumero(flete) - leerNumero(comision);
  const elegidas = Object.entries(sel).filter(([, n]) => n > 0);

  const enviar = () => {
    const falta = total === 0 ? 'Elija de qué rotaciones salen los animales.' : !kg ? 'Escriba los kilos.' : !pr ? 'Escriba el precio por kilo.' : null;
    guardar({
      ...movVacio(fecha), tipo: 'venta', contraparte: comprador.trim() || null,
      kilos_total: kg, precio_kg: pr, flete: leerNumero(flete), comision: leerNumero(comision),
      lineas: elegidas.map(([id, n]) => ({
        rotacion_origen_id: id, rotacion_destino_id: null, cabezas: n,
        peso_promedio: quedan[id] ? leerNumero(quedan[id]) || null : null,
      })),
    }, `Venta guardada: ${total} cabezas.`, falta);
  };

  return (
    <div onInputCapture={limpiar} onClickCapture={limpiar} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <CabeceraForm titulo="Registrar venta" />
      <div className="columnas">
        <section className="tarjeta ancha">
          <div className="encabezado">
            <h2>¿De dónde salen los animales?</h2>
            <p className="subtitulo"><strong style={{ color: 'var(--tinta)', fontSize: 28 }}>{total}</strong> cabezas</p>
          </div>
          <div className="grid-fincas">
            {fincasActivas.map((f) => (
              <div key={f.id} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <p className="etiqueta-seccion">{f.nombre}</p>
                {rotacionesDe(f.id).map((r) => {
                  const e = estadoHoy.get(r.id);
                  const hay = e?.cabezas ?? 0;
                  const n = sel[r.id] ?? 0;
                  return (
                    <div key={r.id} className={'fila-cont' + (n ? ' on' : '')}>
                      <div style={{ minWidth: 0 }}>
                        <p className="n">{r.nombre}</p>
                        <p className="m">hay {hay}{hay ? ` · ${Math.round(e!.pesoAct)} kg` : ''}</p>
                      </div>
                      <Contador valor={n} max={hay} etiqueta={`${f.nombre} ${r.nombre}`} cambiar={(v) => setSel({ ...sel, [r.id]: v })} />
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
          {elegidas.length > 0 && (
            <div style={{ background: 'var(--crema)', borderRadius: 16, padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <p style={{ fontSize: 16, fontWeight: 700 }}>Peso promedio de los que quedan <span style={{ fontWeight: 500, color: '#6B5A3A' }}>(opcional)</span></p>
              <div className="grid2" style={{ gap: '8px 16px' }}>
                {elegidas.map(([id, n]) => {
                  const r = fincasActivas.flatMap((f) => rotacionesDe(f.id).map((x) => ({ ...x, finca: f.nombre }))).find((x) => x.id === id)!;
                  const e = estadoHoy.get(id);
                  const resto = (e?.cabezas ?? 0) - n;
                  if (resto <= 0) return null;
                  return (
                    <label key={id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, fontSize: 15 }}>
                      <span>{r.finca} · {r.nombre} · quedan {resto}</span>
                      <input className="entrada" style={{ width: 110, height: 46 }} inputMode="numeric" placeholder={`${Math.round(e?.pesoAct ?? 0)} kg`}
                        value={quedan[id] ?? ''} onChange={(ev) => setQuedan({ ...quedan, [id]: ev.target.value })} />
                    </label>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <section className="tarjeta">
            <div className="grid2">
              <CampoFecha valor={fecha} cambiar={setFecha} />
              <label className="campo">Comprador<input value={comprador} placeholder="Nombre" onChange={(e) => setComprador(e.target.value)} /></label>
              <CampoKilos modo={modoKilos} cambiarModo={setModoKilos} valor={kilos} cambiar={setKilos} cabezas={total} />
              <CampoNumero etiqueta="Precio por kilo" valor={precio} cambiar={setPrecio} placeholder="$0" />
              <CampoNumero etiqueta="Flete" valor={flete} cambiar={setFlete} placeholder="$0" />
              <CampoNumero etiqueta="Comisión" valor={comision} cambiar={setComision} placeholder="$0" />
            </div>
          </section>
          <section className="panel-verde" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
            <p className="t">Valor neto de la venta</p>
            <p style={{ fontSize: 42, fontWeight: 800, lineHeight: 1.1 }}>{pesos(neto)}</p>
            <p className="t">{total && kg ? `${Math.round(kg / total)} kg por cabeza · ` : ''}bruto {pesos(bruto)}</p>
          </section>
          <Aviso texto={error} />
          <button type="button" className="boton principal grande" disabled={guardando} onClick={enviar}>{guardando ? 'Guardando…' : 'Guardar venta'}</button>
        </div>
      </div>
    </div>
  );
}
