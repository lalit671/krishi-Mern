require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');

// Configuration
const config = require('./config/env');
const db = require('./config/database');

// Middleware
const auth = require('./middleware/auth');
const rateLimiter = require('./middleware/rateLimiter');

// Routes
const authRoutes = require('./modules/auth/auth.routes');
const farmRoutes = require('./modules/farm-profile/farm.routes');
const aiRoutes = require('./modules/ai-orchestrator/ai.routes');
const marketplaceRoutes = require('./modules/marketplace/marketplace.routes');
const schemesRoutes = require('./modules/gov-schemes/schemes.routes');
const fieldRoutes = require('./modules/field-intelligence/field.routes');
const mlRoutes = require('./modules/ml/ml.routes');

const app = express();
const PORT = config.PORT;

// ═══════════════════════════════════════════════════════════════════════════
// CORS Configuration
// ═══════════════════════════════════════════════════════════════════════════
const corsOptions = {
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, curl, etc.)
    if (!origin) {
      return callback(null, true);
    }

    // In development, allow any origin
    if (config.NODE_ENV !== 'production') {
      return callback(null, true);
    }

    // In production, check whitelist
    if (config.ALLOWED_ORIGINS.includes(origin)) {
      return callback(null, origin);
    }

    callback(new Error('CORS not allowed for origin: ' + origin));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept', 'Origin'],
  exposedHeaders: ['Authorization', 'X-Total-Count'],
  maxAge: 3600
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions)); // Enable pre-flight for all routes

// ═══════════════════════════════════════════════════════════════════════════
// General Middleware
// ═══════════════════════════════════════════════════════════════════════════
app.set('trust proxy', 1); // Enable trusting the reverse proxy for accurate rate-limiting
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(morgan('combined'));
app.use(rateLimiter);

// ═══════════════════════════════════════════════════════════════════════════
// Health Check
// ═══════════════════════════════════════════════════════════════════════════
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'KRISHI 2.0 Unified Backend',
    timestamp: new Date(),
    uptime: process.uptime(),
    environment: config.NODE_ENV
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// Public Routes (No Authentication Required)
// ═══════════════════════════════════════════════════════════════════════════
app.use('/auth', authRoutes);

// Public API paths
const PUBLIC_API_PATHS = [
  { url: '/api/marketplace/listings', methods: ['GET'] },
  { url: '/api/marketplace/orders', methods: ['GET'] },
  { url: '/api/marketplace/health', methods: ['GET'] },
  { url: '/api/schemes', methods: ['GET'] },
  { url: '/api/schemes/health', methods: ['GET'] },
  { url: '/api/farmers/health', methods: ['GET'] },
  { url: '/api/ai/health', methods: ['GET'] },
  { url: '/api/ai/chat', methods: ['POST'] }, // Auth handled inside controller (guest limit vs full access)
  { url: '/api/field/health', methods: ['GET'] },
  { url: '/api/ml/health', methods: ['GET'] },
  { url: '/api/ml/predict', methods: ['GET'] },
  { url: '/api/farmers', methods: ['POST'] }, // Registration
  { url: '/api/farms', methods: ['POST'] }, // Onboarding
];

// Apply auth middleware with exclusions
app.use(
  auth.unless({
    path: [
      '/health',
      '/auth/login',
      '/auth/signup',
      '/auth/logout',
      ...PUBLIC_API_PATHS,
    ],
  })
);

// ═══════════════════════════════════════════════════════════════════════════
// Protected API Routes (Authentication Required)
// ═══════════════════════════════════════════════════════════════════════════

// Farm Profile Module
app.use('/api', farmRoutes);

// Marketplace Module
app.use('/api/marketplace', marketplaceRoutes);

// AI Orchestrator Module
app.use('/api/ai', aiRoutes);

// Government Schemes Module
app.use('/api/schemes', schemesRoutes);

// Field Intelligence Module
app.use('/api/field', fieldRoutes);

// ML Module
app.use('/api/ml', mlRoutes);

// ═══════════════════════════════════════════════════════════════════════════
// 404 Handler
// ═══════════════════════════════════════════════════════════════════════════
app.use((req, res) => {
  res.status(404).json({
    error: 'Route not found',
    path: req.path,
    method: req.method
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// Global Error Handler
// ═══════════════════════════════════════════════════════════════════════════
app.use((err, req, res, next) => {
  console.error('[Error]', err.message);
  console.error('[Stack]', err.stack);

  if (err.message?.startsWith('CORS')) {
    return res.status(403).json({ error: err.message });
  }

  res.status(500).json({
    error: 'Internal Server Error',
    message: config.NODE_ENV === 'development' ? err.message : undefined,
    stack: config.NODE_ENV === 'development' ? err.stack : undefined
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// Create HTTP Server
// ═══════════════════════════════════════════════════════════════════════════
const server = http.createServer(app);

// Initialize Socket.IO
const socketService = require('./services/socket.service');
socketService.init(server);

// ═══════════════════════════════════════════════════════════════════════════
// Graceful Shutdown
// ═══════════════════════════════════════════════════════════════════════════
process.on('SIGTERM', async () => {
  console.log('\\n[Server] SIGTERM received, shutting down gracefully...');
  server.close(async () => {
    console.log('[Server] HTTP server closed');
    await db.closeAll();
    process.exit(0);
  });
});

process.on('SIGINT', async () => {
  console.log('\\n[Server] SIGINT received, shutting down gracefully...');
  server.close(async () => {
    console.log('[Server] HTTP server closed');
    await db.closeAll();
    process.exit(0);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// Start Server
// ═══════════════════════════════════════════════════════════════════════════
server.listen(PORT, '0.0.0.0', () => {
  console.log('\\n════════════════════════════════════════════════════════════');
  console.log('🚀 KRISHI 2.0 Unified Backend');
  console.log('════════════════════════════════════════════════════════════');
  console.log(`📍 Server running on: http://localhost:${PORT}`);
  console.log(`🌐 Environment: ${config.NODE_ENV}`);
  console.log(`🔐 JWT Secret: ${config.JWT_SECRET ? '✓ Configured' : '✗ Missing'}`);
  console.log(`💾 Farmer DB: ${config.FARMER_DATABASE_URL ? '✓ Connected' : '✗ Missing'}`);
  console.log(`💾 Merchant DB: ${config.MERCHANT_DATABASE_URL ? '✓ Connected' : '✗ Missing'}`);
  console.log(`🤖 ML Engine: ${config.ML_ENGINE_URL}`);
  console.log('\\n📦 Modules Loaded:');
  console.log('   ✓ Authentication');
  console.log('   ✓ Farm Profile');
  console.log('   ✓ Marketplace');
  console.log('   ✓ AI Orchestrator');
  console.log('   ✓ Government Schemes');
  console.log('   ✓ Field Intelligence');
  console.log('\\n🌐 CORS Enabled for:');
  config.ALLOWED_ORIGINS.forEach(origin => console.log(`   • ${origin}`));
  console.log('════════════════════════════════════════════════════════════\\n');
});

module.exports = { app, server };
