// WhatsApp service using whatsapp-web.js
// Note: This requires QR code scanning on first setup

import { Client, LocalAuth } from 'whatsapp-web.js';

let whatsappClient: Client | null = null;
let isReady = false;

export const initializeWhatsApp = async (): Promise<void> => {
  if (whatsappClient) {
    console.log('WhatsApp client already initialized');
    return;
  }

  whatsappClient = new Client({
    authStrategy: new LocalAuth({
      clientId: process.env.WHATSAPP_SESSION_NAME || 'dsaas-session',
    }),
    puppeteer: {
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    },
  });

  whatsappClient.on('qr', (qr) => {
    console.log('QR Code para autenticação do WhatsApp:');
    console.log(qr);
    console.log('Escaneie o QR Code acima com o WhatsApp');
  });

  whatsappClient.on('ready', () => {
    console.log('WhatsApp Client está pronto!');
    isReady = true;
  });

  whatsappClient.on('authenticated', () => {
    console.log('WhatsApp autenticado com sucesso');
  });

  whatsappClient.on('auth_failure', (msg) => {
    console.error('Falha na autenticação do WhatsApp:', msg);
  });

  whatsappClient.on('disconnected', (reason) => {
    console.log('WhatsApp desconectado:', reason);
    isReady = false;
  });

  await whatsappClient.initialize();
};

export const sendWhatsApp = async (
  phoneNumber: string,
  message: string
): Promise<void> => {
  if (!whatsappClient || !isReady) {
    throw new Error('WhatsApp client não está pronto. Execute a inicialização primeiro.');
  }

  try {
    // Format phone number (remove non-digits and add country code if needed)
    let formattedNumber = phoneNumber.replace(/\D/g, '');

    // Add Brazil country code if not present
    if (!formattedNumber.startsWith('55') && formattedNumber.length <= 11) {
      formattedNumber = '55' + formattedNumber;
    }

    // Add @c.us suffix for WhatsApp
    const chatId = formattedNumber + '@c.us';

    await whatsappClient.sendMessage(chatId, message);
    console.log(`WhatsApp enviado para ${phoneNumber}`);
  } catch (error) {
    console.error('Erro ao enviar WhatsApp:', error);
    throw new Error('Falha ao enviar mensagem WhatsApp');
  }
};

export const isWhatsAppReady = (): boolean => {
  return isReady;
};
