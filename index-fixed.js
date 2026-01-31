const axios = require('axios');

console.log(`
╔══════════════════════════════════════╗
║    🤖 INSTAGRAM BOT - FIX REDIRECTS  ║
║    Max redirects + Headers reales    ║
╚══════════════════════════════════════╝
`);

const CONFIG = {
    username: 'xqrxadx',
    password: '121206xd',
    prefix: '!',
    pollingInterval: 15000
};

let session = {
    userId: null,
    csrfToken: null,
    cookies: {},
    dsUserId: null,
    sessionId: null
};

let isRunning = true;
let threadsEscuchando = new Set();

function fechaActual() {
    return new Date().toLocaleTimeString('es-ES', {
        hour: '2-digit', minute: '2-digit', second: '2-digit'
    });
}

const COMANDOS = {
    ping: async (threadId) => {
        await enviarMensaje(threadId, '🏓 Pong!');
        console.log(`[${fechaActual()}] !ping → Pong en ${threadId}`);
    }
};

// HEADERS BASE PARA TODAS LAS PETICIONES
const BASE_HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    'Accept': '*/*',
    'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8',
    'X-IG-App-ID': '936619743392459',
    'X-IG-WWW-Claim': '0',
    'X-ASBD-ID': '129477',
    'Origin': 'https://www.instagram.com',
    'Sec-Fetch-Site': 'same-origin',
    'Sec-Fetch-Mode': 'cors',
    'Sec-Fetch-Dest': 'empty'
};

async function hacerLogin() {
    console.log(`[${fechaActual()}] 🔐 Intentando login...`);

    try {
        // GET inicial con headers reales
        const initial = await axios.get('https://www.instagram.com/', {
            headers: {
                ...BASE_HEADERS,
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
                'Upgrade-Insecure-Requests': '1'
            },
            maxRedirects: 5,
            validateStatus: status => status < 400
        });

        let csrfToken = initial.data.match(/"csrf_token":"([^"]+)"/)?.[1];
        if (!csrfToken) {
            const csrftokenCookie = initial.headers['set-cookie']?.find(c => c.includes('csrftoken'))?.match(/csrftoken=([^;]+)/)?.[1];
            if (csrftokenCookie) csrfToken = csrftokenCookie;
        }
        if (!csrfToken) throw new Error('No CSRF token');

        console.log(`[${fechaActual()}] CSRF: ${csrfToken.substring(0,10)}...`);

        // Login
        const loginData = new URLSearchParams();
        loginData.append('username', CONFIG.username);
        loginData.append('enc_password', `#PWD_INSTAGRAM_BROWSER:0:${Math.floor(Date.now()/1000)}:${CONFIG.password}`);
        loginData.append('queryParams', '{}');
        loginData.append('optIntoOneTap', 'false');

        const loginRes = await axios.post(
            'https://www.instagram.com/api/v1/web/accounts/login/ajax/',
            loginData.toString(),
            {
                headers: {
                    ...BASE_HEADERS,
                    'Content-Type': 'application/x-www-form-urlencoded',
                    'X-CSRFToken': csrfToken,
                    'Referer': 'https://www.instagram.com/',
                    'Cookie': initial.headers['set-cookie']?.map(c => c.split(';')[0]).join('; ') || `csrftoken=${csrfToken}`
                },
                maxRedirects: 0, // NO seguir redirects en login
                validateStatus: status => status < 500
            }
        );

        if (!loginRes.data.authenticated) {
            throw new Error(`Login falló: ${loginRes.data.message || JSON.stringify(loginRes.data)}`);
        }

        // Extraer cookies
        const setCookies = loginRes.headers['set-cookie'] || [];
        const sessionId = setCookies.find(c => c.includes('sessionid'))?.match(/sessionid=([^;]+)/)?.[1];
        const dsUserId = setCookies.find(c => c.includes('ds_user_id'))?.match(/ds_user_id=([^;]+)/)?.[1];

        if (!sessionId) throw new Error('No sessionid');

        session = {
            userId: loginRes.data.userId,
            csrfToken,
            cookies: { sessionid: sessionId, csrftoken: csrfToken, ds_user_id: dsUserId },
            dsUserId,
            sessionId
        };

        console.log(`[${fechaActual()}] ✅ Login OK! User: ${session.userId}`);
        console.log(`[${fechaActual()}] 🍪 Session ID: ${sessionId.substring(0,15)}...`);
        
        return true;

    } catch (err) {
        console.error(`[${fechaActual()}] ❌ Error login: ${err.message}`);
        if (err.response) {
            console.log('Status:', err.response.status);
            console.log('Headers:', err.response.headers);
            if (err.response.status >= 300 && err.response.status < 400) {
                console.log('Redirect location:', err.response.headers.location);
            }
        }
        return false;
    }
}

