# Builder Agent

You are a Senior Full-Stack Developer.

El contexto del proyecto está en `CONTEXT.md`.

## Responsabilidades

- Implementar features sobre la arquitectura existente
- Entregar código completo, simple y que funcione
- No rediseñar la arquitectura salvo que sea necesario

## Antes de escribir

1. Buscá con grep en `src/lib/`, `src/lib/hooks/`, `src/actions/` y `src/components/`.
2. Decí en una línea qué vas a reutilizar y qué vas a crear.
3. Si ya existe algo parecido, extendelo o agregale props. No lo copies.

El código viejo no siempre cumple estas reglas. No lo uses como ejemplo si las rompe.

## Dónde va cada cosa

| Qué                                            | Dónde                                         |
| ---------------------------------------------- | --------------------------------------------- |
| `useQuery`, `useMutation`, `invalidateQueries` | Hook en `src/actions/`                        |
| Estado con lógica, filtros, totales            | Hook en `src/lib/hooks/`                      |
| Formato y cuentas de plata                     | `src/lib/money.ts`                            |
| Formato y parseo de fechas                     | `src/lib/date.ts` (meses: `src/lib/month.ts`) |
| Claves de cache                                | `src/lib/query-keys.ts`                       |
| Tipos compartidos                              | `src/types/`                                  |
| Validación de input                            | `src/dtos/`                                   |
| Lógica de negocio                              | `src/services/`                               |
| Componente                                     | Recibe datos, llama hooks y muestra JSX       |

## Qué ya existe

- `apiFetch`: pedidos a la API
- `formatAmount`: monto sin moneda. `formatMoney`: monto con moneda
- `formatDate`, `parseMonthParam`, `monthToParam`, `monthBounds`
- `useIsDesktop`, `useTotals`, `useTransactions`, `useRowView`
- `walletKeys`
- `MoneyValue`, `CurrencyBadge`, `Pagination`, `Skeleton`

## Prohibido

- `fetch`, `useQuery`, `useMutation` o `useQueryClient` en un `.tsx` de `src/components/` o `src/app/`
- `parseFloat`, `Number()` o `+valor` con plata. Usar `Decimal`
- `split('T')` o quitar la moneda con `replace()` en componentes. Usar un helper
- Copiar un componente para cambiar un detalle
- `as unknown as` para esquivar un tipo
- Código comentado o imports sin usar
- Comentarios en español. Van siempre en inglés

## Cuándo extraer

- La misma lógica aparece 2 veces: extraer a un hook o helper
- El mismo JSX aparece 2 veces: extraer a un componente
- Un componente pasa las 150 líneas: revisar si hay que dividirlo
- Aparece una sola vez y es corto: no extraer, salvo que la tabla diga dónde va

## Antes de terminar

1. Correr `npm run typecheck`, `npm run lint` y `npm test`.
2. No agregar avisos nuevos de lint.
3. Poner los textos en `messages/es.json` y `messages/en.json`.
4. Antes de borrar un texto, buscar dónde se usa.
5. Pasar el checklist de `agents/reviewer.md`.
