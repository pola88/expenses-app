# Expense App — Contexto del Proyecto

## Resumen del producto

App de finanzas personales compartida para manejar gastos, ingresos y cambios de moneda (ARS / USD). Orientada al contexto argentino con soporte para múltiples ingresos, cambio MEP/blue, y wallet calculada en tiempo real.

---

## Decisiones tomadas

### Producto

- Multi-ingreso: recurrente (con día del mes) y variable (único)
- Monedas: ARS y USD. Siempre separadas, nunca consolidadas en una sola
- Tipo de cambio: **manual** al registrar cada operación
- Wallet: **calculada** desde cero (suma de movimientos), nunca persistida
- Usuarios: agrupados en un Household. Cada movimiento es **personal** (solo lo ve quien lo cargó) o **compartido** con el household y repartido entre los miembros. Ver "Movimientos personales y compartidos"
- Categorías: por household, no globales

### Tech stack

- Next.js App Router + TypeScript
- Prisma + PostgreSQL
- NextAuth v5 (Credentials, JWT strategy, PrismaAdapter)
- TanStack Query (client fetching + cache invalidation)
- React Hook Form + Zod (formularios y validación)
- shadcn/ui + TailwindCSS
- Framer Motion (animaciones)
- Sonner (toasts)
- decimal.js (aritmética monetaria — nunca usar `number` para plata)

### Arquitectura

- Patrón: Repository → Service → API Route → Client
- Repositories: solo queries Prisma, sin lógica
- Services: lógica de negocio, validan ownership antes de update/delete
- API Routes: usan `apiHandler` wrapper (auth + error handling centralizado)
- DTOs: Zod schemas para validación de input
- `householdId` siempre viene de la sesión JWT, nunca del body del request

---

## Modelo de datos

La fuente de verdad es `prisma/schema.prisma`. Leelo antes de tocar datos.

---

## Estructura de carpetas

```
src/
├── actions/        ← hooks de TanStack Query (api-calls, movements, settings) y server action de idioma
├── app/
│   ├── (auth)/     ← login, register
│   ├── (app)/      ← dashboard, transactions, exchanges, invoices, settings
│   └── api/        ← API routes
├── components/
│   ├── ui/         ← shadcn/ui y piezas base
│   ├── layout/     ← sidebar, bottom-nav, app-shell
│   ├── dashboard/  ← balance, gráficos, templates recurrentes
│   ├── movement/   ← filas y listas de movimientos
│   ├── quick-add/  ← formularios de gasto, ingreso y cambio
│   ├── exchanges/    ← tabla de /exchanges
│   ├── invoices/     ← partes de /invoices
│   ├── settings/     ← partes de /settings
│   ├── summary/    ← resumen por moneda
│   └── transactions/ ← partes de /transactions
├── dtos/           ← schemas Zod
├── i18n/           ← config de next-intl (textos en /messages)
├── lib/
│   ├── hooks/      ← hooks de UI y lógica
│   ├── telegram/   ← bot y comandos
│   ├── pdf/        ← plantilla del PDF de facturas
│   ├── api.ts      ← apiHandler
│   ├── fetch.ts    ← apiFetch
│   ├── money.ts    ← formato de plata
│   ├── date.ts     ← fechas
│   ├── month.ts    ← meses
│   └── query-keys.ts ← claves de cache
├── repositories/   ← queries Prisma
├── services/       ← lógica de negocio
└── types/          ← tipos compartidos
```

---

## Lo que está implementado ✅

