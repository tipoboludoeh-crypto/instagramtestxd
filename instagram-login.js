const axios = require('axios');

class InstagramLogin {
    constructor() {
        this.session = {
            cookies: '',
            userId: '',
            csrfToken: ''
        };
    }

    async login(username, password) {
        console.log('🔐 Paso 1: Obteniendo CSRF token...');
        
        // 1. Primera request para obtener cookies
        const initial = await axios.get('https://www.instagram.com/', {
            headers: {
                'User-Agent': 'Instagram 267.0.0.19.301 Android'
            }
        });
        
        // Extraer csrf token de las cookies
        const cookies = initial.headers['set-cookie'];
        const csrfMatch = cookies.find(c => c.includes('csrftoken'));
        const csrfToken = csrfMatch ? csrfMatch.split('=')[1].split(';')[0] : '';
        
        console.log('✅ CSRF Token obtenido:', csrfToken);
        
        // 2. Login POST
        console.log('🔐 Paso 2: Haciendo login...');
        
        const formData = new URLSearchParams();
        formData.append('username', username);
        formData.append('enc_password', `#PWD_INSTAGRAM_BROWSER:0:${Date.now()}:${password}`);
        
        try {
            const loginResponse = await axios.post('https://www.instagram.com/api/v1/web/accounts/login/ajax/', formData, {
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                    'X-CSRFToken': csrfToken,
                    'Cookie': `csrftoken=${csrfToken}`,
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                    'Referer': 'https://www.instagram.com/',
                    'X-Requested-With': 'XMLHttpRequest'
                }
            });
            
            if (loginResponse.data.authenticated) {
                console.log('✅ Login exitoso!');
                console.log('User ID:', loginResponse.data.userId);
                
                // Guardar cookies de la respuesta
                const newCookies = loginResponse.headers['set-cookie'];
                this.session = {
                    cookies: newCookies.join('; '),
                    userId: loginResponse.data.userId,
                    csrfToken: csrfToken
                };
                
                return this.session;
            } else {
                throw new Error('Login falló: ' + JSON.stringify(loginResponse.data));
            }
        } catch (error) {
            console.error('❌ Error en login:', error.response?.data || error.message);
            throw error;
        }
    }
}

module.exports = InstagramLogin;