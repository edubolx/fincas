import { useState } from 'react';
import { useDatos } from '../lib/store';
import { leerNumero, pesos } from '../lib/format';
import { Aviso, CabeceraForm, CampoFecha, CampoKilos, CampoNumero, Contador, kilosTotales, type ModoKilos } from '../components/ui';
import { movVacio, useGuardar } from './formulario';

export default function Comprar() {
  const { hoy, fincasActivas, rotacionesDe, estadoHoy } = useDatos();
  const [fecha, setFecha] = useState(hoy);
  const [vendedor, setVendedor] = useState('');
  const [sel, setSel] = useState<Record<string, number>>({});
  const [kilos, setKilos] = useState('');
  const [modoKilos, setModoKilos] = useState<ModoKilos>('prom');
  const [precio, setPrecio] = useState('');
  const [flete, setFlete] = useState('');
  const [comision, setComision] = useState('');
  const { error, guardando, guardar, limpiar } = useGuardar();

  const total = Object.values(sel).reduce((s, n) => s + n, 0);
  const kg = kilosTotales(modoKilos, kilos, total), pr = leerNumero(precio);
  const costo = kg * pr + leerNumero(flete) + leerNumero(comision);

  const enviar = () => {
    const falta = total === 0 ? 'Elija a qué rotaciones entran los animales.' : !kg ? 'Escriba los kilos.' : !pr ? 'Escriba el precio por kilo.' : null;
    guardar({
      ...movVacio(fecha), tipo: 'compra', contraparte: vendedor.trim() || null,
      kilos_total: kg, precio_kg: pr, flete: leerNumero(flete), comision: leerNumero(comision),
      lineas: Object.entries(sel).filter(([, n]) => n > 0).map(([id, n]) => ({ rotacion_origen_id: null, rotacion_destino_id: id, cabezas: n, peso_promedio: null })),
    }, `Compra guardada: ${total} cabezas.`, falta);
  };

  return (
    <div onInputCapture={limpiar} onClickCapture={limpiar} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <CabeceraForm titulo="Registrar compra" />
      <div className="columnas">
        <section className="tarjeta ancha">
          <div className="encabezado">
            <h2>¿A qué rotaciones entran?</h2>
            <p className="subtitulo"><strong style={{ color: 'var(--tinta)', fontSize: 28 }}>{total}</strong> cabezas</p>
          </div>
          <div className="grid-fincas">
            {fincasActivas.map((f) => (
              <div key={f.id} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <p className="etiqueta-seccion">{f.nombre}</p>
                {rotacionesDe(f.id).map((r) => {
                  const n = sel[r.id] ?? 0;
                  return (
                    <div key={r.id} className={'fila-cont' + (n ? ' on' : '')}>
                      <div style={{ minWidth: 0 }}>
                        <p className="n">{r.nombre}</p>
                        <p className="m">hay {estadoHoy.get(r.id)?.cabezas ?? 0}</p>
                      </div>
                      <Contador valor={n} etiqueta={`${f.nombre} ${r.nombre}`} cambiar={(v) => setSel({ ...sel, [r.id]: v })} />
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </section>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <section className="tarjeta">
            <div className="grid2">
              <CampoFecha valor={fecha} cambiar={setFecha} />
              <label className="campo">Vendedor<input value={vendedor} placeholder="Nombre" onChange={(e) => setVendedor(e.target.value)} /></label>
              <CampoKilos modo={modoKilos} cambiarModo={setModoKilos} valor={kilos} cambiar={setKilos} cabezas={total} />
              <CampoNumero etiqueta="Precio por kilo" valor={precio} cambiar={setPrecio} placeholder="$0" />
              <CampoNumero etiqueta="Flete" valor={flete} cambiar={setFlete} placeholder="$0" />
              <CampoNumero etiqueta="Comisión" valor={comision} cambiar={setComision} placeholder="$0" />
            </div>
          </section>
          <section className="panel-verde" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
            <p className="t">Costo total de la compra</p>
            <p style={{ fontSize: 42, fontWeight: 800, lineHeight: 1.1 }}>{pesos(costo)}</p>
            <p className="t">{total && kg ? `${Math.round(kg / total)} kg por cabeza` : 'Incluye flete y comisión'}</p>
          </section>
          <Aviso texto={error} />
          <button type="button" className="boton principal grande" disabled={guardando} onClick={enviar}>{guardando ? 'Guardando…' : 'Guardar compra'}</button>
        </div>
      </div>
    </div>
  );
}