1. **Schema Prisma completo** — todas las tablas incluyendo NextAuth
2. **NextAuth v5** — Credentials provider, JWT strategy, PrismaAdapter
3. **Proxy** (`src/proxy.ts`) — rate limit en auth, protección de rutas, redirect a /login
4. **Repositories** — expenses, incomes, exchanges, categories (solo Prisma queries)
5. **Services** — expenses, incomes, exchanges, wallet (lógica + ownership validation)
6. **DTOs** — validación Zod para todos los inputs
7. **API Routes** — CRUD completo para expenses, incomes, exchanges, categories + GET wallet + GET stats/categories + GET stats/monthly
8. **App Shell** — layout responsive con sidebar desktop / bottom nav mobile
9. **Sidebar** — desktop con navegación
10. **Bottom Nav** — mobile pill bar con FAB central (opción C)
11. **QuickAddSheet** — bottom sheet con tabs Gasto / Ingreso / Cambio
12. **ExpenseForm** — formulario con monto, moneda, categoría, descripción
13. **BalanceCard** — balance por moneda en el dashboard
14. **Providers** — TanStack Query + Sonner
15. **Dashboard page** — BalanceCard + ExpensesByCategory + MonthlyEvolution (6 meses) + MovementList
16. **Auth pages** — `/login` y `/register` con RHF + Zod + NextAuth signIn; registro crea o se une a household
17. **IncomeForm** — monto, moneda, descripción, tipo variable/recurrente con selector de día. Comparte `AmountField` y `RecurrenceFields` con ExpenseForm
18. **ExchangeForm** — entregás, cotización y comisión. El monto recibido siempre se calcula (`lib/exchange.ts`), no se edita a mano
19. **Página /transactions** — lista unificada con filtros por tipo (gasto/ingreso/cambio) y moneda (ARS/USD)
20. **/income** — redirige a /transactions?type=income. Los recurrentes de gastos e ingresos se gestionan en el panel "Gestionar" de /transactions
21. **Página /exchanges** — historial de cambios con rate y dirección
22. **/settings/categories** — CRUD completo (ícono, color, nombre) con confirmación de borrado
23. **/settings/household** — ver miembros con avatar, copiar ID de invitación
24. **i18n** — next-intl integrado con language toggle
25. **Ingresos recurrentes** — modelo de templates + auto-sync mensual vía `syncRecurringIncomes` (llamado desde wallet query)
26. **Totales en /transactions** — cards ARS/USD visibles al filtrar por Gasto, Ingreso o Cambio (en Cambio: flujo neto)
27. **Totales en /exchanges** — USD vendidos, USD comprados y cotización promedio de venta
28. **Paginado** — componente `Pagination` reutilizable (chevrons, touch-friendly); aplicado en /exchanges y /transactions
29. **Gastos recurrentes** — mismo patrón template/instancia que ingresos: `isRecurring`, `recurringDay`, `recurringActive`, `recurringSourceId` en `Expense`. Auto-sync en `getWalletBalance`. Se editan, pausan y reanudan desde el panel "Gestionar" de /transactions
30. **Movimiento del mes** — `WalletSummary.month.exchanges` (efecto neto de los cambios sobre cada moneda) + `month.net` (`ingresos − gastos + cambios` por moneda). Muestra cuánto varió el saldo de cada moneda ese mes contando exchanges. Statement por moneda (Ingresos/Gastos/Cambios/Resultado) en `components/summary/currency-statement.tsx` y líneas "Cambios"/"Resultado" en el `/resumen` de Telegram. Sin comisión de exchange (usa `fromAmount`/`toAmount` directo, igual que `getWalletBalance`)
31. **Bot de Telegram** — vinculación en /settings/telegram y comandos en `lib/telegram/commands`
32. **Facturas** — /invoices, con clientes, ítems y datos del emisor en /settings. PDF en inglés (`lib/pdf/invoice-document.tsx`). Ver "Modelo de facturas"
33. **API pública** — `GET /api/v1/summary` con API key, keys en /settings/api. Ver "API pública"
34. **Personal / compartido** — gastos, ingresos y cambios personales o compartidos con reparto, deudas entre miembros y "Saldar deuda". Selector Personal / Hogar en dashboard, /transactions y /exchanges. Ver "Movimientos personales y compartidos"

---

## Movimientos personales y compartidos

