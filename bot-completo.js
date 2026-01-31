const axios = require('axios');
const readline = require('readline');
const EventEmitter = require('events');

// Crear interfaz para input
const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

class InstagramBot extends EventEmitter {
    constructor() {
        super();
        this.session = {
            cookies: {},
            userId: null,
            csrfToken: null,
            loggedIn: false
        };
        this.isRunning = true;
    }

    async question(prompt) {
        return new Promise(resolve => {
            rl.question(prompt, resolve);
        });
    }

    async getInitialCookies() {
        console.log('🔍 Obteniendo cookies iniciales...');
        
        try {
            const response = await axios.get('https://www.instagram.com/', {
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
                },
                timeout: 10000
            });

            // Extraer CSRF token del HTML
            const csrfMatch = response.data.match(/csrf_token":"([^"]+)"/);
            if (csrfMatch) {
                this.session.csrfToken = csrfMatch[1];
                console.log('✅ CSRF Token:', this.session.csrfToken);
            }

            // Guardar cookies iniciales
            const cookies = response.headers['set-cookie'] || [];
            cookies.forEach(cookie => {
                const [keyValue] = cookie.split(';');
                const [key, value] = keyValue.split('=');
                if (key && value) {
                    this.session.cookies[key] = value;
                }
            });

            return true;
        } catch (error) {
            console.error('❌ Error obteniendo cookies:', error.message);
            return false;
        }
    }

    async login(username, password) {
        console.log(`\n🔐 Intentando login como: ${username}`);
        
        if (!this.session.csrfToken) {
            await this.getInitialCookies();
        }

        if (!this.session.csrfToken) {
            throw new Error('No se pudo obtener CSRF token');
        }

        try {
            const formData = new URLSearchParams();
            formData.append('username', username);
            formData.append('enc_password', `#PWD_INSTAGRAM_BROWSER:0:${Math.floor(Date.now() / 1000)}:${password}`);
            formData.append('queryParams', '{}');
            formData.append('optIntoOneTap', 'false');

            // Construir cookie string
            const cookieStr = Object.entries(this.session.cookies)
                .map(([key, value]) => `${key}=${value}`)
                .join('; ');

            const response = await axios.post(
                'https://www.instagram.com/api/v1/web/accounts/login/ajax/',
                formData,
                {
                    headers: {
                        'Content-Type': 'application/x-www-form-urlencoded',
                        'X-CSRFToken': this.session.csrfToken,
                        'Cookie': cookieStr,
                        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                        'Referer': 'https://www.instagram.com/',
                        'X-Requested-With': 'XMLHttpRequest',
                        'X-IG-App-ID': '936619743392459',
                        'X-Instagram-AJAX': '1007616494',
                        'X-ASBD-ID': '129477',
                        'Sec-Fetch-Dest': 'empty',
                        'Sec-Fetch-Mode': 'cors',
                        'Sec-Fetch-Site': 'same-origin'
                    },
                    timeout: 15000,
                    maxRedirects: 0,
                    validateStatus: null
                }
            );

            console.log('\n📊 Respuesta del servidor:');
            console.log('Status:', response.status);
            console.log('Autenticado:', response.data.authenticated);
            
            if (response.data.authenticated) {
                this.session.userId = response.data.userId;
                this.session.loggedIn = true;
                
                // Actualizar cookies
                const newCookies = response.headers['set-cookie'] || [];
                newCookies.forEach(cookie => {
                    const [keyValue] = cookie.split(';');
                    const [key, value] = keyValue.split('=');
                    if (key && value) {
                        this.session.cookies[key] = value;
                    }
                });
                
                console.log('🎉 ¡LOGIN EXITOSO!');
                console.log('User ID:', this.session.userId);
                console.log('Cookies guardadas:', Object.keys(this.session.cookies).length);
                
                this.emit('login_success', this.session);
                return this.session;
            } else {
                console.log('❌ Login falló.');
                if (response.data.message) {
                    console.log('Mensaje:', response.data.message);
                }
                if (response.data.two_factor_required) {
                    console.log('📱 Se requiere autenticación de dos factores');
                }
                if (response.data.checkpoint_url) {
                    console.log('⚠️ Checkpoint requerido');
                }
                return null;
            }
            
        } catch (error) {
            console.error('💥 Error en login:', error.message);
            if (error.response) {
                console.error('Response data:', error.response.data);
            }
            throw error;
        }
    }

    async getUserInfo(username) {
        if (!this.session.loggedIn) {
            throw new Error('No hay sesión activa');
        }

        try {
            const cookieStr = Object.entries(this.session.cookies)
                .map(([key, value]) => `${key}=${value}`)
                .join('; ');

            const response = await axios.get(
                `https://www.instagram.com/api/v1/users/web_profile_info/?username=${username}`,
                {
                    headers: {
                        'Cookie': cookieStr,
                        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                        'X-IG-App-ID': '936619743392459'
                    }
                }
            );

            if (response.data.data && response.data.data.user) {
                const user = response.data.data.user;
                console.log('\n👤 Información de usuario:');
                console.log('ID:', user.id);
                console.log('Username:', user.username);
                console.log('Nombre completo:', user.full_name);
                console.log('Biografía:', user.biography);
                console.log('Seguidores:', user.edge_followed_by?.count || 0);
                console.log('Siguiendo:', user.edge_follow?.count || 0);
                console.log('Publicaciones:', user.edge_owner_to_timeline_media?.count || 0);
                
                return user;
            }
            
            return null;
        } catch (error) {
            console.error('Error obteniendo info:', error.message);
            return null;
        }
    }

    async getInbox() {
        if (!this.session.loggedIn) {
            throw new Error('No hay sesión activa');
        }

        try {
            const cookieStr = Object.entries(this.session.cookies)
                .map(([key, value]) => `${key}=${value}`)
                .join('; ');

            const response = await axios.get(
                'https://www.instagram.com/api/v1/direct_v2/inbox/?persistentBadging=true&folder=&limit=20',
                {
                    headers: {
                        'Cookie': cookieStr,
                        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                        'X-IG-App-ID': '936619743392459'
                    }
                }
            );

            if (response.data && response.data.inbox && response.data.inbox.threads) {
                const threads = response.data.inbox.threads;
                console.log('\n📨 Bandeja de entrada:');
                console.log('Total de conversaciones:', threads.length);
                
                threads.slice(0, 5).forEach((thread, i) => {
                    const participants = thread.users?.map(u => u.username).join(', ') || 'Unknown';
                    const lastMsg = thread.last_permanent_item?.text || 'Sin mensajes';
                    console.log(`${i + 1}. ${participants}: ${lastMsg.substring(0, 50)}...`);
                });
                
                return threads;
            }
            
            return [];
        } catch (error) {
            console.error('Error obteniendo inbox:', error.message);
            return [];
        }
    }

    async sendMessage(threadId, text) {
        if (!this.session.loggedIn) {
            throw new Error('No hay sesión activa');
        }

        try {
            const cookieStr = Object.entries(this.session.cookies)
                .map(([key, value]) => `${key}=${value}`)
                .join('; ');

            const formData = new URLSearchParams();
            formData.append('action', 'send_item');
            formData.append('thread_ids', `["${threadId}"]`);
            formData.append('client_context', `web_${Date.now()}`);
            formData.append('_uuid', this.session.userId || '');
            formData.append('_csrftoken', this.session.csrfToken || '');
            formData.append('item_type', 'text');
            formData.append('text', text);

            const response = await axios.post(
                'https://www.instagram.com/api/v1/direct_v2/threads/broadcast/text/',
                formData,
                {
                    headers: {
                        'Content-Type': 'application/x-www-form-urlencoded',
                        'Cookie': cookieStr,
                        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                        'X-IG-App-ID': '936619743392459',
                        'X-CSRFToken': this.session.csrfToken || ''
                    }
                }
            );

            if (response.data.status === 'ok') {
                console.log('✅ Mensaje enviado!');
                return true;
            } else {
                console.log('❌ Error enviando mensaje:', response.data);
                return false;
            }
        } catch (error) {
            console.error('💥 Error enviando mensaje:', error.message);
            return false;
        }
    }

    async startInteractive() {
        console.log('🤖 BOT INTERACTIVO DE INSTAGRAM');
        console.log('='.repeat(40));
        
        // Pedir credenciales
        const username = await this.question('\n📝 Usuario de Instagram: ');
        const password = await this.question('🔑 Contraseña: ');
        
        console.log('\n🔄 Conectando...\n');
        
        // Intentar login
        const session = await this.login(username, password);
        
        if (!session) {
            console.log('\n❌ No se pudo iniciar sesión. Saliendo...');
            rl.close();
            return;
        }
        
        console.log('\n' + '='.repeat(40));
        console.log('🎯 SESIÓN ACTIVA - MENÚ PRINCIPAL');
        console.log('='.repeat(40));
        
        // Bucle principal interactivo
        while (this.isRunning) {
            console.log('\n📋 OPCIONES:');
            console.log('1. Ver mi información');
            console.log('2. Ver bandeja de entrada');
            console.log('3. Buscar usuario');
            console.log('4. Enviar mensaje');
            console.log('5. Salir');
            
            const option = await this.question('\n👉 Elige una opción (1-5): ');
            
            switch (option.trim()) {
                case '1':
                    await this.getUserInfo(username);
                    break;
                    
                case '2':
                    await this.getInbox();
                    break;
                    
                case '3':
                    const searchUser = await this.question('🔍 Usuario a buscar: ');
                    await this.getUserInfo(searchUser.trim());
                    break;
                    
                case '4':
                    const threadId = await this.question('📝 ID del thread (vacío para probar): ');
                    const message = await this.question('💬 Mensaje a enviar: ');
                    
                    if (threadId.trim()) {
                        await this.sendMessage(threadId.trim(), message.trim());
                    } else {
                        console.log('⚠️ Necesitas un thread ID válido. Usa opción 2 para ver tus conversaciones.');
                    }
                    break;
                    
                case '5':
                    console.log('\n👋 Saliendo...');
                    this.isRunning = false;
                    break;
                    
                default:
                    console.log('❌ Opción no válida. Intenta de nuevo.');
            }
            
            // Pequeña pausa
            await new Promise(resolve => setTimeout(resolve, 500));
        }
        
        rl.close();
        console.log('\n✅ Bot finalizado.');
        process.exit(0);
    }
}

// Función principal
async function main() {
    console.clear();
    
    const bot = new InstagramBot();
    
    // Manejar Ctrl+C
    process.on('SIGINT', () => {
        console.log('\n\n🛑 Ctrl+C detectado. Saliendo...');
        bot.isRunning = false;
        rl.close();
        process.exit(0);
    });
    
    try {
        await bot.startInteractive();
    } catch (error) {
        console.error('\n💥 ERROR CRÍTICO:', error.message);
        rl.close();
        process.exit(1);
    }
}

// Ejecutar
if (require.main === module) {
    main().catch(error => {
        console.error('Error no manejado:', error);
        process.exit(1);
    });
}