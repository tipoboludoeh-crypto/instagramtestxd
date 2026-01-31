console.log('🚀 DEBUG: Iniciando...');

// 1. Primero probamos axios solo
const axios = require('axios');

async function testAxios() {
    try {
        console.log('📡 Probando conexión a Instagram...');
        const response = await axios.get('https://www.instagram.com/', {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            },
            timeout: 10000
        });
        
        console.log('✅ Instagram responde, status:', response.status);
        console.log('📏 Longitud de respuesta:', response.data.length);
        
        // Buscar csrf token
        const csrfMatch = response.data.match(/csrf_token":"([^"]+)"/);
        if (csrfMatch) {
            console.log('🔑 CSRF Token encontrado en HTML:', csrfMatch[1]);
        }
        
    } catch (error) {
        console.error('❌ Error en axios:', error.message);
        console.error('Código:', error.code);
    }
}

testAxios();