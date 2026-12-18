# wacrm simple

Interfaz tipo chat para wacrm, hecha desde cero (Next.js 16, React 19, Tailwind 4, íconos Lucide; todo libre y de código abierto). Es una PWA: se instala en el celular y en la compu.

No reemplaza a wacrm: usa **la misma base de Supabase y la misma cuenta**, y deja lo avanzado (campañas, flujos, plantillas, equipo) en wacrm completa.

## Qué trae (versión 1)

| Menú | Qué hace |
| --- | --- |
| Hoy | Quién espera respuesta, mensajes sin leer, valor del pipeline, próximos cierres, estado del canal |
| Agente | Chat con Hermes que lee tu CRM (solo lectura) |
| Chats | Bandeja con filtros, conversación en vivo, ventana de 24 h, sugerencia del agente, ficha del contacto |
| Contactos | Búsqueda y lista paginada; abre el chat del contacto |
| Pipeline | Tablero por etapas, mover negocio de etapa, agregar negocios y crear embudos desde plantillas (Talleres y clases, Ventas por WhatsApp, Pedidos) |
| Canales | Estado de WhatsApp (sin mostrar el token) |
| Integrar | Hermes, webhooks y llaves de API (solo vista) |
| Ajustes | Cuenta, instalar la app, cerrar sesión |
| Campañas | 4 plantillas (invitación, recordatorio, reactivar, promoción): eliges plantilla aprobada de Meta y público, ves a cuántos llega y confirmas. El envío lo hace wacrm por tandas y queda en sus Campañas |
| Flujos | 5 plantillas (bienvenida, palabra clave, fuera de horario, contacto nuevo al embudo, botones Sí/No). Se guardan apagadas en las automatizaciones de wacrm y se prenden con un interruptor |

El menú se arma en `src/components/shell/nav.ts`: para sumar un módulo se agrega una línea a su grupo y aparece en escritorio y celular.

## Seguridad

- Todas las lecturas usan tu sesión, así que aplican las mismas reglas (RLS) que en wacrm. No se usa la llave de servicio.
- Los mensajes que escribes en Chats los manda **wacrm** (`/api/whatsapp/send`) con tu misma sesión: mismos permisos, límites y registro.
- Las campañas solo salen cuando presionas **Enviar a N personas**, y si el público cambió entre la revisión y el envío, se detiene y te pide confirmar de nuevo.
- El agente **no puede mandar mensajes ni cambiar datos**: solo recibe una foto de lectura del CRM y devuelve texto. Si te sugiere una respuesta, tú decides si la usas.
- Lo que escriben los clientes se le pasa al agente marcado como texto citado. Aun así, el perfil de Hermes que use esta app debe ir **sin herramientas** (sin terminal, archivos ni navegador): un cliente podría escribir instrucciones en un mensaje.

## Variables (`.env.local`)

Ver `.env.example`. Las dos `NEXT_PUBLIC_` son las mismas de `/root/wacrm/.env.local`.

## Instalar en el VPS (sin tocar /root/wacrm)

```bash
# 1. Código en /root/wacrm-simple, variables
cd /root/wacrm-simple
{ grep -E '^NEXT_PUBLIC_SUPABASE_(URL|ANON_KEY)=' /root/wacrm/.env.local; grep -vE '^NEXT_PUBLIC_SUPABASE_' .env.example; } > .env.local
chmod 600 .env.local
nano .env.local   # completar HERMES_* cuando se confirme el perfil

# 2. Construir y levantar (queda en 127.0.0.1:18952)
docker compose --env-file .env.local up -d --build
curl -sI http://127.0.0.1:18952/login | head -1

# 3. Caddy: respaldo y bloque nuevo
cp /etc/caddy/Caddyfile /etc/caddy/Caddyfile.bak-$(date +%Y%m%d-%H%M)-wacrm-chat
cat deploy/Caddyfile.snippet >> /etc/caddy/Caddyfile
caddy validate --config /etc/caddy/Caddyfile && systemctl reload caddy
```

Requiere el registro A `wacrm-chat.softvibes.cloud → 2.25.231.154` en Hostinger.

## Hermes

`src/lib/hermes.ts` llama a `HERMES_API_URL/chat/completions` (formato OpenAI). El modelo lo pone el perfil de Hermes; aquí solo van la dirección, la llave y el nombre (`HERMES_MODEL`).

## Desarrollo

```bash
npm install
npm run dev    # http://localhost:3100
npm run build
```
