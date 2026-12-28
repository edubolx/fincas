import { Link } from 'react-router-dom';
import { useMemo } from 'react';
import { useDatos } from '../lib/store';
import { cabezasMov, costoCompra, netoVenta, resumen, totales, vigente } from '../lib/engine';
import { fechaCorta, fechaLarga, millones, NOMBRE_MOTIVO, NOMBRE_TIPO } from '../lib/format';
import { Aviso, SelectorPeriodo, usePeriodo } from '../components/ui';
import type { Movimiento } from '../lib/types';

export function textoMovimiento(m: Movimiento, nombreRot: (id: string | null) => string) {
  const cab = cabezasMov(m);
  const origenes = [...new Set(m.lineas.map((l) => l.rotacion_origen_id).filter(Boolean))];
  const destinos = [...new Set(m.lineas.map((l) => l.rotacion_destino_id).filter(Boolean))];
  const donde = (ids: (string | null)[]) => (ids.length === 1 ? nombreRot(ids[0]) : `${ids.length} rotaciones`);
  switch (m.tipo) {
    case 'venta': return { t: `Venta · ${cab} cab.`, d: donde(origenes), v: '+' + millones(netoVenta(m)) };
    case 'compra': return { t: `Compra · ${cab} cab.`, d: donde(destinos), v: '−' + millones(costoCompra(m)) };
    case 'traslado': return { t: `Traslado · ${cab} cab.`, d: m.lineas.length === 1 ? `${nombreRot(m.lineas[0].rotacion_origen_id)} → ${nombreRot(m.lineas[0].rotacion_destino_id)}` : 'varias', v: '' };
    case 'baja': return { t: `${NOMBRE_MOTIVO[m.motivo ?? 'muerte']} · ${cab} cab.`, d: donde(origenes), v: '' };
    case 'pesaje': return { t: 'Pesaje', d: donde(origenes), v: m.lineas.length === 1 && m.lineas[0].peso_promedio ? `${Math.round(m.lineas[0].peso_promedio)} kg` : '' };
    default: return { t: NOMBRE_TIPO[m.tipo], d: `${cab} cabezas`, v: '' };
  }
}

