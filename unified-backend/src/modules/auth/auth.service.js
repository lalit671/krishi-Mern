const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../../config/database');
const config = require('../../config/env');

class AuthService {
  /**
   * Issue JWT token
   */
  issueToken(payload) {
    return jwt.sign(payload, config.JWT_SECRET, { expiresIn: '7d' });
  }

  /**
   * Set auth cookie
   */
  setAuthCookie(res, token) {
    res.cookie('krishi_token', token, {
      httpOnly: true,
      secure: config.NODE_ENV === 'production',
      sameSite: config.NODE_ENV === 'production' ? 'strict' : 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      path: '/',
    });
  }

  /**
   * User signup
   */
  async signup(data) {
    const { mobile, pin, name, role } = data;

    // Validation
    if (!mobile || !pin || !name || !role) {
      throw new Error('Missing required fields: mobile, pin, name, role');
    }
    if (!['farmer', 'merchant', 'admin'].includes(role)) {
      throw new Error('Invalid role');
    }
    if (String(pin).length < 4) {
      throw new Error('PIN must be at least 4 digits');
    }

    const database = db.getDb(role);

    // Check if user exists
    const existing = await database.query('SELECT id FROM users WHERE mobile = $1', [mobile]);
    if (existing.rows.length > 0) {
      throw new Error('User with this mobile already exists in this role');
    }

    // Hash PIN
    const salt = await bcrypt.genSalt(10);
    const hashedPin = await bcrypt.hash(String(pin), salt);

    // Insert user
    const userResult = await database.query(
      'INSERT INTO users (mobile, pin, name, role) VALUES ($1, $2, $3, $4) RETURNING id, mobile, name, role',
      [mobile, hashedPin, name, role]
    );

    const user = userResult.rows[0];

    // If farmer, also create an entry in the farmers table to link profiles
    if (role === 'farmer') {
      try {
        await database.query(
          'INSERT INTO farmers (id, name, mobile, village) VALUES ($1, $2, $3, $4) ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, mobile = EXCLUDED.mobile',
          [user.id, user.name, user.mobile, 'Unknown']
        );
        console.log(`[Auth] Linked farmer profile created/updated for: ${user.name}`);
      } catch (fErr) {
        console.error('[Auth] Failed to create farmer profile during signup:', fErr.message);
        // Continue anyway as the user object is the primary auth record
      }
    }

    return user;
  }

  /**
   * User login
   */
  async login(data) {
    const { mobile, pin, role } = data;

    if (!mobile || !pin || !role) {
      throw new Error('mobile, pin and role are required');
    }

    const database = db.getDb(role);
    const { rows } = await database.query('SELECT * FROM users WHERE mobile = $1 AND role = $2', [mobile, role]);
    const user = rows[0];

    if (!user) {
      throw new Error('Invalid credentials');
    }

    const isMatch = await bcrypt.compare(String(pin), user.pin);
    if (!isMatch) {
      throw new Error('Invalid credentials');
    }

    return user;
  }
}

module.exports = new AuthService();
