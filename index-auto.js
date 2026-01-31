// =============================================
// BOT DE INSTAGRAM - DETECCIÓN AUTOMÁTICA
// =============================================

console.log(`
╔══════════════════════════════════════╗
║    🤖 INSTAGRAM BOT - AUTO THREAD    ║
║    Detecta conversaciones solas      ║
╚══════════════════════════════════════╝
`);

const axios = require('axios');

// CONFIGURACIÓN
const CONFIG = {
    username: 'xqrxadx',
    password: '121206xd',
    prefix: '!',
    pollingInterval: 5000
};

// VARIABLES GLOBALES
let session = {
    userId: null,
    csrfToken: null,
    cookies: {}
};

let isRunning = true;
let threadsEscuchando = new Set(); // Guarda threads ya detectados

// FUNCIÓN PARA FECHA
function fechaActual() {
    return new Date().toLocaleTimeString('es-ES', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
}

// COMANDOS
const COMANDOS = {
    ping: {
        desc: 'Responde pong',
        ejecutar: async (threadId) => {
            await enviarMensaje(threadId, '🏓 Pong!');
            console.log(`[${fechaActual()}] !ping en ${threadId}`);
        }
    },
    
    help: {
        desc: 'Muestra ayuda',
        ejecutar: async (threadId) => {
            let ayuda = '🤖 **COMANDOS:**\\n';
            for (const [cmd, info] of Object.entries(COMANDOS)) {
                ayuda += `**!${cmd}** - ${info.desc}\\n`;
            }
            await enviarMensaje(threadId, ayuda);
        }
    },
    
    holabot: {
        desc: 'Saluda al bot',
        ejecutar: async (threadId) => {
            await enviarMensaje(threadId, '¡Hola humano! 👋\\nSoy un bot de Instagram.\\nUsa **!help** para ver mis comandos.');
        }
    }
};

// LOGIN
async function hacerLogin() {
    console.log(`[${fechaActual()}] 🔐 Conectando...`);
    
    try {
        // 1. Obtener CSRF
        const pagina = await axios.get('https://www.instagram.com/');
        const csrfMatch = pagina.data.match(/csrf_token":"([^"]+)"/);
        if (!csrfMatch) throw new Error('Sin CSRF');
        
        const csrfToken = csrfMatch[1];
        
        // 2. Login
        const datos = new URLSearchParams();
        datos.append('username', CONFIG.username);
        datos.append('enc_password', `#PWD_INSTAGRAM_BROWSER:0:${Math.floor(Date.now()/1000)}:${CONFIG.password}`);
        
        const loginRes = await axios.post(
            'https://www.instagram.com/api/v1/web/accounts/login/ajax/',
            datos,
            {
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                    'X-CSRFToken': csrfToken,
                    'Cookie': `csrftoken=${csrfToken}`,
                    'User-Agent': 'Mozilla/5.0',
                    'Referer': 'https://www.instagram.com/'
                }
            }
        );
        
        if (!loginRes.data.authenticated) {
            throw new Error('Login falló: ' + (loginRes.data.message || ''));
        }
        
        // Extraer sessionid
        let sessionId = '';
        const cookies = loginRes.headers['set-cookie'] || [];
        for (const cookie of cookies) {
            if (cookie.includes('sessionid')) {
                sessionId = cookie.split('sessionid=')[1].split(';')[0];
                break;
            }
        }
        
        if (!sessionId) throw new Error('Sin sessionid');
        
        // Guardar sesión
        session = {
            userId: loginRes.data.userId,
            csrfToken: csrfToken,
            cookies: { sessionid: sessionId, csrftoken: csrfToken }
        };
        
        console.log(`[${fechaActual()}] ✅ Conectado como @${CONFIG.username}`);
        console.log(`[${fechaActual()}] 🆔 User ID: ${session.userId}`);
        console.log(`[${fechaActual()}] 🎯 Prefix: "${CONFIG.prefix}"`);
        console.log(`[${fechaActual()}] 📡 Esperando mensajes...\\n`);
        
        // Enviar mensaje de bienvenida al PRIMER thread que detecte
        setTimeout(async () => {
            const threads = await obtenerInbox();
            if (threads.length > 0) {
                const primerThread = threads[0].thread_id;
                await enviarMensaje(primerThread, 
                    '✅ **Bot conectado**\\n' +
                    '🤖 Estoy listo para responder\\n' +
                    '🎯 Escribe **!help** para ver comandos'
                );
                threadsEscuchando.add(primerThread);
                console.log(`[${fechaActual()}] 💬 Mensaje enviado a thread: ${primerThread}`);
            }
        }, 2000);
        
        return true;
        
    } catch (error) {
        console.error(`[${fechaActual()}] ❌ Error: ${error.message}`);
        return false;
    }
}

// ENVIAR MENSAJE
async function enviarMensaje(threadId, texto) {
    if (!session.cookies.sessionid) return false;
    
    try {
        const cookieStr = `sessionid=${session.cookies.sessionid}; csrftoken=${session.csrfToken}`;
        
        const datos = new URLSearchParams();
        datos.append('action', 'send_item');
        datos.append('thread_ids', `["${threadId}"]`);
        datos.append('client_context', `bot_${Date.now()}`);
        datos.append('_uuid', session.userId);
        datos.append('_csrftoken', session.csrfToken);
        datos.append('item_type', 'text');
        datos.append('text', texto);
        
        await axios.post(
            'https://www.instagram.com/api/v1/direct_v2/threads/broadcast/text/',
            datos,
            {
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                    'Cookie': cookieStr,
                    'X-CSRFToken': session.csrfToken
                }
            }
        );
        
        return true;
    } catch (error) {
        console.error(`[${fechaActual()}] ❌ Error enviando: ${error.message}`);
        return false;
    }
}

// OBTENER INBOX
async function obtenerInbox() {
    if (!session.cookies.sessionid) return [];
    
    try {
        const cookieStr = `sessionid=${session.cookies.sessionid}`;
        
        const res = await axios.get(
            'https://www.instagram.com/api/v1/direct_v2/inbox/?limit=20',
            {
                headers: { 'Cookie': cookieStr }
            }
        );
        
        return res.data?.inbox?.threads || [];
    } catch (error) {
        return [];
    }
}

// OBTENER MENSAJES DE THREAD
async function obtenerMensajesThread(threadId) {
    if (!session.cookies.sessionid) return [];
    
    try {
        const cookieStr = `sessionid=${session.cookies.sessionid}`;
        
        const res = await axios.get(
            `https://www.instagram.com/api/v1/direct_v2/threads/${threadId}/?limit=15`,
            {
                headers: { 'Cookie': cookieStr }
            }
        );
        
        return res.data?.thread?.items || [];
    } catch (error) {
        return [];
    }
}

// PROCESAR COMANDO
async function procesarComando(mensaje, threadId) {
    const texto = mensaje.text || '';
    
    if (!texto.startsWith(CONFIG.prefix)) return false;
    
    const partes = texto.slice(CONFIG.prefix.length).trim().split(/ +/);
    const comando = partes[0].toLowerCase();
    const args = partes.slice(1);
    
    console.log(`[${fechaActual()}] 💬 !${comando} en ${threadId.substring(0, 10)}...`);
    
    if (COMANDOS[comando]) {
        await COMANDOS[comando].ejecutar(threadId, args);
        return true;
    } else {
        await enviarMensaje(threadId, `❌ Comando **!${comando}** no existe\\nUsa **!help**`);
        return false;
    }
}

// ESCANEAR MENSAJES
async function escanearMensajes() {
    try {
        const threads = await obtenerInbox();
        
        for (const thread of threads) {
            const threadId = thread.thread_id;
            
            // Solo procesar threads con actividad reciente (últimos 5 minutos)
            const lastActivity = thread.last_activity_at * 1000;
            const cincoMinutos = 5 * 60 * 1000;
            
            if (Date.now() - lastActivity < cincoMinutos) {
                const mensajes = await obtenerMensajesThread(threadId);
                
                // Buscar mensajes nuevos (últimos 30 segundos)
                const ahora = Date.now();
                const treintaSegundos = 30 * 1000;
                
                const mensajesNuevos = mensajes.filter(msg => {
                    const msgTime = msg.timestamp * 1000;
                    return (ahora - msgTime < treintaSegundos) && 
                           (msg.user_id !== session.userId);
                });
                
                // Procesar cada mensaje nuevo
                for (const msg of mensajesNuevos) {
                    console.log(`[${fechaActual()}] 📩 ${threadId.substring(0, 10)}...: "${msg.text?.substring(0, 30) || '[media]'}"`);
                    
                    // Si es el primer mensaje en este thread, enviar bienvenida
                    if (!threadsEscuchando.has(threadId)) {
                        threadsEscuchando.add(threadId);
                        await enviarMensaje(threadId, 
                            '👋 **¡Hola!**\\n' +
                            'Soy un bot automático.\\n' +
                            'Escribe **!help** para ver comandos.'
                        );
                    }
                    
                    await procesarComando(msg, threadId);
                }
            }
        }
        
    } catch (error) {
        // Ignorar errores temporales
    }
}

// FUNCIÓN PRINCIPAL
async function iniciarBot() {
    console.log(`[${fechaActual()}] 🚀 Iniciando bot...`);
    
    const conectado = await hacerLogin();
    if (!conectado) {
        console.log(`[${fechaActual()}] ❌ Falló conexión. Saliendo.`);
        process.exit(1);
    }
    
    // Bucle principal
    while (isRunning) {
        await escanearMensajes();
        await new Promise(resolve => setTimeout(resolve, CONFIG.pollingInterval));
    }
}

// MANEJAR SALIDA
process.on('SIGINT', () => {
    console.log(`\n[${fechaActual()}] 👋 Apagando...`);
    isRunning = false;
    setTimeout(() => process.exit(0), 1000);
});

// INICIAR
iniciarBot().catch(error => {
    console.error(`[${fechaActual()}] 💥 Error: ${error.message}`);
    process.exit(1);
});