import { useState } from 'react';
import { useDatos } from '../lib/store';
import { leerNumero } from '../lib/format';
import { Aviso, CabeceraForm, CampoFecha, Contador } from '../components/ui';
import { movVacio, useGuardar } from './formulario';

export default function InventarioInicial() {
  const { hoy, datos, fincasActivas, rotacionesDe } = useDatos();
  const [fecha, setFecha] = useState(hoy);
  const [cab, setCab] = useState<Record<string, number>>({});
  const [peso, setPeso] = useState<Record<string, string>>({});
  const { error, guardando, guardar, limpiar } = useGuardar();
  const yaHay = datos.movimientos.some((m) => m.tipo === 'inventario_inicial');
  const total = Object.values(cab).reduce((s, n) => s + n, 0);

  const enviar = () => {
    const lineas = Object.entries(cab).filter(([, n]) => n > 0).map(([id, n]) => ({
      rotacion_origen_id: null, rotacion_destino_id: id, cabezas: n, peso_promedio: leerNumero(peso[id] ?? '') || null,
    }));
    const sinPeso = lineas.some((l) => !l.peso_promedio);
    const falta = !lineas.length ? 'Escriba cuántas cabezas hay en al menos una rotación.' : sinPeso ? 'Falta el peso promedio en alguna rotación con animales.' : null;
    guardar({ ...movVacio(fecha), tipo: 'inventario_inicial', lineas }, `Inventario inicial guardado: ${total} cabezas.`, falta);
  };

  return (
    <div onInputCapture={limpiar} onClickCapture={limpiar} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <CabeceraForm titulo="Inventario inicial" />
      <p className="subtitulo">Cuente los animales de cada rotación y escriba su peso promedio aproximado. Esto es el punto de partida: no cuenta como compra ni como ganancia.</p>
      {yaHay && <Aviso tipo="info" texto="Ya hay un inventario inicial cargado. Use esta pantalla solo para corregir o completar; para animales nuevos use Comprar." />}
      <div className="grid-fincas">
        {fincasActivas.map((f) => (
          <section key={f.id} className="tarjeta">
            <h2>{f.nombre}</h2>
            {rotacionesDe(f.id).map((r) => (
              <div key={r.id} className={'fila-cont' + (cab[r.id] ? ' on' : '')} style={{ flexWrap: 'wrap' }}>
                <p className="n" style={{ minWidth: 110 }}>{r.nombre}</p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Contador valor={cab[r.id] ?? 0} etiqueta={`Cabezas en ${f.nombre} ${r.nombre}`} cambiar={(v) => setCab({ ...cab, [r.id]: v })} />
                  <input className="entrada" style={{ width: 104, height: 46 }} inputMode="numeric" placeholder="kg prom."
                    aria-label={`Peso promedio en ${f.nombre} ${r.nombre}`} value={peso[r.id] ?? ''} onChange={(e) => setPeso({ ...peso, [r.id]: e.target.value })} />
                </div>
              </div>
            ))}
          </section>
        ))}
      </div>
      <section className="tarjeta">
        <div className="encabezado">
          <p style={{ fontSize: 20 }}>Total: <strong style={{ fontSize: 28 }}>{total}</strong> cabezas</p>
          <div style={{ width: 220 }}><CampoFecha valor={fecha} cambiar={setFecha} etiqueta="Fecha del conteo" /></div>
        </div>
      </section>
      <Aviso texto={error} />
      <button type="button" className="boton principal grande" disabled={guardando} onClick={enviar}>{guardando ? 'Guardando…' : 'Guardar inventario inicial'}</button>
    </div>
  );
}
