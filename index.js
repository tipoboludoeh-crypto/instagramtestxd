const { IgApiClient } = require('instagram-private-api');
const fs = require('fs'); // opcional, para guardar sesión

const ig = new IgApiClient();

ig.state.generateDevice(process.env.IG_USERNAME || 'xqrxadx'); // emula dispositivo

// Opcional: proxy si usas VPN (para evitar ban por IP)
ig.state.proxyUrl = process.env.PROXY_URL; // ej: 'http://user:pass@ip:port'

// Login
(async () => {
  console.log('🔐 Intentando login...');

  try {
    // Intenta login
    await ig.account.login('xqrxadx', '121206xd');

    console.log('✅ Login OK!');
    console.log(`👤 Conectado como @${ig.state.cookieUserName}`);
    console.log('User ID:', ig.state.cookieDsUserId);

    // Opcional: guarda sesión para reutilizar (evita login cada vez)
    const serialized = await ig.state.serialize();
    delete serialized.request; // no guardar request
    fs.writeFileSync('./session.json', JSON.stringify(serialized));

  } catch (err) {
    console.error('❌ Error en login:', err);
    if (err.response) {
      console.log('Status:', err.response.status);
      console.log('Body:', err.response.body);
    }
    // Si es challenge_required → tendrás que resolver manual (app IG → "Fue usted?")
    process.exit(1);
  }

  const processed = new Set(); // evita re-procesar mensajes

  console.log('📡 Escuchando DMs... Envía !ping en cualquier chat conmigo');

  setInterval(async () => {
    try {
      const inbox = await ig.feed.directInbox().items(); // inbox reciente

      for (const thread of inbox) {
        const threadId = thread.thread_id;

        // Obtiene últimos mensajes
        const threadFeed = ig.feed.directThread(threadId);
        const messages = await threadFeed.items();

        for (const msg of messages.reverse()) { // más nuevos al final
          if (processed.has(msg.item_id)) continue;
          if (msg.user_id === ig.state.cookieDsUserId) continue; // ignora propios

          const text = msg.text || '';
          if (text.startsWith('!')) {
            const cmd = text.slice(1).trim().toLowerCase();
            console.log(`📩 Comando: !${cmd} en thread ${threadId}`);

            if (cmd === 'ping') {
              await ig.entity.directThread(threadId).broadcastText('🏓 Pong!');
              console.log('→ Pong enviado!');
            }

            processed.add(msg.item_id);
          }
        }
      }
    } catch (err) {
      console.error('Error en polling:', err.message);
    }
  }, 12000); // 12 segundos → más lento = menos ban

})();

// Ctrl+C graceful
process.on('SIGINT', async () => {
  console.log('\n👋 Apagando...');
  await ig.account.logout().catch(() => {});
  process.exit(0);
});