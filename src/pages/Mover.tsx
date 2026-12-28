import { useState } from 'react';
import { useDatos } from '../lib/store';
import { Aviso, CabeceraForm, CampoFecha, Contador, ElegirRotacion } from '../components/ui';
import { movVacio, useGuardar } from './formulario';

export default function Mover() {
  const { hoy, estadoHoy } = useDatos();
  const [fecha, setFecha] = useState(hoy);
  const [origen, setOrigen] = useState<string | null>(null);
  const [destino, setDestino] = useState<string | null>(null);
  const [cab, setCab] = useState(0);
  const { error, guardando, guardar, limpiar } = useGuardar();
  const hay = origen ? estadoHoy.get(origen)?.cabezas ?? 0 : 0;

  const enviar = () => {
    const falta = !origen ? 'Elija de dónde salen.' : !destino ? 'Elija a dónde van.' : cab === 0 ? 'Indique cuántas cabezas mueve.' : null;
    guardar({ ...movVacio(fecha), tipo: 'traslado', lineas: [{ rotacion_origen_id: origen, rotacion_destino_id: destino, cabezas: cab, peso_promedio: null }] },
      `Traslado guardado: ${cab} cabezas.`, falta);
  };

  return (
    <div onInputCapture={limpiar} onClickCapture={limpiar} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <CabeceraForm titulo="Mover animales" />
      <div className="columnas">
        <ElegirRotacion titulo="1. ¿De dónde salen?" valor={origen} cambiar={(id) => { setOrigen(id); setCab(0); if (destino === id) setDestino(null); }}
          deshabilitar={(id) => !(estadoHoy.get(id)?.cabezas)} />
        <ElegirRotacion titulo="2. ¿A dónde van?" valor={destino} cambiar={setDestino} deshabilitar={(id) => id === origen} />
      </div>
      <section className="tarjeta">
        <div className="encabezado">
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
            <h2>3. ¿Cuántas cabezas?</h2>
            <Contador valor={cab} max={hay} etiqueta="Cabezas a mover" cambiar={setCab} />
            {origen && <p className="nota">hay {hay} en el origen</p>}
          </div>
          <div style={{ width: 220 }}><CampoFecha valor={fecha} cambiar={setFecha} /></div>
        </div>
      </section>
      <Aviso texto={error} />
      <button type="button" className="boton principal grande" disabled={guardando} onClick={enviar}>{guardando ? 'Guardando…' : 'Guardar traslado'}</button>
    </div>
  );
}
