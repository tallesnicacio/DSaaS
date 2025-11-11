import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import prisma from './config/database';
import { connectRedis } from './config/redis';
import { initializeWhatsApp } from './services/whatsappService';
import { errorHandler } from './middleware/errorHandler';

// Routes
import authRoutes from './routes/authRoutes';
import supplierRoutes from './routes/supplierRoutes';
import productRoutes from './routes/productRoutes';
import orderRoutes from './routes/orderRoutes';
import productVariationRoutes from './routes/productVariationRoutes';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files
app.use('/uploads', express.static('uploads'));

// Routes
app.get('/', (req, res) => {
  res.json({
    message: 'DSaaS API - Dropshipping as a Service',
    version: '1.0.0',
    status: 'online',
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/suppliers', supplierRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/variations', productVariationRoutes);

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
