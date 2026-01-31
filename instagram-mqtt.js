const mqtt = require('mqtt');
const WebSocket = require('ws');

class InstagramMQTT {
    constructor(session) {
        this.session = session;
        this.mqttClient = null;
        this.connected = false;
    }

    async connect() {
        console.log('📡 Paso 1: Obteniendo endpoint MQTT...');
        
        // Instagram usa un endpoint MQTT over WebSocket especial
        // Necesitamos obtenerlo de su API
        
        // NOTA: En la realidad, Instagram tiene un endpoint fijo pero requiere
        // autenticación específica. Vamos a simular la lógica:
        
        const mqttEndpoint = 'wss://edge-mqtt.facebook.com:443';
        
        console.log('🔌 Conectando a MQTT:', mqttEndpoint);
        
        // 2. Crear cliente MQTT
        this.mqttClient = mqtt.connect(mqttEndpoint, {
            clientId: `instagram_mqtt_${Date.now()}`,
            username: this.session.userId,
            password: this.session.cookies,
            protocolVersion: 3,
            clean: false,
            reconnectPeriod: 1000,
            connectTimeout: 30000
        });
        
        // 3. Event listeners
        this.mqttClient.on('connect', () => {
            console.log('✅ MQTT Conectado!');
            this.connected = true;
            
            // Suscribirse a temas (topics)
            this.subscribeToTopics();
        });
        
        this.mqttClient.on('message', (topic, message) => {
            this.handleMessage(topic, message);
        });
        
        this.mqttClient.on('error', (error) => {
            console.error('❌ Error MQTT:', error);
        });
        
        this.mqttClient.on('close', () => {
            console.log('🔌 MQTT Desconectado');
            this.connected = false;
        });
    }
    
    subscribeToTopics() {
        // Topics de Instagram para mensajes directos
        const topics = [
            '/ig_realtime_sub',
            `/ig_sub_${this.session.userId}`,
            '/ig_message_sync'
        ];
        
        topics.forEach(topic => {
            this.mqttClient.subscribe(topic, { qos: 1 }, (err) => {
                if (!err) {
                    console.log(`✅ Suscrito a: ${topic}`);
                }
            });
        });
    }
    
    handleMessage(topic, message) {
        console.log(`📩 Mensaje recibido [${topic}]:`, message.toString());
        
        try {
            const data = JSON.parse(message.toString());
            
            if (data.type === 'direct_message') {
                console.log('💬 Nuevo DM:', {
                    from: data.from,
                    text: data.text,
                    timestamp: data.timestamp
                });
                
                // Emitir evento para que otros puedan escuchar
                if (this.onMessage) {
                    this.onMessage(data);
                }
            }
        } catch (e) {
            // Mensaje binario o comprimido
            console.log('📦 Mensaje binario recibido');
        }
    }
    
    sendMessage(threadId, text) {
        if (!this.connected) {
            throw new Error('MQTT no conectado');
        }
        
        const message = {
            type: 'direct_message',
            action: 'send_item',
            thread_id: threadId,
            text: text,
            client_context: `web_${Date.now()}`,
            timestamp: Date.now()
        };
        
        // Instagram comprime los mensajes con deflate
        const payload = JSON.stringify(message);
        
        this.mqttClient.publish('/ig_send_message', payload, { qos: 1 }, (err) => {
            if (err) {
                console.error('❌ Error enviando mensaje:', err);
            } else {
                console.log('✅ Mensaje enviado!');
            }
        });
    }
    
    onMessage(callback) {
        this.onMessage = callback;
    }
}

module.exports = InstagramMQTT;