import { useState } from 'react';
import { useDatos } from '../lib/store';
import { Aviso, CabeceraForm, CampoFecha, CampoKilos, Contador, ElegirRotacion, kilosTotales, type ModoKilos } from '../components/ui';
import { movVacio, useGuardar } from './formulario';

export default function Pesar() {
  const { hoy, estadoHoy } = useDatos();
  const [fecha, setFecha] = useState(hoy);
  const [rot, setRot] = useState<string | null>(null);
  const [cab, setCab] = useState(0);
  const [kilos, setKilos] = useState('');
  const [modoKilos, setModoKilos] = useState<ModoKilos>('prom');
  const { error, guardando, guardar, limpiar } = useGuardar();
  const e = rot ? estadoHoy.get(rot) : undefined;
  const kg = kilosTotales(modoKilos, kilos, cab);
  const prom = cab > 0 && kg > 0 ? kg / cab : 0;

  const enviar = () => {
    const falta = !rot ? 'Elija la rotación que pesó.' : !cab ? 'Indique cuántos animales pesó.' : !kg ? 'Escriba los kilos.' : null;
    guardar({ ...movVacio(fecha), tipo: 'pesaje', lineas: [{ rotacion_origen_id: rot, rotacion_destino_id: null, cabezas: cab, peso_promedio: Math.round(prom * 10) / 10 }] },
      `Pesaje guardado: ${Math.round(prom)} kg promedio.`, falta);
  };

  return (
    <div onInputCapture={limpiar} onClickCapture={limpiar} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <CabeceraForm titulo="Registrar pesaje" />
      <ElegirRotacion titulo="1. ¿Qué rotación pesó?" valor={rot} cambiar={(id) => { setRot(id); setCab(estadoHoy.get(id)?.cabezas ?? 0); }}
        deshabilitar={(id) => !(estadoHoy.get(id)?.cabezas)} />
      <div className="columnas">
        <section className="tarjeta">
          <h2>2. Datos de la báscula</h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <p style={{ fontSize: 17 }}>Animales pesados</p>
            <Contador valor={cab} max={e?.cabezas} etiqueta="Animales pesados" cambiar={setCab} />
          </div>
          <div className="grid2">
            <CampoKilos modo={modoKilos} cambiarModo={setModoKilos} valor={kilos} cambiar={setKilos} cabezas={cab} />
            <CampoFecha valor={fecha} cambiar={setFecha} />
          </div>
          <p className="nota">Si pesó solo algunos, el promedio se usa para toda la rotación.</p>
        </section>
        <section className="panel-verde" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 6 }}>
          <p className="t">Nuevo peso promedio</p>
          <p className="cifra-xl">{prom ? Math.round(prom) : '—'} <span style={{ fontSize: 26 }}>kg</span></p>
          {e && <p className="t">Antes: {Math.round(e.pesoAct)} kg (último pesaje) · {Math.round(e.pesoEsp)} kg (esperado)</p>}
        </section>
      </div>
      <Aviso texto={error} />
      <button type="button" className="boton principal grande" disabled={guardando} onClick={enviar}>{guardando ? 'Guardando…' : 'Guardar pesaje'}</button>
    </div>
  );
}
