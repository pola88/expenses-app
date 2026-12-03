import { redirect } from 'next/navigation';

/** Ingresos ahora es un filtro de Movimientos. Se mantiene la ruta para links viejos. */
export default function IncomePage() {
  redirect('/transactions?type=income');
}