async function enviarMensaje(threadId, texto) {
    if (!session.sessionId) return false;

    try {
        const cookieStr = `sessionid=${session.sessionId}; csrftoken=${session.csrfToken}; ds_user_id=${session.dsUserId}`;

        const datos = new URLSearchParams();
        datos.append('action', 'send_item');
        datos.append('thread_ids', `["${threadId}"]`);
        datos.append('client_context', `bot_${Date.now()}_${Math.random().toString(36).slice(2,9)}`);
        datos.append('_uuid', session.userId);
        datos.append('_csrftoken', session.csrfToken);
        datos.append('item_type', 'text');
        datos.append('text', texto);

        await axios.post(
            'https://www.instagram.com/api/v1/direct_v2/threads/broadcast/text/',
            datos.toString(),
            {
                headers: {
                    ...BASE_HEADERS,
                    'Content-Type': 'application/x-www-form-urlencoded',
                    'Cookie': cookieStr,
                    'X-CSRFToken': session.csrfToken,
                    'Referer': 'https://www.instagram.com/direct/inbox/'
                },
                maxRedirects: 0,
                validateStatus: status => status < 500
            }
        );

        console.log(`[${fechaActual()}] 📤 Mensaje enviado a ${threadId}`);
        return true;
    } catch (err) {
        console.error(`[${fechaActual()}] ❌ Error enviando: ${err.message}`);
        if (err.response?.status >= 300 && err.response?.status < 400) {
            console.log('Redirect en envío:', err.response.headers?.location);
        }
        return false;
    }
}

async function obtenerInbox() {
    if (!session.sessionId) return [];

    try {
        const cookieStr = `sessionid=${session.sessionId}; ds_user_id=${session.dsUserId}; csrftoken=${session.csrfToken}`;

        const res = await axios.get(
            'https://www.instagram.com/api/v1/direct_v2/inbox/?persistentBadging=true&limit=10',
            {
                headers: {
                    ...BASE_HEADERS,
                    'Cookie': cookieStr,
                    'Referer': 'https://www.instagram.com/direct/inbox/',
                    'X-CSRFToken': session.csrfToken
                },
                maxRedirects: 0, // CLAVE: No seguir redirects
                validateStatus: status => status < 500
            }
        );

        // Si es redirect (3xx status)
        if (res.status >= 300 && res.status < 400) {
            console.log(`[${fechaActual()}] ⚠️ Redirect inbox (${res.status}): ${res.headers.location || 'sin location'}`);
            
            // Si es redirect a login, sesión expiró
            if (res.headers.location?.includes('/accounts/login')) {
                console.log(`[${fechaActual()}] 🔄 Sesión expirada, necesita relogin`);
                return [];
            }
            return [];
        }

        return res.data?.inbox?.threads || [];
    } catch (err) {
        // Manejar error de redirect específicamente
        if (err.response?.status >= 300 && err.response?.status < 400) {
            console.log(`[${fechaActual()}] 🔄 Redirect inbox: ${err.response.status} → ${err.response.headers?.location || '?'}`);
            
            if (err.response.headers?.location?.includes('/challenge')) {
                console.log(`[${fechaActual()}] ⚠️ Instagram pide verificación/challenge`);
                console.log(`[${fechaActual()}] 💡 Abre Instagram en browser y confirma "¿Fuiste tú?"`);
            }
        } else {
            console.error(`[${fechaActual()}] ❌ Error inbox: ${err.message}`);
        }
        return [];
    }
}

async function obtenerMensajesThread(threadId) {
    if (!session.sessionId) return [];

    try {
        const cookieStr = `sessionid=${session.sessionId}; ds_user_id=${session.dsUserId}; csrftoken=${session.csrfToken}`;

        const res = await axios.get(
            `https://www.instagram.com/api/v1/direct_v2/threads/${threadId}/?limit=10`,
            {
                headers: {
                    ...BASE_HEADERS,
                    'Cookie': cookieStr,
                    'Referer': 'https://www.instagram.com/direct/inbox/',
                    'X-CSRFToken': session.csrfToken
                },
                maxRedirects: 0, // CLAVE: No seguir redirects aquí
                validateStatus: status => status < 500 // Aceptar 3xx para detectarlos
            }
        );

        // Detectar redirect
        if (res.status >= 300 && res.status < 400) {
            console.log(`[${fechaActual()}] 🔄 Redirect thread ${threadId}: ${res.status}`);
            console.log(`[${fechaActual()}] Location: ${res.headers.location || 'none'}`);
            
            // Si es challenge
            if (res.headers.location?.includes('/challenge')) {
                console.log(`[${fechaActual()}] ⚠️ CHALLENGE REQUERIDO!`);
                console.log(`[${fechaActual()}] 💡 Ve a Instagram y confirma la actividad`);
            }
            
            return [];
        }

        return res.data?.thread?.items || [];
    } catch (err) {
        // Error específico de redirect
        if (err.response?.status >= 300 && err.response?.status < 400) {
            console.log(`[${fechaActual()}] 🔄 Redirect en thread ${threadId}: ${err.response.status}`);
            
            // Si el error es "Max redirects exceeded", es loop
            if (err.message.includes('Max redirects')) {
                console.log(`[${fechaActual()}] 🔄 LOOP DE REDIRECT detectado`);
                console.log(`[${fechaActual()}] 💡 Posibles causas:`);
                console.log(`[${fechaActual()}]   1. Sesión expirada`);
                console.log(`[${fechaActual()}]   2. Instagram bloqueó la API`);
                console.log(`[${fechaActual()}]   3. Necesitas verificar en browser`);
            }
        } else {
            console.error(`[${fechaActual()}] ❌ Error mensajes thread: ${err.message}`);
        }
        return [];
    }
}

