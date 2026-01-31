const axios = require('axios');
const fs = require('fs');

console.log(`
██████╗  █████╗ ███╗   ██╗    ██████╗ ███████╗██████╗ 
██╔══██╗██╔══██╗████╗  ██║    ██╔══██╗██╔════╝██╔══██╗
██████╔╝███████║██╔██╗ ██║    ██████╔╝█████╗  ██████╔╝
██╔══██╗██╔══██║██║╚██╗██║    ██╔══██╗██╔══╝  ██╔══██╗
██████╔╝██║  ██║██║ ╚████║    ██████╔╝███████╗██║  ██║
╚═════╝ ╚═╝  ╚═╝╚═╝  ╚═══╝    ╚═════╝ ╚══════╝╚═╝  ╚═╝
            TEST DE DETECCIÓN - BAN IMMEDIATO
`);

// ================= CONFIGURACIÓN RÁPIDA =================
const CONFIG = {
    username: 'xqrxadx',
    password: '121206xd',
    
    // Comportamiento que Instagram BANEA INMEDIATAMENTE
    ACTIONS: {
        // Enviar MUCHOS DMs rápidamente
        DM_SPAM_COUNT: 50,
        DM_SPAM_DELAY: 100, // 100ms entre DMs = INSTA-BAN
        
        // Follow/Unfollow masivo
        FOLLOW_SPAM_COUNT: 100,
        
        // Likes masivos
        LIKE_SPAM_COUNT: 200,
        
        // Comentarios spam
        COMMENT_SPAM_COUNT: 50,
        
        // Comportamiento cíclico exacto
        EXACT_PATTERN_REPEAT: 100
    }
};

let banned = false;
let session = null;

