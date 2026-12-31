# Nochevieja 2026 · `2026.deft.work`

Cielo interactivo compartido en tiempo real para despedir 2026 y dar la bienvenida a 2027:

- **Dedicatorias estelares (`/d/{slug}`)**: cada estrella tiene posición propia en la bóveda nocturna, color de constelación, cápsula opcional sellada hasta medianoche (`00:00`), augurio para 2027, tarjeta OpenGraph dinámica (`/og/{slug}.png`) y postal descargable 9:16 para Stories.
- **Rituales de Nochevieja**: *La Hoguera Silenciosa de 2026* (100 % en cliente), *Las 12 Campanadas* sintetizadas con Web Audio API y *Modo salón* con cuenta atrás gigante translúcida en el firmamento.
- **Observatorio & Moderación (`/admin` / `/stats`)**: trazabilidad viral 100 % sin cookies ni almacenamiento de IPs (árbol genealógico `parent_slug` y Factor K, radar de previsualizaciones de WhatsApp/Telegram, embudo horario en `Europe/Madrid` y gestión/moderación de estrellas).

## Despliegue

1. Copia `.env.example` a `.env` y define `ADMIN_PASSWORD` y `SESSION_SECRET`.
2. Levanta el contenedor (puerto local `5086` → `8000`):

```bash
docker compose up -d --build
```
