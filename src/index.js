require('dotenv').config();

const fs = require('fs');
const path = require('path');
const qrcode = require('qrcode-terminal');
const { Client, LocalAuth, MessageMedia } = require('whatsapp-web.js');

const ROOT = path.join(__dirname, '..');
const IMAGES_DIR = path.join(ROOT, 'images');
const STATE_FILE = path.join(ROOT, 'state.json');

const CHATS = (process.env.WHATSAPP_CHATS || '')
  .split(',')
  .map((c) => c.trim())
  .filter(Boolean);
const INTERVAL_MS = parseFloat(process.env.INTERVAL_HOURS || '22') * 60 * 60 * 1000;
const SEND_ON_START = (process.env.SEND_ON_START || 'false') === 'true';
const CAPTION = process.env.CAPTION || '';
const FORCE_COMMAND = process.env.FORCE_COMMAND || '!publicar';

const IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];

function log(...args) {
  console.log(`[${new Date().toISOString()}]`, ...args);
}

function listImages() {
  if (!fs.existsSync(IMAGES_DIR)) {
    return [];
  }
  return fs
    .readdirSync(IMAGES_DIR)
    .filter((file) => IMAGE_EXTENSIONS.includes(path.extname(file).toLowerCase()))
    .sort();
}

function loadState() {
  try {
    return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
  } catch {
    return { lastIndex: -1 };
  }
}

function saveState(state) {
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));
}

function pickNextImage() {
  const images = listImages();
  if (images.length === 0) {
    return null;
  }
  const state = loadState();
  state.lastIndex = (state.lastIndex + 1) % images.length;
  saveState(state);
  return path.join(IMAGES_DIR, images[state.lastIndex]);
}

async function publishNextImage(client) {
  const images = listImages();
  if (images.length === 0) {
    log(`No hay imágenes en "${IMAGES_DIR}". Añade archivos .jpg, .png, .webp o .gif.`);
    return;
  }

  const imagePath = pickNextImage();
  log(`Publicando: ${path.basename(imagePath)} a ${CHATS.length} chat(s)`);

  const media = MessageMedia.fromFilePath(imagePath);

  for (const chatId of CHATS) {
    try {
      await client.sendMessage(chatId, media, { caption: CAPTION || undefined });
      log(`Enviada a ${chatId}`);
    } catch (err) {
      log(`Error enviando a ${chatId}:`, err.message);
    }
  }
}

function schedulePublishes(client) {
  log(`Programador activo: 1 publicación cada ${INTERVAL_MS / 3600000} horas.`);
  if (SEND_ON_START) {
    publishNextImage(client);
  }
  setInterval(() => publishNextImage(client), INTERVAL_MS);
}

const client = new Client({
  authStrategy: new LocalAuth({ dataPath: path.join(ROOT, '.wwebjs_auth') }),
  puppeteer: {
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  },
});

client.on('qr', (qr) => {
  console.log('\nEscanea este QR desde WhatsApp (Ajustes > Dispositivos vinculados > Vincular dispositivo):\n');
  qrcode.generate(qr, { small: true });
});

client.on('ready', () => {
  log('WhatsApp conectado. Bot listo.');
  if (CHATS.length === 0) {
    log('AVISO: no has configurado WHATSAPP_CHATS en el archivo .env');
  }
  schedulePublishes(client);
});

client.on('message', async (message) => {
  const body = (message.body || '').trim().toLowerCase();

  if (body === '!chatid') {
    await message.reply(`El ID de este chat es: ${message.from}`);
    return;
  }

  if (body === FORCE_COMMAND.toLowerCase()) {
    log(`Comando ${FORCE_COMMAND} recibido en ${message.from}`);
    if (CHATS.includes(message.from)) {
      await publishNextImage(client);
    } else {
      await message.reply('Este chat no está configurado para publicaciones automáticas.');
    }
  }
});

client.on('auth_failure', (err) => log('Fallo de autenticación:', err));

client.on('disconnected', (reason) => {
  log('Cliente desconectado:', reason);
  log('Reiniciando...');
  client.initialize();
});

process.on('unhandledRejection', (err) => log('Error no controlado:', err));

if (!fs.existsSync(IMAGES_DIR)) {
  fs.mkdirSync(IMAGES_DIR, { recursive: true });
  log(`Carpeta de imágenes creada en ${IMAGES_DIR}`);
}

log('Iniciando bot de WhatsApp...');
client.initialize();
