# Order Game 💎

Juego de deducción inspirado en Wordle: ordena 5 gemas y descubre la combinación secreta en 7 intentos.
Tras cada intento solo se te dice **cuántas están en su posición exacta**, no cuáles.

- **Libre** — partidas ilimitadas con solución aleatoria.
- **Reto diario** — la misma solución para todo el mundo (semilla = fecha UTC); un solo intento de partida al día.
- Arrastra, toca dos gemas para intercambiarlas, o usa las flechas del teclado. Cada gema tiene un símbolo propio (apto para daltonismo).
- Estadísticas locales, ranking, compartir resultado sin spoilers, sonidos sintetizados, tema claro/oscuro.

## Desarrollo

```bash
pnpm install --ignore-workspace
pnpm dev          # http://localhost:3000
```

En desarrollo aparece bajo el tablero una casilla `[dev] ver solución`.

## Autenticación y datos

- **Login/registro**: Supabase Auth (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`). Ver `AUTENTICACION_SUPABASE.md`.
- **Resultados y ranking**: capa de adaptadores independiente de la base de datos (navegador, Postgres, Supabase o cualquier
  servicio REST). Por defecto todo queda en el navegador. Ver [`docs/DB_ADAPTERS.md`](docs/DB_ADAPTERS.md).

## Estructura

```
src/lib/game.ts       reglas puras (puntuación, mezcla, texto para compartir)
src/lib/db/           contrato ResultsRepository + adaptadores + validación
src/app/api/results/  API REST que delega en el adaptador del servidor
src/hooks/useOrderGame.ts   estado y fases de la partida
src/components/       tablero, gemas, modales…
db/schema.sql         esquema SQL (Postgres / Supabase)
```
