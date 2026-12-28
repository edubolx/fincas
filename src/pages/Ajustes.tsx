import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useDatos } from '../lib/store';
import { repo, reiniciarDemo, supabase } from '../lib/repo';
import { vigente } from '../lib/engine';
import { fechaCorta, leerNumero, pesos } from '../lib/format';
import { Aviso } from '../components/ui';
import type { Finca, Rotacion } from '../lib/types';

function NombreEditable({ valor, guardar, etiqueta, grande }: { valor: string; guardar: (v: string) => void; etiqueta: string; grande?: boolean }) {
  const [v, setV] = useState(valor);
  return (
    <input className="entrada" aria-label={etiqueta} value={v} style={grande ? { fontSize: 21, fontWeight: 700 } : undefined}
      onChange={(e) => setV(e.target.value)}
      onBlur={() => { const t = v.trim(); if (t && t !== valor) guardar(t); else setV(valor); }}
      onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} />
  );
}

export default function Ajustes() {
  const { datos, hoy, estadoHoy, accion, demo } = useDatos();
  const [msg, setMsg] = useState<{ t: string; ok: boolean } | null>(null);
  const precio = vigente(datos.precios, hoy);
  const ganancia = vigente(datos.ganancias, hoy);
  const [nuevoPrecio, setNuevoPrecio] = useState('');
  const [fechaPrecio, setFechaPrecio] = useState(hoy);
  const [nuevaGan, setNuevaGan] = useState('');

  const hacer = async (fn: () => Promise<void>, ok: string) => {
    const e = await accion(fn);
    setMsg(e ? { t: e, ok: false } : { t: ok, ok: true });
  };
  const fincas = [...datos.fincas].sort((a, b) => a.orden - b.orden);
  const rots = (f: Finca) => datos.rotaciones.filter((r) => r.finca_id === f.id).sort((a, b) => a.orden - b.orden);
  const alternar = (r: Rotacion) => hacer(() => repo.guardarRotacion({ ...r, activa: !r.activa }), r.activa ? `${r.nombre} desactivada.` : `${r.nombre} activada.`);
  const anteriores = [...datos.precios].sort((a, b) => b.fecha.localeCompare(a.fecha)).filter((p) => p.id !== precio?.id).slice(0, 3);

  return (
    <>
      <div className="encabezado">
        <h1 className="titulo">Ajustes</h1>
        <button type="button" className="boton" onClick={() => hacer(() => repo.guardarFinca({ nombre: 'Finca nueva', orden: datos.fincas.length }), 'Finca agregada. Cámbiele el nombre abajo.')}>+ Agregar finca</button>
      </div>
      {msg && <Aviso texto={msg.t} tipo={msg.ok ? 'ok' : ''} />}

      <div className="grid-fincas">
        <section className="tarjeta">
          <h2>Precio de referencia por kilo</h2>
          <p style={{ fontSize: 17 }}>Vigente: <strong>{precio ? `${pesos(precio.precio_kg)}/kg` : 'sin precio'}</strong>{precio ? ` desde el ${fechaCorta(precio.fecha)}` : ''}</p>
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', flexWrap: 'wrap' }}>
            <label className="campo" style={{ flex: 1, minWidth: 120 }}>Nuevo precio ($/kg)<input inputMode="numeric" value={nuevoPrecio} placeholder="9.800" onChange={(e) => setNuevoPrecio(e.target.value)} /></label>
            <label className="campo" style={{ flex: 1, minWidth: 150 }}>Desde<input type="date" value={fechaPrecio} onChange={(e) => setFechaPrecio(e.target.value)} /></label>
            <button type="button" className="boton verde" onClick={() => {
              const v = leerNumero(nuevoPrecio);
              if (!v) { setMsg({ t: 'Escriba el precio por kilo.', ok: false }); return; }
              void hacer(() => repo.agregarPrecio(fechaPrecio, v), 'Precio guardado.').then(() => setNuevoPrecio(''));
            }}>Guardar</button>
          </div>
          {anteriores.length > 0 && <p className="nota">Anteriores: {anteriores.map((p) => `${pesos(p.precio_kg)} desde ${fechaCorta(p.fecha)}`).join(' · ')}</p>}
        </section>

        <section className="tarjeta">
          <h2>Ganancia diaria esperada</h2>
          <p style={{ fontSize: 17 }}>Vigente: <strong>{ganancia ? `${String(ganancia.kg_dia).replace('.', ',')} kg/día` : 'sin definir'}</strong></p>
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>
            <label className="campo" style={{ width: 170 }}>Kilos por día<input inputMode="decimal" value={nuevaGan} placeholder="0,5" onChange={(e) => setNuevaGan(e.target.value)} /></label>
            <button type="button" className="boton verde" onClick={() => {
              const v = leerNumero(nuevaGan);
              if (!(v >= 0) || !nuevaGan.trim()) { setMsg({ t: 'Escriba los kilos por día.', ok: false }); return; }
              void hacer(() => repo.agregarGanancia(hoy, v), 'Ganancia diaria guardada.').then(() => setNuevaGan(''));
            }}>Guardar</button>
          </div>
          <p className="nota">Se usa para calcular el “peso esperado” entre un pesaje y otro. Rige desde hoy.</p>
        </section>
      </div>

      <div className="grid-fincas" style={{ alignItems: "start" }}>
        {fincas.map((f) => (
          <section key={f.id} className="tarjeta" style={{ opacity: f.activa ? 1 : 0.6 }}>
            <label className="campo">Nombre de la finca
              <NombreEditable key={f.nombre} valor={f.nombre} etiqueta="Nombre de la finca" grande guardar={(n) => hacer(() => repo.guardarFinca({ ...f, nombre: n }), 'Nombre guardado.')} />
            </label>
            <p className="etiqueta-seccion" style={{ marginTop: 6 }}>Rotaciones</p>
            {rots(f).map((r) => {
              const c = estadoHoy.get(r.id)?.cabezas ?? 0;
              const bloqueada = r.activa && c > 0;
              return (
                <div key={r.id} style={{ display: 'flex', alignItems: 'center', gap: 8, opacity: r.activa ? 1 : 0.55 }}>
                  <NombreEditable key={r.nombre} valor={r.nombre} etiqueta={`Nombre de ${r.nombre}`} guardar={(n) => hacer(() => repo.guardarRotacion({ ...r, nombre: n }), 'Nombre guardado.')} />
                  <p style={{ width: 70, textAlign: 'right', fontSize: 15, color: 'var(--suave)', flexShrink: 0 }}><strong style={{ fontSize: 18, color: 'var(--tinta)' }}>{c}</strong> cab.</p>
                  <button type="button" className="boton" style={{ width: 120, flexShrink: 0, fontSize: 15 }} disabled={bloqueada}
                    title={bloqueada ? 'Primero mueva los animales a otra rotación' : undefined} onClick={() => alternar(r)}>
                    {r.activa ? 'Desactivar' : 'Activar'}
                  </button>
                </div>
              );
            })}
            <button type="button" className="boton punteado" onClick={() => hacer(() => repo.guardarRotacion({ finca_id: f.id, nombre: `Rotación ${rots(f).length + 1}`, orden: rots(f).length + 1 }), 'Rotación agregada.')}>+ Agregar rotación</button>
            <p className="nota">Una rotación con animales no se puede desactivar: primero hay que moverlos.</p>
          </section>
        ))}
      </div>

      <section className="tarjeta">
        <h2>Otros</h2>
        <div className="acciones">
          <Link className="boton" to="/inventario-inicial">Cargar inventario inicial</Link>
          {supabase && <button type="button" className="boton" onClick={() => supabase!.auth.signOut()}>Cerrar sesión</button>}
          {demo && <button type="button" className="boton peligro" onClick={() => { reiniciarDemo(); location.reload(); }}>Reiniciar datos de ejemplo</button>}
        </div>
      </section>
    </>
  );
}