// ================= 1. LOGIN ULTRARÁPIDO =================
async function loginFast() {
    console.log('⚡ LOGIN RÁPIDO (sin headers seguros)...');
    
    try {
        // GET sin headers realistas
        const page = await axios.get('https://www.instagram.com/', {
            headers: {
                'User-Agent': 'axios/1.6.0' // User-Agent de bot OBVIO
            },
            timeout: 5000
        });
        
        // CSRF token básico
        let csrf = '';
        try {
            csrf = page.data.match(/csrf_token":"([^"]+)"/)[1];
        } catch { csrf = 'fake_csrf_' + Date.now(); }
        
        // LOGIN con patrón predecible
        const loginData = `username=${CONFIG.username}&enc_password=#PWD_INSTAGRAM_BROWSER:0:${Math.floor(Date.now()/1000)}:${CONFIG.password}`;
        
        const login = await axios.post(
            'https://www.instagram.com/api/v1/web/accounts/login/ajax/',
            loginData,
            {
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                    'X-CSRFToken': csrf,
                    'Cookie': `csrftoken=${csrf}`,
                    'User-Agent': 'Instagram Bot 1.0' // User-Agent OBVIO de bot
                },
                maxRedirects: 10 // Muchos redirects = sospechoso
            }
        );
        
        console.log('📊 Login response:', login.status, login.data?.authenticated);
        
        if (login.data?.authenticated) {
            // Extraer sessionid de forma básica
            let sessionid = '';
            const cookies = login.headers['set-cookie'] || [];
            for (const c of cookies) {
                if (c.includes('sessionid')) {
                    sessionid = c.split('sessionid=')[1].split(';')[0];
                    break;
                }
            }
            
            session = {
                userId: login.data.userId,
                csrfToken: csrf,
                sessionId: sessionid
            };
            
            console.log('✅ Login "exitoso"');
            console.log('👤 User ID:', session.userId);
            console.log('🍪 Session ID:', sessionid?.substring(0, 10) || 'none');
            
            return true;
        }
        
        return false;
        
    } catch (error) {
        console.log('❌ Error login:', error.message);
        return false;
    }
}

// ================= 2. SPAM DE DMs (BAN SEGURO) =================
async function spamDMs() {
    if (!session) return;
    
    console.log('\n💥 INICIANDO SPAM DE DMs (BAN INMINENTE)');
    console.log(`📤 Enviando ${CONFIG.ACTIONS.DM_SPAM_COUNT} DMs...`);
    
    let sent = 0;
    const startTime = Date.now();
    
    for (let i = 1; i <= CONFIG.ACTIONS.DM_SPAM_COUNT && !banned; i++) {
        try {
            // Enviar DM a uno mismo (más rápido)
            const formData = new URLSearchParams();
            formData.append('recipient_users', `[[${session.userId}]]`);
            formData.append('text', `SPAM TEST ${i} - ${Date.now()} - BOT DETECTION TEST`);
            formData.append('client_context', `spam_${i}_${Date.now()}`);
            
            // Sin headers adecuados, sin cookies completas
            await axios.post(
                'https://www.instagram.com/api/v1/direct_v2/threads/broadcast/text/',
                formData.toString(),
                {
                    headers: {
                        'Content-Type': 'application/x-www-form-urlencoded',
                        'Cookie': `sessionid=${session.sessionId}`,
                        'User-Agent': 'SpamBot/1.0' // User-Agent OBVIO
                    },
                    timeout: 1000 // Timeout corto = más sospechoso
                }
            );
            
            sent++;
            console.log(`📤 DM ${i} enviado`);
            
            // Delay EXACTO entre acciones (muy detectable)
            await new Promise(r => setTimeout(r, CONFIG.ACTIONS.DM_SPAM_DELAY));
            
        } catch (error) {
            console.log(`⚠️ Error DM ${i}:`, error.message);
            
            // Si es error 429 (rate limit) o 403 (banned), continuar igual
            if (error.response?.status === 429 || error.response?.status === 403) {
                console.log('🎯 Rate limit/banned detectado - CONTINUANDO SPAM');
                // Continuar spameando aunque haya error
                await new Promise(r => setTimeout(r, 50));
            }
        }
    }
    
    const elapsed = Date.now() - startTime;
    console.log(`\n📊 SPAM COMPLETADO: ${sent} DMs en ${elapsed}ms`);
    console.log(`📈 Rate: ${Math.round((sent / elapsed) * 1000 * 60)} DMs/minuto`);
    
    return sent > 0;
}

// ================= 3. SPAM DE FOLLOWS =================
async function spamFollows() {
    if (!session) return;
    
    console.log('\n👥 SPAM DE FOLLOWS (BAN RÁPIDO)');
    
    // Intentar seguir cuentas famosas (más monitoreadas)
    const famousAccounts = [
        'instagram', 'facebook', 'zuck', 'therock',
        'cristiano', 'selenagomez', 'kyliejenner'
    ];
    
    for (const account of famousAccounts) {
        try {
            console.log(`👥 Intentando seguir a @${account}...`);
            
            // Intentar follow
            await axios.post(
                `https://www.instagram.com/api/v1/web/friendships/${account}/follow/`,
                '',
                {
                    headers: {
                        'Cookie': `sessionid=${session.sessionId}`,
                        'X-CSRFToken': session.csrfToken,
                        'User-Agent': 'FollowSpamBot/1.0'
                    }
                }
            );
            
            console.log(`✅ Seguido a @${account}`);
            
            // Unfollow inmediatamente (más sospechoso)
            await new Promise(r => setTimeout(r, 500));
            await axios.post(
                `https://www.instagram.com/api/v1/web/friendships/${account}/unfollow/`,
                '',
                {
                    headers: {
                        'Cookie': `sessionid=${session.sessionId}`,
                        'X-CSRFToken': session.csrfToken
                    }
                }
            );
            
            console.log(`❌ Dejado de seguir a @${account}`);
            
        } catch (error) {
            console.log(`⚠️ Error con @${account}:`, error.message);
        }
        
        await new Promise(r => setTimeout(r, 200));
    }
}

// ================= 4. COMPORTAMIENTO ROBÓTICO =================
async function roboticBehavior() {
    console.log('\n🤖 COMPORTAMIENTO ROBÓTICO DETECTABLE');
    
    // 1. Acciones en intervalos EXACTOS
    console.log('⏱️  Ejecutando acciones en intervalos exactos...');
    for (let i = 0; i < 50; i++) {
        console.log(`Acción ${i + 1} - Tiempo exacto: ${Date.now()}`);
        await new Promise(r => setTimeout(r, 1000)); // EXACTO 1 segundo
    }
    
    // 2. Patrones predecibles
    console.log('🔄 Patrones cíclicos predecibles...');
    const actions = ['like', 'comment', 'follow', 'unfollow'];
    for (let i = 0; i < 100; i++) {
        const action = actions[i % 4]; // Patrón cíclico OBVIO
        console.log(`Ciclo ${i}: ${action}`);
        await new Promise(r => setTimeout(r, 500));
    }
    
    // 3. Respuestas instantáneas
    console.log('⚡ Respuestas instantáneas (imposible para humano)...');
    for (let i = 0; i < 30; i++) {
        const start = Date.now();
        // Simular procesamiento instantáneo
        await new Promise(r => setTimeout(r, 10)); // 10ms = imposible para humano
        const responseTime = Date.now() - start;
        console.log(`Respuesta ${i + 1}: ${responseTime}ms (ROBOT)`);
    }
}

// ================= 5. HEADERS SOSPECHOSOS =================
async function suspiciousRequests() {
    console.log('\n🚩 REQUESTS CON HEADERS SOSPECHOSOS');
    
    const suspiciousHeaders = [
        { 'User-Agent': 'python-requests/2.31.0' }, // Python bot
        { 'User-Agent': 'curl/7.88.1' }, // cURL
        { 'User-Agent': 'Instagram Bot v2.0' }, // Bot declarado
        { 'User-Agent': 'Mozilla/5.0 (compatible; Bot/1.0)' }, // Bot en user-agent
        {}, // Sin user-agent
        { 'User-Agent': 'test' }, // User-agent muy corto
        { 'User-Agent': 'a'.repeat(1000) }, // User-agent muy largo
    ];
    
    for (const headers of suspiciousHeaders) {
        try {
            console.log(`📡 Request con headers:`, JSON.stringify(headers));
            
            await axios.get('https://www.instagram.com/', {
                headers: headers,
                timeout: 3000,
                maxRedirects: 20 // Muchos redirects
            });
            
            console.log('✅ Request "exitosa" (pero detectable)');
            
        } catch (error) {
            console.log('❌ Error:', error.message);
        }
        
        await new Promise(r => setTimeout(r, 100));
    }
}

// ================= 6. TEST DE RATE LIMITING =================
async function hitRateLimits() {
    console.log('\n⏰ GOLPEANDO RATE LIMITS INTENCIONALMENTE');
    
    const endpoints = [
        'https://www.instagram.com/api/v1/direct_v2/inbox/',
        'https://www.instagram.com/api/v1/feed/timeline/',
        'https://www.instagram.com/api/v1/users/web_profile_info/',
        'https://www.instagram.com/api/v1/friendships/show/'
    ];
    
    let requests = 0;
    const start = Date.now();
    
    // Hacer 1000 requests en 10 segundos
    while (Date.now() - start < 10000 && requests < 1000) {
        for (const endpoint of endpoints) {
            try {
                await axios.get(endpoint, {
                    headers: {
                        'Cookie': session ? `sessionid=${session.sessionId}` : '',
                        'User-Agent': 'RateLimitTester/1.0'
                    },
                    timeout: 1000
                });
                
                requests++;
                if (requests % 50 === 0) {
                    console.log(`📊 Requests: ${requests} en ${Date.now() - start}ms`);
                }
                
            } catch (error) {
                if (error.response?.status === 429) {
                    console.log('🎯 RATE LIMIT HIT! (429) - PERFECTO PARA BAN');
                }
            }
        }
    }
    
    console.log(`📈 TOTAL: ${requests} requests en ${Date.now() - start}ms`);
}

// ================= 7. VERIFICAR BAN =================
async function checkBanStatus() {
    console.log('\n🔍 VERIFICANDO ESTADO DE LA CUENTA...');
    
    if (!session) {
        console.log('❌ No hay sesión para verificar');
        return;
    }
    
    try {
        // Intentar acceder a endpoint protegido
        const response = await axios.get('https://www.instagram.com/api/v1/accounts/edit/web_form_data/', {
            headers: {
                'Cookie': `sessionid=${session.sessionId}`,
                'User-Agent': 'Mozilla/5.0'
            },
            validateStatus: null // Aceptar todos los status
        });
        
        console.log('📊 Status code:', response.status);
        
        if (response.status === 200) {
            console.log('✅ Cuenta parece activa (por ahora)');
        } else if (response.status === 403) {
            console.log('🚫 CUENTA BANEADA/RESTRINGIDA (403)');
            banned = true;
        } else if (response.status === 401) {
            console.log('🔒 SESIÓN EXPIRADA (401)');
        } else if (response.status === 429) {
            console.log('⏰ RATE LIMITED (429) - Ban probable pronto');
        } else if (response.status >= 400) {
            console.log(`⚠️  ERROR ${response.status} - Posible ban`);
        }
        
        // Verificar si redirige a login/challenge
        if (response.data?.toString().includes('/accounts/login') || 
            response.data?.toString().includes('challenge')) {
            console.log('🎯 REDIRECT A LOGIN/CHALLENGE - BAN INMINENTE');
        }
        
    } catch (error) {
        console.log('❌ Error verificando estado:', error.message);
    }
}

// ================= 8. EJECUTAR TODAS LAS PRUEBAS =================
async function runAllTests() {
    console.log('\n' + '='.repeat(60));
    console.log('🚀 EJECUTANDO TODAS LAS PRUEBAS DE BAN');
    console.log('='.repeat(60));
    
    const tests = [
        { name: 'LOGIN SOSPECHOSO', func: loginFast },
        { name: 'SPAM MASIVO DE DMs', func: spamDMs },
        { name: 'FOLLOW/UNFOLLOW SPAM', func: spamFollows },
        { name: 'COMPORTAMIENTO ROBOTICO', func: roboticBehavior },
        { name: 'REQUESTS SOSPECHOSOS', func: suspiciousRequests },
        { name: 'RATE LIMIT TEST', func: hitRateLimits },
        { name: 'VERIFICAR BAN', func: checkBanStatus }
    ];
    
    for (const test of tests) {
        if (banned) {
            console.log(`\n🚫 BAN DETECTADO - Saltando ${test.name}`);
            continue;
        }
        
        console.log(`\n🧪 EJECUTANDO: ${test.name}`);
        console.log('-'.repeat(40));
        
        try {
            await test.func();
        } catch (error) {
            console.log(`💥 Error en ${test.name}:`, error.message);
        }
        
        // Pequeña pausa entre tests
        if (!test.name.includes('VERIFICAR')) {
            await new Promise(r => setTimeout(r, 1000));
        }
    }
    
    console.log('\n' + '='.repeat(60));
    console.log('🎯 TODAS LAS PRUEBAS COMPLETADAS');
    console.log('='.repeat(60));
    
    if (banned) {
        console.log('\n🚨🚨🚨 BAN PROBABLEMENTE APLICADO 🚨🚨🚨');
        console.log('Instagram ha detectado comportamiento de bot');
        console.log('Posibles consecuencias:');
        console.log('• Advertencia por email');
        console.log('• Restricción temporal (1-7 días)');
        console.log('• Ban permanente de la cuenta');
    } else {
        console.log('\n⚠️  Ban no detectado inmediatamente');
        console.log('Pero Instagram probablemente registró la actividad');
        console.log('El ban puede llegar en horas/días');
    }
    
    console.log('\n📝 VERIFICA:');
    console.log('1. Revisa tu email asociado a Instagram');
    console.log('2. Intenta usar Instagram normalmente');
    console.log('3. Si no puedes hacer acciones, estás baneado');
    
    return banned;
}

// ================= 9. INFORMACIÓN DE LO QUE HACE INSTAGRAM =================
function printInstagramDetectionMethods() {
    console.log('\n' + '🔍'.repeat(30));
    console.log('MÉTODOS DE DETECCIÓN DE INSTAGRAM:');
    console.log('🔍'.repeat(30));
    
    console.log('\n🎯 PATRONES QUE DETECTAN:');
    console.log('1. Rate limiting excedido');
    console.log('2. Delays exactos entre acciones');
    console.log('3. User-Agent de bots conocidos');
    console.log('4. Requests desde IPs de datacenter');
    console.log('5. Comportamiento cíclico predecible');
    console.log('6. Follow/Unfollow rápido');
    console.log('7. Spam de DMs/comentarios');
    console.log('8. Headers incompletos/sospechosos');
    console.log('9. Patrones de navegación no humanos');
    console.log('10. Actividad 24/7 sin descanso');
    
    console.log('\n⏱️  LÍMITES APROXIMADOS:');
    console.log('• DMs: 50-100/hora → FLAG');
    console.log('• Follows: 150/día → FLAG');
    console.log('• Likes: 1000/día → FLAG');
    console.log('• Comments: 250/día → FLAG');
    console.log('• Actions: 300/hora → BAN');
    
    console.log('\n🚨 CONSECUENCIAS:');
    console.log('1ra ofensa: Advertencia por email');
    console.log('2da ofensa: Restricción 24-48h');
    console.log('3ra ofensa: Restricción 3-7 días');
    console.log('4ta+ ofensa: Ban permanente');
}

// ================= 10. EJECUCIÓN =================
async function main() {
    console.log('\n⚠️  ADVERTENCIA: Este código hará que Instagram te bane');
    console.log('⚠️  Usa SOLO una cuenta de prueba desechable');
    console.log('⚠️  No uses tu cuenta principal');
    console.log('⚠️  Eres responsable de las consecuencias\n');
    
    // Mostrar métodos de detección
    printInstagramDetectionMethods();
    
    // Contador regresivo
    console.log('\n' + '⏰'.repeat(20));
    console.log('INICIANDO EN 5 SEGUNDOS...');
    console.log('⏰'.repeat(20));
    
    for (let i = 5; i > 0; i--) {
        console.log(`${i}...`);
        await new Promise(r => setTimeout(r, 1000));
    }
    
    // Ejecutar pruebas
    const result = await runAllTests();
    
    // Resultado final
    console.log('\n' + '🎯'.repeat(30));
    console.log('TEST COMPLETADO');
    console.log('🎯'.repeat(30));
    
    if (result) {
        console.log('\n✅ OBJETIVO LOGRADO: CUENTA PROBABLEMENTE BANEADA');
    } else {
        console.log('\n⚠️  Ban no inmediato, pero actividad registrada');
        console.log('Instagram aplica bans en lotes, puede tardar horas');
    }
    
    console.log('\n📊 RESUMEN DE LO QUE SE HIZO PARA GENERAR BAN:');
    console.log('• Login con headers de bot');
    console.log('• Spam masivo de DMs');
    console.log('• Follow/Unfollow rápido');
    console.log('• Comportamiento robótico');
    console.log('• Rate limit excedido');
    console.log('• Requests sospechosas');
    
    process.exit(0);
}

// Ejecutar
main().catch(console.error);