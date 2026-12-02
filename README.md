# WhatsApp Auto Publicador

Publica automáticamente una imagen cada **22 horas** en tu WhatsApp (grupo o chat individual). Solo tienes que dejar las imágenes en la carpeta `images/` y el bot hace el resto.

## Cómo funciona

- Escanea un QR **una sola vez** para vincular tu WhatsApp (igual que WhatsApp Web).
- Cada 22 horas envía la siguiente imagen de la carpeta `images/` (rotación ordenada).
- Guarda el progreso en `state.json`, así que aunque reinicies el bot no repite imágenes.
- Añade o quita imágenes de la carpeta en cualquier momento; no hace falta reiniciar.
- Comandos desde el chat:
  - `!publicar` → publica la siguiente imagen inmediatamente (solo en chats configurados).
  - `!chatid` → responde con el ID del chat para que lo copies en `.env`.

## Requisitos

- Node.js 18 o superior
- Google Chrome / Chromium (whatsapp-web.js lo necesita)

## Instalación

```bash
npm install
cp .env.example .env
```

Edita el archivo `.env`:

```env
WHATSAPP_CHATS=120363012345678902@g.us   # uno o varios IDs separados por coma
INTERVAL_HOURS=22
SEND_ON_START=false
CAPTION=Tu texto opcional
```

> **Para averiguar el ID de un chat:** arranca el bot con un valor provisional, envía `!chatid` en el grupo o chat desde tu teléfono y el bot te responderá con el ID exacto.

## Uso

```bash
npm start
```

1. Aparecerá un QR en la terminal.
2. En tu teléfono: **WhatsApp → Ajustes → Dispositivos vinculados → Vincular dispositivo**.
3. Escanea el QR. La sesión queda guardada en `.wwebjs_auth/` y no tendrás que escanearlo de nuevo.
4. Deja las imágenes en `images/` y listo: se publican solas cada 22 horas.

## Docker (opcional, para dejarlo corriendo 24/7)

```bash
docker compose up -d --build
```

Escanea el QR la primera vez viendo los logs:

```bash
docker compose logs -f
```

## Estructura

```
whatsapp-auto-publicador/
├── src/index.js        # Bot y programador
├── images/             # Pon aquí tus imágenes (.jpg, .jpeg, .png, .webp, .gif)
├── state.json          # Progreso de rotación (se genera solo)
├── .env                # Configuración (se genera desde .env.example)
└── docker-compose.yml
```

## Aviso importante

Este proyecto usa `whatsapp-web.js`, una librería **no oficial** que automatiza WhatsApp Web. WhatsApp no aprueba este tipo de automatización y existe riesgo de que tu número sea bloqueado si envías mensajes masivos o no deseados. Para un uso personal con tus propios grupos el riesgo es bajo, pero úsalo con moderación. La alternativa oficial para empresas es la [WhatsApp Business Cloud API](https://developers.facebook.com/docs/whatsapp/cloud-api) de Meta.
