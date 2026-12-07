# Copias de seguridad de la base de datos

El plan gratis de Supabase **no guarda copias**. Por eso hay una copia semanal propia:

- **Cuándo:** cada domingo a las 2:23 a. m. (hora de Venezuela). También se puede sacar una a mano: GitHub → pestaña **Actions** → “Copia semanal de la base de datos” → **Run workflow**.
- **Qué guarda:** los negocios, todos sus datos (ventas, productos, clientes…), el historial de cambios, las cuentas (con las contraseñas cifradas por Supabase), los pagos y la configuración.
- **Dónde:** en GitHub, en cada ejecución de esa acción (sección *Artifacts*). Se guarda 90 días, así que siempre hay unas 12 copias.
- **Seguridad:** el repositorio es público, así que cada copia va **cifrada con AES-256**. Sin la clave de cifrado no se puede abrir. La copia se saca con el usuario `respaldo` de la base de datos, que **solo puede leer**.
- **Si falla:** GitHub le manda un correo al dueño de la cuenta.

## Los dos secretos (GitHub → Settings → Secrets and variables → Actions)

| Nombre | Qué es |
|---|---|
| `RESPALDO_DB_CLAVE` | Contraseña del usuario `respaldo` de la base de datos (solo lectura). |
| `RESPALDO_CIFRADO` | Clave para cifrar y abrir las copias. **Guárdala también fuera de GitHub** (gestor de contraseñas o papel en un lugar seguro): GitHub no deja volver a verla y sin ella las copias no sirven. |

Para cambiar la contraseña de `respaldo` (por ejemplo, si se filtró): en el panel SQL de Supabase,
`alter role respaldo password 'nueva-clave-larga';` y actualizar el secreto `RESPALDO_DB_CLAVE`.

## Cómo restaurar (con ayuda de Claude o de alguien técnico)

1. Descargar el artefacto de la fecha que se quiere (GitHub → Actions → la ejecución → *Artifacts*) y descomprimir el `.zip`.
2. Abrir la copia con la clave de cifrado:
   `gpg --decrypt orbe-negocios-AAAA-MM-DD.dump.gpg > copia.dump`
3. Ver qué trae: `pg_restore -l copia.dump`
4. Recuperar solo lo necesario. Lo más común es traer los datos de un negocio que se dañaron:
   restaurar la copia en una base de datos **aparte** (por ejemplo, un proyecto de Supabase nuevo o un PostgreSQL local) con
   `pg_restore --no-owner --no-privileges -d "<conexión a la base aparte>" copia.dump`
   y desde ahí copiar las filas de `public.registros` de ese negocio a la base real.
   **Nunca restaurar encima de la base real completa** sin revisar antes: se perderían los cambios hechos después de la copia.

Para daños recientes (menos de 30 días) también está el historial privado `privado.registros_historial`, que guarda la versión anterior de cada registro y es más rápido que una copia.