export default function Inicio() {
  const { datos, hoy, estadoHoy, fincasActivas, rotacionesDe, cargando, error, erroresHistoria } = useDatos();
  const [p, setP] = usePeriodo('mes');
  const t = totales(datos, estadoHoy, hoy);
  const r = useMemo(() => resumen(datos, p.desde, p.hasta), [datos, p.desde, p.hasta]);
  const precio = vigente(datos.precios, hoy);
  const nRot = fincasActivas.reduce((s, f) => s + rotacionesDe(f.id).length, 0);
  const sinInventario = !datos.movimientos.some((m) => m.tipo === 'inventario_inicial');

  const nombreCorto = (id: string | null) => {
    const ro = datos.rotaciones.find((x) => x.id === id);
    return ro ? ro.nombre.replace('Rotación', 'Rot.') : '';
  };
  const ultimos = [...datos.movimientos].sort((a, b) => (b.fecha + b.created_at).localeCompare(a.fecha + a.created_at)).slice(0, 5);

  if (cargando) return <p className="subtitulo">Cargando…</p>;

  return (
    <>
      <div className="encabezado">
        <div>
          <p className="subtitulo">{fechaLarga(hoy)}</p>
          <h1 className="titulo">Buenos días</h1>
        </div>
        <div className="acciones">
          <Link className="boton" to="/comprar">Comprar</Link>
          <Link className="boton principal" to="/vender">Vender</Link>
          <Link className="boton" to="/mover">Mover</Link>
          <Link className="boton" to="/pesar">Pesar</Link>
          <Link className="boton" to="/baja">Baja</Link>
        </div>
      </div>

      <Aviso texto={error} />
      {erroresHistoria.length > 0 && <Aviso texto={`Hay ${erroresHistoria.length} movimiento(s) que sacan más animales de los que había. Revise Movimientos.`} />}
      {sinInventario && (
        <p className="aviso info">Para empezar, cargue el inventario de cada rotación. <Link to="/inventario-inicial">Cargar inventario inicial</Link></p>
      )}

      <section className="panel-verde" aria-label="Inventario de hoy">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 150 }}>
          <p className="t">Cabezas hoy</p>
          <p className="cifra-xl">{t.cabezas}</p>
          <p className="s">{fincasActivas.length} fincas · {nRot} rotaciones</p>
        </div>
        <div className="separador-v" />
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6, minWidth: 260 }}>
          <p className="t">Valor estimado del ganado hoy</p>
          <div style={{ display: 'flex', gap: 36, flexWrap: 'wrap' }}>
            <div>
              <p className="cifra-l">{millones(t.valorAct)}</p>
              <p className="s">Con el último pesaje · {t.cabezas ? Math.round(t.kilosAct / t.cabezas) : 0} kg prom.</p>
            </div>
            <div>
              <p className="cifra-l oro">{millones(t.valorEsp)}</p>
              <p className="s">Esperado a hoy · {t.cabezas ? Math.round(t.kilosEsp / t.cabezas) : 0} kg prom.</p>
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <p className="s">Precio de referencia</p>
          <p className="cifra-m">{precio ? `$${precio.precio_kg.toLocaleString('es-CO')} / kg` : 'Sin precio'}</p>
          <p className="s">{precio ? `desde el ${fechaCorta(precio.fecha)}` : <Link to="/ajustes" style={{ color: '#F3D27A' }}>Poner precio</Link>}</p>
        </div>
      </section>

      <section className="tarjeta" aria-label="Utilidad del periodo">
        <SelectorPeriodo p={p} cambiar={setP} />
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 14, flexWrap: 'wrap' }}>
          <div style={{ width: 240 }}>
            <p className="subtitulo">Utilidad estimada</p>
            <p style={{ fontSize: 44, fontWeight: 800, color: r.utilidadAct < 0 ? 'var(--rojo)' : 'var(--verde)', lineHeight: 1.05 }}>{millones(r.utilidadAct)}</p>
            <p className="nota">Con peso esperado: {millones(r.utilidadEsp)}</p>
          </div>
          <div className="grid4" style={{ flex: 1, minWidth: 280 }}>
            <div className="mini"><p className="t">Ventas</p><p className="cifra-m">{millones(r.ventas)}</p></div>
            <div className="mini"><p className="t">Compras</p><p className="cifra-m">{millones(r.compras)}</p></div>
            <div className="mini"><p className="t">Plata en mano</p><p className="cifra-m">{millones(r.flujo)}</p></div>
            <div className="mini"><p className="t">Ganado en potrero</p><p className="cifra-m">{millones(r.variacionAct, true)}</p></div>
          </div>
        </div>
      </section>

      <div className="grid3">
        {fincasActivas.map((f) => {
          const rots = rotacionesDe(f.id);
          const tf = rots.reduce((s, ro) => s + (estadoHoy.get(ro.id)?.cabezas ?? 0), 0);
          return (
            <section key={f.id} className="tarjeta">
              <div className="encabezado">
                <h2>{f.nombre}</h2>
                <p className="subtitulo"><strong style={{ color: 'var(--tinta)', fontSize: 22 }}>{tf}</strong> cabezas</p>
              </div>
              <div className="grid2" style={{ gap: 8 }}>
                {rots.map((ro) => {
                  const e = estadoHoy.get(ro.id);
                  return (
                    <div key={ro.id} className="rot-ficha">
                      <div><p className="n">{ro.nombre}</p><p className="n" style={{ fontSize: 13 }}>{e?.cabezas ? `${Math.round(e.pesoAct)} kg` : '—'}</p></div>
                      <p className="c">{e?.cabezas ?? 0}</p>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
        <section className="tarjeta">
          <div className="encabezado"><h2>Últimos movimientos</h2><Link to="/movimientos" style={{ fontSize: 15 }}>Ver todos</Link></div>
          <div className="lista-mov">
            {ultimos.length === 0 && <p className="nota">Todavía no hay movimientos.</p>}
            {ultimos.map((m) => {
              const x = textoMovimiento(m, nombreCorto);
              return (
                <div key={m.id} className="item">
                  <div><p className="t">{x.t}</p><p className="d">{fechaCorta(m.fecha)} · {x.d}</p></div>
                  <p className="v">{x.v}</p>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </>
  );
}
