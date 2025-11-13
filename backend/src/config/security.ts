import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { Request, Response, NextFunction } from 'express';

/**
 * Helmet configuration for security headers
 */
export const helmetConfig = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"], // Allow inline styles for React
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:", "blob:"], // Allow images from HTTPS and data URLs
      connectSrc: ["'self'", process.env.FRONTEND_URL || 'http://localhost:5173'],
      fontSrc: ["'self'", "data:"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'none'"],
    },
  },
  crossOriginEmbedderPolicy: false, // Allow embedding (for PDFs, etc.)
  crossOriginResourcePolicy: { policy: "cross-origin" }, // Allow cross-origin resources
});

/**
 * Global rate limiter - applies to all routes
 * 100 requests per 15 minutes per IP
 */
export const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: {
    error: 'Muitas requisições deste IP, tente novamente mais tarde.',
    retryAfter: '15 minutos'
  },
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  // Skip rate limiting for certain IPs (optional)
  skip: (req: Request) => {
    // Skip rate limiting for localhost in development
    if (process.env.NODE_ENV === 'development') {
      const ip = req.ip || req.socket.remoteAddress;
      return ip === '::1' || ip === '127.0.0.1' || ip === '::ffff:127.0.0.1';
    }
    return false;
  },
});

/**
 * Stricter rate limiter for authentication endpoints
 * 5 requests per 15 minutes per IP
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // Limit each IP to 5 login attempts per windowMs
  message: {
    error: 'Muitas tentativas de login. Tente novamente em 15 minutos.',
    retryAfter: '15 minutos'
  },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true, // Don't count successful requests
});

/**
 * Rate limiter for checkout endpoint
 * Prevents abuse and fraud
 * 5 orders per hour per IP
 */
export const checkoutLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5, // Limit each IP to 5 orders per hour
  message: {
    error: 'Você atingiu o limite de pedidos por hora. Tente novamente mais tarde.',
    retryAfter: '1 hora'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Rate limiter for API endpoints (moderate)
 * 30 requests per minute
 */
export const apiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 30, // Limit each IP to 30 requests per minute
  message: {
    error: 'Muitas requisições, tente novamente em breve.',
    retryAfter: '1 minuto'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Rate limiter for report exports
 * 10 exports per 10 minutes
 */
export const exportLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 10, // Limit each IP to 10 exports
  message: {
    error: 'Muitas exportações. Aguarde alguns minutos antes de tentar novamente.',
    retryAfter: '10 minutos'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Middleware to log rate limit hits
 */
export const rateLimitLogger = (req: Request, res: Response, next: NextFunction) => {
  const originalSend = res.send;

  res.send = function(data: any) {
    // Check if this is a rate limit response
    if (res.statusCode === 429) {
      console.warn(`⚠️  Rate limit exceeded: ${req.method} ${req.path} from ${req.ip}`);
    }
    return originalSend.call(this, data);
  };

  next();
};

/**
 * Trust proxy settings for rate limiting behind reverse proxies (nginx, cloudflare, etc.)
 */
export const configureTrustProxy = (app: any) => {
  // Trust first proxy (for deployment behind nginx, cloudflare, etc.)
  app.set('trust proxy', 1);
};
