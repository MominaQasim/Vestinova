import jwt from 'jsonwebtoken';
import User from '../models/User.js';

// Protect routes - require authentication
export const protect = async (req, res, next) => {
  try {
    let token;

    // Check for token in session
    if (req.session && req.session.userId) {
      try {
        const user = await User.findById(req.session.userId).select('-password');
        
        if (!user) {
          // User no longer exists - destroy the session
          req.session.destroy((err) => {
            if (err) console.error('Session destroy error:', err);
          });
          res.clearCookie('connect.sid');
          return res.status(401).json({
            success: false,
            message: 'User not found',
          });
        }

        if (user.status !== 'active') {
          // Account is inactive - destroy the session
          req.session.destroy((err) => {
            if (err) console.error('Session destroy error:', err);
          });
          res.clearCookie('connect.sid');
          return res.status(401).json({
            success: false,
            message: 'Account is inactive',
          });
        }

        req.user = user;
        return next();
      } catch (error) {
        // Error fetching user - destroy session and return 401
        console.error('Error fetching user from session:', error);
        req.session.destroy((err) => {
          if (err) console.error('Session destroy error:', err);
        });
        res.clearCookie('connect.sid');
        return res.status(401).json({
          success: false,
          message: 'Not authorized',
        });
      }
    }

    // Check for token in Authorization header (JWT fallback)
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
      
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.id).select('-password');
        
        if (!user) {
          return res.status(401).json({
            success: false,
            message: 'User not found',
          });
        }

        req.user = user;
        return next();
      } catch (error) {
        return res.status(401).json({
          success: false,
          message: 'Invalid token',
        });
      }
    }

    return res.status(401).json({
      success: false,
      message: 'Not authorized, no token',
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

// Check if user is admin
export const admin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Admin privileges required.',
    });
  }
};

// Check if email is verified
export const emailVerified = (req, res, next) => {
  if (req.user && req.user.isEmailVerified) {
    next();
  } else {
    return res.status(403).json({
      success: false,
      message: 'Email verification required',
    });
  }
};