- **Personal**: `householdId: null`. Solo lo ve quien lo cargó (`userId`).
- **Compartido**: `householdId` de la sesión. Lo ven todos los miembros. Quien lo cargó es **quien lo pagó o lo cobró**.
- **Por defecto** todo es personal (web y Telegram). En Telegram, `#hogar` lo carga compartido. Desde la vista Hogar, el form arranca en compartido.
- **Reparto**: `ExpenseShare` / `IncomeShare` / `ExchangeShare`, una fila por miembro con `percent` y su parte del monto (`ExchangeShare`: de lo que se dio y de lo que se recibió). Por defecto partes iguales; se ajusta por movimiento. Queda fijo: cambiarlo en uno no toca los otros. Suma 100 y todos son miembros actuales (`lib/split.ts`). El último se lleva el resto del redondeo.
- **Vistas** (`lib/scope.ts`): Personal = `{ userId }` (todo lo que cargué, personal o compartido, por el monto completo). Hogar = `{ householdId }`. Acceso para leer/editar/borrar = `accessWhere(ctx)`: lo compartido del household o lo personal propio. Un filtro de household nunca usa `null` (traería lo personal).
- **Saldo personal = la plata real**: movimientos que cargó el usuario + saldos de deuda recibidos − pagados. Hogar no tiene saldo, solo totales del mes.
- **Deudas** (`lib/debt.ts`, `services/debt.service.ts`): se calculan del reparto y de los `Settlement`, por moneda y por par de miembros. Nunca se guardan. Gasto: cada uno le debe su parte a quien pagó. Ingreso: quien cobró le debe su parte a cada uno. Cambio: las dos cosas, en cada moneda.
- **Saldar deuda**: `Settlement` (`from` paga a `to`). Lo carga cualquiera de las dos partes; sin PATCH. Mueve los dos saldos.
- **Cargado ya saldado** (`settled`): al guardar un compartido se crean sus `Settlement` (con `expenseId` / `incomeId` / `exchangeId`, `onDelete: Cascade`). Se rehacen al editar y se borran con el movimiento; no se borran solos.
- **Permisos**: lo compartido lo edita cualquier miembro (también el reparto). Pasarlo de compartido a personal o al revés, solo quien lo cargó.
- **Recurrentes**: la instancia hereda scope, `userId`, `settled` y reparto del template. `ensureRecurringSynced(ctx)` sincroniza los templates del household y los personales del usuario.
- **Migración**: `npm run db:push` y después `prisma/scripts/personal-movements.sql` (todo lo anterior pasa a personal; guarda los valores viejos en `_legacy_movement_household`).

## Modelo de ingresos recurrentes

Los ingresos recurrentes usan un modelo de **template + instancias**:

- **Template**: `Income` con `isRecurring: true` y `recurringDay`. Actúa como configuración. Se puede pausar (`recurringActive: false`) o reanudar.
- **Instancia**: `Income` con `isRecurring: false` y `recurringSourceId` apuntando al template. Es el ingreso real del mes.
- **Auto-sync**: `incomeService.syncRecurringIncomes(householdId)` crea la instancia del mes actual si no existe. Se llama automáticamente al consultar la wallet. No requiere confirmación manual del usuario.
- **Punto de entrada único**: `ensureRecurringSynced(householdId)` (`services/recurring.service.ts`). Lo llaman `getWalletBalance` / `getWalletSummary` (así Telegram también queda sincronizado) y el layout de `(app)`.
- **Idempotencia**: cada instancia guarda `recurringPeriod` (`"YYYY-MM"`) con `@@unique([recurringSourceId, recurringPeriod])` y se crea con `createMany({ skipDuplicates: true })`. Requests concurrentes no duplican instancias.
- **Query keys**: todas las de wallet salen de `walletKeys` (`lib/query-keys.ts`) y cuelgan de `['wallet']`. Invalidar con `walletKeys.all`.
- **Tests**: Vitest (`npm test`), archivos `src/**/*.test.ts`.

---

## Modelo de facturas

