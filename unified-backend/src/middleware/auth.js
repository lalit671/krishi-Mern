const jwt = require('jsonwebtoken');
const config = require('../config/env');

const SECRET = config.JWT_SECRET;

/**
 * Extracts JWT from Authorization header (Bearer) or signed HTTP-only cookie.
 */
function extractToken(req) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.split(' ')[1];
  }
  if (req.cookies && req.cookies.krishi_token) {
    return req.cookies.krishi_token;
  }
  return null;
}

/**
 * Core token verification — attaches decoded payload to req.user.
 * Payload shape: { userId, role, mobile, name, iat, exp }
 */
const verifyToken = (req, res, next) => {
  // Always allow CORS preflight
  if (req.method === 'OPTIONS') {
    return next();
  }

  const token = extractToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Unauthorized: No token provided' });
  }
  try {
    const decoded = jwt.verify(token, SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Unauthorized: Token expired', code: 'TOKEN_EXPIRED' });
    }
    return res.status(401).json({ error: 'Unauthorized: Invalid token' });
  }
};

/**
 * Main middleware export.
 * Usage: app.use(auth.unless({ path: [...] }))
 */
const middleware = (req, res, next) => {
  verifyToken(req, res, next);
};

/**
 * Exclude specific paths/methods from auth.
 */
middleware.unless = (options) => {
  return (req, res, next) => {
    const isExcluded = options.path.some((p) => {
      if (typeof p === 'string') {
        return req.path === p || req.path.startsWith(p + '/');
      }
      if (p.url) {
        const matchUrl =
          p.url instanceof RegExp ? p.url.test(req.path) : req.path === p.url;
        const matchMethod = p.methods ? p.methods.includes(req.method) : true;
        return matchUrl && matchMethod;
      }
      return false;
    });
    if (isExcluded) return next();
    verifyToken(req, res, next);
  };
};

/**
 * Role-based access control middleware.
 * Supports single role string or array of allowed roles.
 * Usage: router.use(auth.authorizeRole('merchant'))
 *        router.use(auth.authorizeRole(['farmer', 'admin']))
 */
middleware.authorizeRole = (roles) => {
  const allowed = Array.isArray(roles) ? roles : [roles];
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized: Not authenticated' });
    }
    if (!allowed.includes(req.user.role)) {
      return res.status(403).json({
        error: `Forbidden: Requires role [${allowed.join(' | ')}]`,
        yourRole: req.user.role,
      });
    }
    next();
  };
};

module.exports = middleware;
