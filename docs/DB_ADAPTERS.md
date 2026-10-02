# Dónde se guardan los resultados

El juego **no está atado a ninguna base de datos**. La UI solo usa la interfaz `ResultsRepository`
(`src/lib/db/types.ts`); qué hay detrás es un adaptador intercambiable.

```
UI ──► getRepository() ──► adaptador del navegador
                              ├─ local     localStorage (por defecto, sin backend)
                              ├─ supabase  supabase-js directo desde el navegador
                              └─ http ─────► /api/results ──► adaptador del servidor
                                                              ├─ memory    (por defecto, se pierde al reiniciar)
                                                              ├─ postgres  cualquier Postgres
                                                              └─ supabase  con service role key
```

Por defecto no se hace ninguna petición a ningún servicio: todo queda en el navegador.

## Elegir adaptador

Variables en `.env` (ver `.env.example`):

| Quiero…                              | Navegador                           | Servidor                                   |
| ------------------------------------ | ----------------------------------- | ------------------------------------------ |
| Nada de backend (por defecto)        | `NEXT_PUBLIC_DB_ADAPTER=local`      | —                                          |
| Un Postgres propio / local           | `NEXT_PUBLIC_DB_ADAPTER=http`       | `DB_ADAPTER=postgres` + `DATABASE_URL=…`   |
| Supabase desde el servidor           | `NEXT_PUBLIC_DB_ADAPTER=http`       | `DB_ADAPTER=supabase` + `SUPABASE_SERVICE_ROLE_KEY=…` |
| Supabase directo desde el navegador  | `NEXT_PUBLIC_DB_ADAPTER=supabase`   | —                                          |
| Mi propio servicio REST              | `http` + `NEXT_PUBLIC_DB_URL=https://…` | (el que tú quieras)                    |

### Postgres

```bash
pnpm add pg                      # el driver es opcional: solo si usas este adaptador
psql "$DATABASE_URL" -f db/schema.sql
```

El adaptador (`src/lib/db/adapters/postgres.ts`) solo necesita un objeto con
`query(text, values)`; el `Pool` de `pg` lo cumple, y también un wrapper de postgres.js, PGlite, Neon…

### Supabase

Ejecuta `db/schema.sql` en el SQL editor (la tabla se llama `order_game_results`, no choca con tablas existentes)
y activa las políticas RLS comentadas al final del archivo. El login sigue usando Supabase Auth igual que antes.

## Contrato REST (adaptador `http`)

```
POST {url}                                              body: NewGameResult  → 201 GameResult
GET  {url}?view=list&playerId=&mode=&dailyKey=&limit=   → GameResult[]
GET  {url}?view=leaderboard&mode=&dailyKey=&limit=      → LeaderboardEntry[]
```

`/api/results` es una implementación; un backend en Go, Rails o una función serverless puede ser otra.

## Escribir un adaptador propio

Implementa tres métodos y regístralo:

```ts
import type { ResultsRepository } from '@/lib/db'
import { computeLeaderboard } from '@/lib/db/leaderboard'

export const myRepo = (): ResultsRepository => ({
  name: 'mi-servicio',
  async saveResult(r) { /* guarda y devuelve { ...r, id, createdAt } */ },
  async listResults(filter) { /* … */ },
  async getLeaderboard(query) { return computeLeaderboard(await this.listResults(query), query?.limit) },
})
```

- Navegador: añade la fábrica al objeto `factories` de `src/lib/db/index.ts` (o `registerAdapter('nombre', fábrica)`) y usa `NEXT_PUBLIC_DB_ADAPTER=nombre`.
- Servidor: igual en `src/lib/db/server.ts` / `registerServerAdapter`, con `DB_ADAPTER=nombre`.
- Regla: guardar dos veces el reto diario del mismo jugador y día devuelve el primero (idempotente).
- `src/lib/db/adapters/array.ts` sirve de base si tu almacén es un simple array síncrono.

## Límites a tener en cuenta

- **Sin anti-trampas.** El servidor valida el formato y la coherencia del resultado, pero no puede comprobar que
  se jugó de verdad (la solución del reto diario se deriva de la fecha en el cliente). Vale para un ranking casual;
  para uno competitivo habría que mover la comprobación de intentos al servidor.
- **Identidad.** Sin sesión, el jugador es un id anónimo guardado en su navegador (`Invitado ab12`); borrar los datos
  del sitio crea otro jugador. Con sesión se usa el id de la cuenta.
- **Sin reintentos.** Si el guardado falla (offline, backend caído) el resultado se pierde; solo queda en las estadísticas locales.
