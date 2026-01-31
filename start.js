const axios = require('axios');

console.log(`
╔══════════════════════════════╗
║    🤖 BOT INSTAGRAM 2026     ║
║    Sin redirects, headers    ║
║    reales y funciona         ║
╚══════════════════════════════╝
`);

// CONFIG
const USER = 'xqrxadx';
const PASS = '121206xd';

// HEADERS QUE INSTAGRAM ESPERA EN 2026
const HEADERS_REALES = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    'Accept': 'application/json, text/plain, */*',
    'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8',
    'Accept-Encoding': 'gzip, deflate, br',
    'X-IG-App-ID': '936619743392459',
    'X-IG-WWW-Claim': '0',
    'X-ASBD-ID': '129477',
    'X-CSRFToken': '',
    'Origin': 'https://www.instagram.com',
    'Referer': 'https://www.instagram.com/',
    'Sec-Fetch-Dest': 'empty',
    'Sec-Fetch-Mode': 'cors',
    'Sec-Fetch-Site': 'same-origin',
    'Connection': 'keep-alive',
    'TE': 'trailers'
};

// ESTADO
let csrfToken = '';
let sessionId = '';
let dsUserId = '';
let loggedIn = false;

// ========== 1. LOGIN CON HEADERS BUENOS ==========
async function loginInstagram() {
    console.log('🔐 Login con headers 2026...');
    
    try {
        // 1. GET inicial para CSRF
        const page = await axios.get('https://www.instagram.com/', {
            headers: {
                ...HEADERS_REALES,
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
            },
            maxRedirects: 0 // NO seguir redirects
        });
        
        // Buscar CSRF
        let csrf = page.data.match(/csrf_token":"([^"]+)"/)?.[1];
        if (!csrf) {
            // Intentar de cookies
            const cookies = page.headers['set-cookie'] || [];
            for (const cookie of cookies) {
                if (cookie.includes('csrftoken')) {
                    csrf = cookie.split('csrftoken=')[1].split(';')[0];
                    break;
                }
            }
        }
        
        if (!csrf) throw new Error('No CSRF');
        
        csrfToken = csrf;
        console.log('✅ CSRF:', csrf.substring(0, 15) + '...');
        
        // 2. LOGIN POST
        const formData = new URLSearchParams();
        formData.append('username', USER);
        formData.append('enc_password', `#PWD_INSTAGRAM_BROWSER:0:${Math.floor(Date.now()/1000)}:${PASS}`);
        formData.append('queryParams', '{}');
        formData.append('optIntoOneTap', 'false');
        
        const loginRes = await axios.post(
            'https://www.instagram.com/api/v1/web/accounts/login/ajax/',
            formData,
            {
                headers: {
                    ...HEADERS_REALES,
                    'X-CSRFToken': csrfToken,
                    'Content-Type': 'application/x-www-form-urlencoded',
                    'Cookie': `csrftoken=${csrfToken}`,
                    'Referer': 'https://www.instagram.com/'
                },
                maxRedirects: 0, // NO seguir redirects
                validateStatus: (status) => status < 500 // Aceptar 3xx
            }
        );
        
        console.log('📊 Login status:', loginRes.status);
        console.log('📊 Login data:', JSON.stringify(loginRes.data, null, 2));
        
        if (!loginRes.data.authenticated) {
            throw new Error(`Login falló: ${loginRes.data.message || 'Revisa credenciales'}`);
        }
        
        // 3. EXTRAER COOKIES CLAVE
        const cookies = loginRes.headers['set-cookie'] || [];
        console.log('🍪 Cookies recibidas:', cookies.length);
        
        for (const cookie of cookies) {
            const clean = cookie.split(';')[0];
            if (clean.includes('sessionid=')) {
                sessionId = clean.split('sessionid=')[1];
            }
            if (clean.includes('ds_user_id=')) {
                dsUserId = clean.split('ds_user_id=')[1];
            }
        }
        
        if (!sessionId) throw new Error('No sessionid');
        
        loggedIn = true;
        console.log('🎉 Login exitoso!');
        console.log('👤 User ID:', loginRes.data.userId);
        console.log('🍪 Session ID:', sessionId.substring(0, 20) + '...');
        console.log('📊 ds_user_id:', dsUserId || 'N/A');
        
        return true;
        
    } catch (error) {
        console.error('❌ Error login:', error.message);
        if (error.response) {
            console.log('Status:', error.response.status);
            console.log('Headers:', error.response.headers);
            if (error.response.status >= 300 && error.response.status < 400) {
                console.log('🔴 REDIRECT a:', error.response.headers.location);
                console.log('💡 Instagram te está redirigiendo. Posible:');
                console.log('   - Challenge/verificación requerida');
                console.log('   - Sesión expirada');
                console.log('   - IP bloqueada temporalmente');
            }
        }
        return false;
    }
}

// ========== 2. ENVIAR DM SIN REDIRECTS ==========
async function enviarDM(userIdDestino, mensaje) {
    if (!loggedIn) return false;
    
    try {
        const cookieStr = `sessionid=${sessionId}; ds_user_id=${dsUserId}; csrftoken=${csrfToken}`;
        
        const formData = new URLSearchParams();
        formData.append('recipient_users', `[[${userIdDestino}]]`);
        formData.append('action', 'send_item');
        formData.append('client_context', `web_${Date.now()}_${Math.random().toString(36).slice(2)}`);
        formData.append('_uuid', dsUserId || '');
        formData.append('_csrftoken', csrfToken);
        formData.append('item_type', 'text');
        formData.append('text', mensaje);
        
        const res = await axios.post(
            'https://www.instagram.com/api/v1/direct_v2/threads/broadcast/text/',
            formData,
            {
                headers: {
                    ...HEADERS_REALES,
                    'X-CSRFToken': csrfToken,
                    'Content-Type': 'application/x-www-form-urlencoded',
                    'Cookie': cookieStr,
                    'Referer': 'https://www.instagram.com/direct/inbox/'
                },
                maxRedirects: 0, // CLAVE: NO seguir redirects
                validateStatus: (status) => status < 500
            }
        );
        
        if (res.status >= 300 && res.status < 400) {
            console.log('⚠️ Redirect al enviar:', res.headers.location);
            return false;
        }
        
        console.log(`📤 DM enviado a ${userIdDestino}`);
        return true;
        
    } catch (error) {
        console.error('❌ Error enviando DM:', error.message);
        if (error.response?.status >= 300 && error.response?.status < 400) {
            console.log('🔴 REDIRECT detectado:', error.response.headers?.location);
        }
        return false;
    }
}

// ========== 3. LEER INBOX SIN REDIRECTS ==========
async function leerInbox() {
    if (!loggedIn) return [];
    
    try {
        const cookieStr = `sessionid=${sessionId}; ds_user_id=${dsUserId}`;
        
        const res = await axios.get(
            'https://www.instagram.com/api/v1/direct_v2/inbox/?limit=10&thread_message_limit=10',
            {
                headers: {
                    ...HEADERS_REALES,
                    'Cookie': cookieStr,
                    'Referer': 'https://www.instagram.com/direct/inbox/'
                },
                maxRedirects: 0, // CLAVE: NO seguir redirects
                validateStatus: (status) => status < 500
            }
        );
        
        // Si es redirect
        if (res.status >= 300 && res.status < 400) {
            console.log('🔴 Redirect inbox:', res.headers.location);
            return [];
        }
        
        const threads = res.data?.inbox?.threads || [];
        console.log(`📬 Threads encontrados: ${threads.length}`);
        
        // Extraer mensajes simples
        const mensajes = [];
        for (const thread of threads.slice(0, 5)) { // Solo primeros 5
            const items = thread.items || [];
            for (const item of items) {
                if (item.text && item.user_id !== dsUserId) {
                    mensajes.push({
                        threadId: thread.thread_id,
                        senderId: item.user_id,
                        text: item.text,
                        timestamp: item.timestamp
                    });
                }
            }
        }
        
        return mensajes;
        
    } catch (error) {
        console.error('❌ Error inbox:', error.message);
        if (error.response?.status >= 300 && error.response?.status < 400) {
            console.log('🔴 REDIRECT inbox:', error.response.headers?.location);
        }
        return [];
    }
}

// ========== 4. BOT PING-PONG SIMPLE ==========
async function botPingPong() {
    console.log('🚀 Iniciando bot ping-pong...\n');
    
    // 1. Login
    const loginOk = await loginInstagram();
    if (!loginOk) {
        console.log('❌ No se pudo conectar. Saliendo.');
        return;
    }
    
    console.log('\n✅ Bot listo!');
    console.log('📡 Envía "ping" por DM');
    
    // 2. Bucle principal
    while (true) {
        try {
            console.log(`\n[${new Date().toLocaleTimeString()}] 🔍 Chequeando DMs...`);
            
            const mensajes = await leerInbox();
            
            if (mensajes.length === 0) {
                console.log('📭 No hay mensajes nuevos');
            } else {
                console.log(`📩 Mensajes: ${mensajes.length}`);
                
                // Buscar "ping" o "!ping"
                for (const msg of mensajes) {
                    const texto = msg.text.toLowerCase().trim();
                    
                    if (texto === 'ping' || texto === '!ping') {
                        console.log(`🎯 "ping" detectado de ${msg.senderId}`);
                        
                        // Responder
                        await enviarDM(msg.senderId, '🏓 pong!');
                        console.log('✅ Respondido "pong"');
                    }
                }
            }
            
            // Esperar 15 segundos (para no sobrecargar)
            await new Promise(r => setTimeout(r, 15000));
            
        } catch (error) {
            console.error('💥 Error en bucle:', error.message);
            await new Promise(r => setTimeout(r, 30000));
        }
    }
}

// ========== 5. INICIAR ==========
process.on('SIGINT', () => {
    console.log('\n👋 Saliendo...');
    process.exit(0);
});

botPingPong().catch(error => {
    console.error('💥 Error crítico:', error.message);
    process.exit(1);
});