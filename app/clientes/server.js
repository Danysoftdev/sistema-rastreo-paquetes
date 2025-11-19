// app/clientes/server.js
const express = require('express');
const helmet = require('helmet')
const mongoose = require('mongoose');
const client = require('prom-client');

const app = express();

// Seguridad HTTP
app.use(helmet());
app.disable('x-powered-by');

app.use(express.json());

// --- Métricas Prometheus ---
const collectDefaultMetrics = client.collectDefaultMetrics;
collectDefaultMetrics();

const httpRequestDurationMs = new client.Histogram({
  name: 'http_request_duration_ms',
  help: 'Duración de las solicitudes HTTP en ms',
  labelNames: ['method', 'route', 'code'],
  buckets: [50, 100, 300, 500, 1000, 2000]
});

// Middleware para medir duración
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const delta = Date.now() - start;
    httpRequestDurationMs
      .labels(req.method, req.route ? req.route.path : req.path, res.statusCode)
      .observe(delta);
  });
  next();
});

// --- Conexión MongoDB ---
const mongoUri = process.env.MONGO_URI; 
mongoose
  .connect(mongoUri)
  .then(() => {
    console.log('✅ MongoDB conectado a', mongoUri);
  })
  .catch((err) => {
    console.error('❌ Error conectando a MongoDB:', err.message);
    process.exit(1);
  });
  
// --- Modelo Pedido ---
const pedidoSchema = new mongoose.Schema({
  trackingId: { type: String, unique: true },
  estado: { type: String, default: 'CREADO' },
  clienteEmail: { type: String },
  ultimaActualizacion: { type: Date, default: Date.now }
});

const Pedido = mongoose.model('Pedido', pedidoSchema);

// Modo (para logs solamente)
const modo = process.env.API_MODE || 'general';

// Rutas para CLIENTES (solo consulta)
app.get('/clientes/pedidos/:trackingId', async (req, res) => {
  try {
    const pedido = await Pedido.findOne({ trackingId: req.params.trackingId });
    if (!pedido) return res.status(404).json({ error: 'Pedido no encontrado' });
    return res.json({
      trackingId: pedido.trackingId,
      estado: pedido.estado,
      ultimaActualizacion: pedido.ultimaActualizacion
    });
  } catch (err) {
    return res.status(500).json({ error: 'Error interno' });
  }
});

// Endpoint de métricas
app.get('/metrics', async (req, res) => {
  res.set('Content-Type', client.register.contentType);
  res.end(await client.register.metrics());
});

// Salud
app.get('/health', (req, res) => {
  res.json({ status: 'ok', mode: modo });
});

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`API CLIENTES escuchando en puerto ${port}`);
});
