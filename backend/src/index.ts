import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import prisma from './config/database';
import { connectRedis } from './config/redis';
import { initializeWhatsApp } from './services/whatsappService';
import { errorHandler } from './middleware/errorHandler';
import {
  helmetConfig,
  globalLimiter,
  authLimiter,
  checkoutLimiter,
  apiLimiter,
  exportLimiter,
  rateLimitLogger,
  configureTrustProxy,
} from './config/security';

// Routes
import authRoutes from './routes/authRoutes';
import supplierRoutes from './routes/supplierRoutes';
import productRoutes from './routes/productRoutes';
// import orderRoutes from './routes/orderRoutes'; // DEPRECATED - usar adminRoutes e publicRoutes
import productVariationRoutes from './routes/productVariationRoutes';
import publicRoutes from './routes/publicRoutes';
import adminRoutes from './routes/adminRoutes';
import supplierPortalRoutes from './routes/supplierPortalRoutes';
import reportRoutes from './routes/reportRoutes';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Trust proxy (for rate limiting behind nginx, cloudflare, etc.)
configureTrustProxy(app);

// Security Middleware
app.use(helmetConfig); // Security headers
app.use(rateLimitLogger); // Log rate limit hits
app.use(globalLimiter); // Global rate limiting

// CORS Configuration
const allowedOrigins = process.env.FRONTEND_URL
  ? process.env.FRONTEND_URL.split(',')
  : ['http://localhost:5173'];

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, Postman, etc.)
    if (!origin) return callback(null, true);

    if (allowedOrigins.some(allowed => origin.startsWith(allowed))) {
      callback(null, true);
    } else {
      console.warn(`⚠️  CORS blocked: ${origin}`);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  exposedHeaders: ['RateLimit-Limit', 'RateLimit-Remaining', 'RateLimit-Reset'],
}));

// Body Parser Middleware
app.use(express.json({ limit: '10mb' })); // Limit JSON body size
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Criar diretórios de upload se não existirem
const uploadsDir = path.join(__dirname, '../uploads');
const proofsDir = path.join(uploadsDir, 'proofs');

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
if (!fs.existsSync(proofsDir)) {
  fs.mkdirSync(proofsDir, { recursive: true });
}

// Serve uploaded files
app.use('/uploads', express.static('uploads'));

// Routes
app.get('/', (req, res) => {
  res.json({
    message: 'DSaaS API - Dropshipping as a Service',
    version: '1.0.0',
    status: 'online',
    environment: process.env.NODE_ENV || 'development',
  });
});

// Health check endpoint (no rate limit)
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
  });
});

// Public routes (with specific rate limiters)
app.use('/api/public', publicRoutes);

// Auth routes with stricter rate limiting
// DEVELOPMENT: Rate limiter desabilitado temporariamente para testes
// TODO: Reativar em produção
app.use('/api/auth', authRoutes); // authLimiter desabilitado temporariamente

// Protected routes with API rate limiter
app.use('/api/admin', apiLimiter, adminRoutes);
app.use('/api/admin/reports', exportLimiter, reportRoutes);
app.use('/api/supplier-portal', apiLimiter, supplierPortalRoutes);
app.use('/api/suppliers', apiLimiter, supplierRoutes);
app.use('/api/products', apiLimiter, productRoutes);
// app.use('/api/orders', orderRoutes); // DEPRECATED - usar adminRoutes e publicRoutes
app.use('/api/variations', apiLimiter, productVariationRoutes);

// Error handling
app.use(errorHandler);

// Initialize services and start server
const startServer = async () => {
  try {
    // Connect to Redis
    await connectRedis();
    console.log('✅ Redis connected');

    // Test database connection
    await prisma.$connect();
    console.log('✅ Database connected');

    // Initialize WhatsApp (optional - can be skipped in dev)
    if (process.env.ENABLE_WHATSAPP === 'true') {
      try {
        await initializeWhatsApp();
        console.log('✅ WhatsApp initialized');
      } catch (error) {
        console.log('⚠️  WhatsApp not initialized (optional feature)');
      }
    }

    app.listen(PORT, () => {
      console.log(`\n🚀 Server running on http://localhost:${PORT}`);
      console.log(`📚 API Docs: http://localhost:${PORT}/api`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

// Handle graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n👋 Shutting down gracefully...');
  await prisma.$disconnect();
  process.exit(0);
});

startServer();
