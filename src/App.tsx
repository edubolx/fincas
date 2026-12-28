import { useEffect, useState, type FormEvent } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './lib/repo';
import { DatosProvider } from './lib/store';
import { Aviso, Marco } from './components/ui';
import Inicio from './pages/Inicio';
import Vender from './pages/Vender';
import Comprar from './pages/Comprar';
import Mover from './pages/Mover';
import Pesar from './pages/Pesar';
import Baja from './pages/Baja';
import InventarioInicial from './pages/InventarioInicial';
import Inventario from './pages/Inventario';
import Reportes from './pages/Reportes';
import Movimientos from './pages/Movimientos';
import Ajustes from './pages/Ajustes';

function Ingreso() {
  const [correo, setCorreo] = useState('');
  const [clave, setClave] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const entrar = async (e: FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    const { error } = await supabase!.auth.signInWithPassword({ email: correo.trim(), password: clave });
    setEnviando(false);
    if (error) setError('Correo o contraseña incorrectos.');
  };
  return (
    <div className="centro">
      <form className="tarjeta" style={{ width: '100%', maxWidth: 420, padding: 28 }} onSubmit={entrar}>
        <h1 className="titulo" style={{ color: 'var(--verde)' }}>Mis fincas</h1>
        <label className="campo">Correo<input type="email" autoComplete="username" value={correo} onChange={(e) => setCorreo(e.target.value)} /></label>
        <label className="campo">Contraseña<input type="password" autoComplete="current-password" value={clave} onChange={(e) => setClave(e.target.value)} /></label>
        <Aviso texto={error} />
        <button className="boton principal grande" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</button>
      </form>
    </div>
  );
}

function MensajeOk() {
  const loc = useLocation();
  const ok = (loc.state as { ok?: string } | null)?.ok;
  return ok ? <Aviso texto={ok} tipo="ok" /> : null;
}

function Rutas() {
  return (
    <DatosProvider>
      <Marco>
        <Routes>
          <Route path="/" element={<><MensajeOk /><Inicio /></>} />
          <Route path="/vender" element={<Vender />} />
          <Route path="/comprar" element={<Comprar />} />
          <Route path="/mover" element={<Mover />} />
          <Route path="/pesar" element={<Pesar />} />
          <Route path="/baja" element={<Baja />} />
          <Route path="/inventario-inicial" element={<InventarioInicial />} />
          <Route path="/inventario" element={<Inventario />} />
          <Route path="/reportes" element={<Reportes />} />
          <Route path="/movimientos" element={<Movimientos />} />
          <Route path="/ajustes" element={<Ajustes />} />
          <Route path="*" element={<Inicio />} />
        </Routes>
      </Marco>
    </DatosProvider>
  );
}

export default function App() {
  const [sesion, setSesion] = useState<Session | null | undefined>(supabase ? undefined : null);
  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSesion(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSesion(s));
    return () => data.subscription.unsubscribe();
  }, []);

  if (supabase && sesion === undefined) return <p className="centro subtitulo">Cargando…</p>;
  if (supabase && !sesion) return <Ingreso />;
  return <BrowserRouter><Rutas /></BrowserRouter>;
}