- **Estados guardados**: borrador, emitida, anulada. Pagada, pago parcial y vencida se calculan (`lib/invoice.ts`).
- **Número**: se puede escribir en el borrador (queda reservado). Si está vacío, se asigna al emitir: `INV-` + año + mes + contador, por emisor. `@@unique([userId, number])` y reintento evitan repetidos.
- **Copias fijas**: al emitir se guardan los datos del emisor y del cliente. Una emitida no se edita: se anula y se duplica.
- **Campos personalizados**: cliente y emisor guardan `customFields` (lista de `{ label, value }`), que salen en el PDF.
- **Emisor**: siempre es quien creó la factura. Cada usuario tiene su `IssuerProfile`.
- **Pagos**: al cargarlos se elige crear un ingreso, unir uno que ya existe o no tocar el saldo. Los pagos nunca suman a la wallet, solo los ingresos.
- **Cambios de una factura**: corren con la fila bloqueada (`withLock` en `invoice.service.ts`).
- **Mensuales**: template con `isRecurring: true`. El borrador se crea al listar facturas. `lastGeneratedPeriod` evita duplicados y que vuelva un borrador borrado.

---

## API pública

- **Auth**: header `Authorization: Bearer ek_...`, nunca por query string. Wrapper `apiKeyHandler` (`lib/api.ts`). Rate limit de 60/min por IP en `/api/v1/*` (`proxy.ts`).
- **Keys**: varias por usuario (máx. 10), con nombre. Se guarda el SHA-256 y la key en claro se muestra una sola vez. Revocar = borrar.
- **Alcance**: la key pertenece solo al usuario, no guarda `householdId`. El resumen es **solo la vista personal** del dueño (su plata real). Funciona sin household; las facturas sí necesitan uno.
- **`GET /api/v1/summary?month=YYYY-MM`**: `ingresos/gastos/cambios/deudas/resultado` del mes y `saldo` real por moneda (de `getWalletSummary('personal', …)`), `invoices_pendientes` de las facturas que emitió el usuario (`issued | partial | overdue`, y cuántas `vencidas`) y `updated_at` (última carga suya; editar o borrar no la mueve).
- **Montos como `number`**: única excepción a la regla de plata. Las cuentas se hacen con `Decimal` y se convierten solo al armar la respuesta (`toApiAmount` en `public-summary.service.ts`).

---

## Lo que falta implementar ⏳

- Presupuestos, notificaciones y reportes (ideas a futuro)
- Scope por API key (`personal | household`, elegido al crearla) y deudas en la API pública
- Campo "Pagó" en el form (hoy quien carga un compartido es quien pagó)
- Marcar varios movimientos viejos como compartidos de una vez

---

## Variables de entorno necesarias

```bash
DATABASE_URL="postgresql://..."
AUTH_SECRET=""          # openssl rand -base64 32
AUTH_URL="http://localhost:3000"
```

---

## Reglas críticas del proyecto

- **Nunca usar `number` para montos** — siempre `Decimal` (Prisma) o `decimal.js` (servicios)
- **`householdId` siempre de la sesión** — nunca del body del request. El body solo dice `shared` (y `split` / `settled`)
- **Personal = `householdId` null + `userId`** — lo compartido lleva reparto que suma 100. Las queries usan `scopeWhere` / `accessWhere` (`lib/scope.ts`)
- **Saldo y deudas en un solo lugar** — `computeBalance` (`wallet.service.ts`) y `getDebts` (`debt.service.ts`). Dashboard, Telegram y API los usan, nunca calculan por su cuenta
- **Wallet siempre calculada** — nunca persistir un "saldo actual"
- **Exchanges no tienen PATCH** — se borran y recargan (trazabilidad)
- **DELETE de categoría** — bloquear si tiene gastos asociados (FK error de Prisma)
- **`apiHandler` wrapper** — todas las API routes lo usan, nunca manejar auth/errors inline
- **Ownership check en services** — `getById(id, ctx)` (con `accessWhere`) antes de cualquier update/delete

## Forma de trabajo

- MVP primero: la versión útil más simple
- Evitar complejidad innecesaria
- Cálculos de negocio en el backend
- No duplicar lógica de negocio