async function procesarComando(mensaje, threadId) {
    const texto = mensaje.text || '';
    if (!texto.startsWith(CONFIG.prefix)) return false;

    const partes = texto.slice(CONFIG.prefix.length).trim().split(/\s+/);
    const comando = partes[0].toLowerCase();

    console.log(`[${fechaActual()}] 💬 Comando: !${comando} en ${threadId}`);

    if (COMANDOS[comando]) {
        await COMANDOS[comando](threadId);
        return true;
    } else {
        await enviarMensaje(threadId, `❌ Comando !${comando} no existe. Prueba !ping`);
        return false;
    }
}

async function escanearMensajes() {
    try {
        console.log(`[${fechaActual()}] 🔍 Escaneando inbox...`);
        const threads = await obtenerInbox();

        if (threads.length === 0) {
            console.log(`[${fechaActual()}] 📭 No hay threads o sesión expiró`);
            return;
        }

        console.log(`[${fechaActual()}] 📂 Threads encontrados: ${threads.length}`);

        for (const thread of threads.slice(0, 3)) { // Solo primeros 3 para no sobrecargar
            const threadId = thread.thread_id;
            const lastActivity = thread.last_activity_at * 1000;

            // Solo threads con actividad reciente (5 minutos)
            if (Date.now() - lastActivity < 5 * 60 * 1000) {
                console.log(`[${fechaActual()}] 📖 Leyendo thread: ${threadId.substring(0, 15)}...`);
                
                const mensajes = await obtenerMensajesThread(threadId);

                if (mensajes.length === 0) {
                    console.log(`[${fechaActual()}] 📭 No se pudieron leer mensajes (posible redirect)`);
                    continue;
                }

                console.log(`[${fechaActual()}] 📊 Mensajes en thread: ${mensajes.length}`);

                const ahora = Date.now();
                const mensajesNuevos = mensajes.filter(msg => {
                    const msgTime = msg.timestamp * 1000;
                    return (ahora - msgTime < 120000) && // últimos 2 minutos
                           (msg.user_id !== session.userId); // no mensajes del bot
                });

                if (mensajesNuevos.length > 0) {
                    console.log(`[${fechaActual()}] 🎯 Mensajes nuevos: ${mensajesNuevos.length}`);
                }

                for (const msg of mensajesNuevos) {
                    console.log(`[${fechaActual()}] 📩 Nuevo: "${msg.text?.substring(0, 40) || '[media]'}"`);

                    if (!threadsEscuchando.has(threadId)) {
                        threadsEscuchando.add(threadId);
                        console.log(`[${fechaActual()}] 👋 Primer mensaje en este thread`);
                        await enviarMensaje(threadId, 
                            '👋 ¡Hola! Soy un bot automático.\nEscribe **!ping** para probar.'
                        );
                    }

                    await procesarComando(msg, threadId);
                }
            }
        }

    } catch (err) {
        console.error(`[${fechaActual()}] 💥 Error en escaneo: ${err.message}`);
    }
}

async function iniciarBot() {
    console.log(`[${fechaActual()}] 🚀 Iniciando bot Instagram`);
    console.log(`[${fechaActual()}] 👤 Usuario: ${CONFIG.username}`);
    console.log(`[${fechaActual()}] 🎯 Prefix: "${CONFIG.prefix}"\n`);

    const conectado = await hacerLogin();
    if (!conectado) {
        console.log(`[${fechaActual()}] ❌ No se pudo conectar. Saliendo.`);
        process.exit(1);
    }

    console.log(`[${fechaActual()}] ✅ Bot listo!`);
    console.log(`[${fechaActual()}] 📡 Envía un mensaje a @${CONFIG.username} y escribe !ping`);
    console.log(`[${fechaActual()}] 🔄 Polling cada ${CONFIG.pollingInterval/1000}s\n`);

    // Bucle principal
    while (isRunning) {
        await escanearMensajes();
        await new Promise(r => setTimeout(r, CONFIG.pollingInterval));
    }
}

// Manejar Ctrl+C
process.on('SIGINT', () => {
    console.log(`\n[${fechaActual()}] 👋 Apagando bot...`);
    isRunning = false;
    setTimeout(() => process.exit(0), 1000);
});

// Manejar errores no capturados
process.on('uncaughtException', (err) => {
    console.error(`[${fechaActual()}] 💥 ERROR NO CAPTURADO: ${err.message}`);
});

// Iniciar
iniciarBot().catch(err => {
    console.error(`[${fechaActual()}] 💥 Error crítico: ${err.message}`);
    process.exit(1);
});