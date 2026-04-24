const authService = require('./auth.service');

class AuthController {
  async signup(req, res) {
    try {
      console.log(`[Auth] Signup attempt for mobile: ${req.body.mobile} as ${req.body.role}`);
      
      const user = await authService.signup(req.body);
      
      const token = authService.issueToken({
        userId: user.id,
        mobile: user.mobile,
        role: user.role,
        name: user.name,
      });

      authService.setAuthCookie(res, token);
      
      console.log(`[Auth] Signup successful: ${user.name} (${user.role})`);
      
      res.json({
        success: true,
        token,
        role: user.role,
        userId: user.id,
        name: user.name,
      });
    } catch (err) {
      console.error('[Auth] Signup error:', err.message);
      const statusCode = err.message.includes('already exists') ? 409 : 
                        err.message.includes('Invalid') || err.message.includes('Missing') ? 400 : 500;
      res.status(statusCode).json({ error: err.message });
    }
  }

  async login(req, res) {
    try {
      console.log(`[Auth] Login attempt for mobile: ${req.body.mobile} as ${req.body.role}`);
      
      const user = await authService.login(req.body);
      
      const token = authService.issueToken({
        userId: user.id,
        mobile: user.mobile,
        role: user.role,
        name: user.name,
      });
      
      authService.setAuthCookie(res, token);

      console.log(`[Auth] Login successful: ${user.name} (${user.role})`);
      
      res.json({
        success: true,
        token,
        role: user.role,
        userId: user.id,
        name: user.name,
        farmerId: user.role === 'farmer' ? user.id : null,
        merchantId: user.role === 'merchant' ? user.id : null,
      });
    } catch (err) {
      console.error('[Auth] Login error:', err.message);
      const statusCode = err.message.includes('Invalid credentials') ? 401 : 
                        err.message.includes('required') ? 400 : 500;
      res.status(statusCode).json({ error: err.message });
    }
  }

  async logout(req, res) {
    res.clearCookie('krishi_token', { path: '/' });
    res.json({ success: true });
  }

  async me(req, res) {
    console.log(`[Auth] Session validated for: ${req.user.name}`);
    res.json({ user: req.user });
  }
}

module.exports = new AuthController();
