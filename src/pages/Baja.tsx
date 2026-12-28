import { useState } from 'react';
import { useDatos } from '../lib/store';
import type { MotivoBaja } from '../lib/types';
import { Aviso, CabeceraForm, CampoFecha, Contador, ElegirRotacion } from '../components/ui';
import { movVacio, useGuardar } from './formulario';

const MOTIVOS: { c: MotivoBaja; t: string }[] = [{ c: 'muerte', t: 'Muerte' }, { c: 'robo', t: 'Robo' }, { c: 'consumo', t: 'Consumo' }];

export default function Baja() {
  const { hoy, estadoHoy } = useDatos();
  const [fecha, setFecha] = useState(hoy);
  const [motivo, setMotivo] = useState<MotivoBaja | null>(null);
  const [rot, setRot] = useState<string | null>(null);
  const [cab, setCab] = useState(1);
  const [notas, setNotas] = useState('');
  const { error, guardando, guardar, limpiar } = useGuardar();
  const hay = rot ? estadoHoy.get(rot)?.cabezas ?? 0 : 0;

  const enviar = () => {
    const falta = !motivo ? 'Elija el motivo.' : !rot ? 'Elija la rotación.' : !cab ? 'Indique cuántas cabezas.' : null;
    guardar({ ...movVacio(fecha), tipo: 'baja', motivo, notas: notas.trim() || null,
      lineas: [{ rotacion_origen_id: rot, rotacion_destino_id: null, cabezas: cab, peso_promedio: null }] },
      `Baja guardada: ${cab} cabeza(s).`, falta);
  };

  return (
    <div onInputCapture={limpiar} onClickCapture={limpiar} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <CabeceraForm titulo="Registrar baja" />
      <section className="tarjeta">
        <h2>1. Motivo</h2>
        <div className="opciones" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
          {MOTIVOS.map((m) => (
            <button key={m.c} type="button" className={'opcion' + (motivo === m.c ? ' on' : '')} aria-pressed={motivo === m.c} onClick={() => setMotivo(m.c)}>
              <span className="n" style={{ fontSize: 20, textAlign: 'center' }}>{m.t}</span>
            </button>
          ))}
        </div>
      </section>
      <ElegirRotacion titulo="2. ¿De qué rotación?" valor={rot} cambiar={(id) => { setRot(id); setCab(1); }} deshabilitar={(id) => !(estadoHoy.get(id)?.cabezas)} />
      <section className="tarjeta">
        <div className="encabezado">
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
            <h2>3. ¿Cuántas cabezas?</h2>
            <Contador valor={cab} max={hay || undefined} etiqueta="Cabezas" cambiar={setCab} />
          </div>
          <div style={{ width: 220 }}><CampoFecha valor={fecha} cambiar={setFecha} /></div>
        </div>
        <label className="campo">Nota (opcional)<input value={notas} onChange={(e) => setNotas(e.target.value)} placeholder="Ej.: se encontró en el potrero de abajo" /></label>
      </section>
      <Aviso texto={error} />
      <button type="button" className="boton principal grande" disabled={guardando} onClick={enviar}>{guardando ? 'Guardando…' : 'Guardar baja'}</button>
    </div>
  );
}
