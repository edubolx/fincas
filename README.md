# Mis fincas — inventario ganadero

App web (tablet, PC y celular) para llevar el inventario de ganado de levante de las fincas La Gloria y La Fé: rotaciones, compras, ventas, traslados, pesajes, bajas, valor estimado y utilidad por periodo.

React + Vite + TypeScript · Supabase (base de datos y acceso) · Vercel (hosting).

## Probar en modo demostración

Sin variables de Supabase, la app arranca con datos de ejemplo guardados en el navegador:

```bash
npm install
npm run dev
```

## Poner en producción

1. **Supabase**: cree un proyecto y ejecute `supabase/migrations/001_esquema_inicial.sql` en el SQL Editor. Esto crea las tablas, la seguridad y las fincas La Gloria y La Fé con 4 rotaciones cada una.
2. **Usuarios**: en Authentication › Providers › Email desactive "Allow new users to sign up". Luego, en Authentication › Users, cree las dos cuentas (usted y su padre) con "Add user".
3. **GitHub**: suba esta carpeta a un repositorio privado.
4. **Vercel**: importe el repositorio y agregue estas variables de entorno (Settings › Environment Variables). Están en Supabase › Project Settings › API:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. **Primer uso**: entre con la cuenta de su padre, vaya a **Ajustes** y ponga el precio de referencia por kilo y la ganancia diaria. Después, en **Cargar inventario inicial**, registre las cabezas y el peso promedio de cada rotación.
6. **Instalar en la tablet**: abra la dirección de Vercel en el navegador y use "Agregar a pantalla de inicio" para que quede como una app.

## Cómo calcula

- El inventario no se guarda como saldo: se calcula reproduciendo todos los movimientos en orden (`src/lib/engine.ts`). Por eso se puede ver el inventario y su valor en cualquier fecha pasada.
- **Peso actualizado**: el último dato de báscula de la rotación (pesaje, compra o ajuste tras una venta). Al mezclar animales se usa el promedio ponderado.
- **Peso esperado**: el peso actualizado más la ganancia diaria por los días transcurridos.
- **Valor** = cabezas × peso × precio de referencia vigente en esa fecha.
- **Utilidad del periodo** = ventas netas − compras (con flete y comisión) + (valor del inventario al final − al inicio). El inventario inicial es el punto de partida y no cuenta como ganancia.
- La app no deja registrar ni borrar un movimiento si eso hace que alguna rotación quede con menos de 0 animales.

## Pruebas

```bash
npm test
```
