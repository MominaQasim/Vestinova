import express from 'express';
import User from '../models/User.js';
import crypto from 'crypto';
import {
  validateRegistration,
  validateLogin,
  validatePasswordReset,
  validateResetPassword,
} from '../middleware/validation.js';
import { protect } from '../middleware/auth.js';
import { emailVerified } from '../middleware/auth.js';
import { sendVerificationEmail, sendPasswordResetEmail } from '../utils/email.js';
import { uploadProfilePhoto } from '../middleware/upload.js';
import path from 'path';
import fs from 'fs';

const router = express.Router();

const getFrontendUrl = () => process.env.FRONTEND_URL || 'http://localhost:5173';

const getGoogleRedirectUri = () =>
  process.env.GOOGLE_CALLBACK_URL || 'http://localhost:5000/api/auth/google/callback';

const buildGoogleAuthUrl = (state) => {
  const clientId = process.env.GOOGLE_CLIENT_ID;

  if (!clientId) {
    return null;
  }

  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.searchParams.set('client_id', clientId);
  url.searchParams.set('redirect_uri', getGoogleRedirectUri());
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', 'openid email profile');
  url.searchParams.set('access_type', 'offline');
  url.searchParams.set('prompt', 'select_account');
  url.searchParams.set('state', state);

  return url.toString();
};

const exchangeGoogleCode = async (code) => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error('Google OAuth is not configured');
  }

  const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: getGoogleRedirectUri(),
      grant_type: 'authorization_code',
    }),
  });

  if (!tokenResponse.ok) {
    const errorData = await tokenResponse.json().catch(() => ({}));
    throw new Error(errorData.error_description || errorData.error || 'Failed to exchange Google code');
  }

  const tokenData = await tokenResponse.json();

  const profileResponse = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
    headers: {
      Authorization: `Bearer ${tokenData.access_token}`,
    },
  });

  if (!profileResponse.ok) {
    const errorData = await profileResponse.json().catch(() => ({}));
    throw new Error(errorData.error_description || errorData.error || 'Failed to fetch Google profile');
  }

  return profileResponse.json();
};

const findOrCreateGoogleUser = async (googleProfile) => {
  const googleId = String(googleProfile.sub || '').trim();
  const email = String(googleProfile.email || '').trim().toLowerCase();
  const name = String(googleProfile.name || googleProfile.given_name || email.split('@')[0] || 'Google User').trim();
  const picture = String(googleProfile.picture || '').trim();

  if (!googleId || !email) {
    const error = new Error('Google account did not return a valid profile');
    error.status = 400;
    throw error;
  }

  let user = await User.findOne({
    $or: [{ googleId }, { email }],
  }).select('+password');

  if (user) {
    if (user.status !== 'active') {
      const error = new Error('Account is inactive. Please contact support.');
      error.status = 401;
      throw error;
    }

    user.googleId = googleId;
    user.isEmailVerified = true;
    user.emailVerificationToken = null;
    user.emailVerificationExpires = null;

    if (!user.profilePhoto && picture) {
      user.profilePhoto = picture;
    }

    if (!user.name && name) {
      user.name = name;
    }

    await user.save();
    return user;
  }

  const randomPassword = crypto.randomBytes(32).toString('hex');

  user = new User({
    name,
    email,
    password: randomPassword,
    profilePhoto: picture,
    googleId,
    isEmailVerified: true,
  });

  await user.save();
  return user;
};

const verifyGoogleCredential = async (credential) => {
  const clientId = process.env.GOOGLE_CLIENT_ID;

  if (!clientId) {
    throw new Error('Google OAuth is not configured');
  }

  const tokenResponse = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`);

  if (!tokenResponse.ok) {
    const errorData = await tokenResponse.json().catch(() => ({}));
    throw new Error(errorData.error_description || errorData.error || 'Invalid Google credential');
  }

  const tokenData = await tokenResponse.json();

  if (tokenData.aud !== clientId) {
    throw new Error('Google credential audience mismatch');
  }

  if (tokenData.email_verified !== 'true' && tokenData.email_verified !== true) {
    throw new Error('Google email is not verified');
  }

  return tokenData;
};

const buildUserPayload = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  location: user.location,
  bio: user.bio,
  role: user.role,
  profilePhoto: user.profilePhoto,
  isEmailVerified: user.isEmailVerified,
  status: user.status,
  canBuy: user.canBuy !== false,
  canSell: user.canSell !== false,
  settings: {
    notificationPreferences: {
      email: user.settings?.notificationPreferences?.email ?? true,
      messages: user.settings?.notificationPreferences?.messages ?? true,
      marketing: user.settings?.notificationPreferences?.marketing ?? false,
    },
    privacySettings: {
      profileVisibility: user.settings?.privacySettings?.profileVisibility ?? 'public',
      showOnlineStatus: user.settings?.privacySettings?.showOnlineStatus ?? true,
    },
  },
  createdAt: user.createdAt,
});

// @route   GET /api/auth/google
// @desc    Start Google OAuth sign-in
// @access  Public
router.get('/google', async (req, res) => {
  try {
    const state = crypto.randomBytes(16).toString('hex');
    const authUrl = buildGoogleAuthUrl(state);

    if (!authUrl) {
      return res.status(500).json({
        success: false,
        message: 'Google sign-in is not configured on the server',
      });
    }

    req.session.googleOAuthState = state;

    req.session.save((saveError) => {
      if (saveError) {
        console.error('Failed to save Google OAuth state:', saveError);
        return res.status(500).json({
          success: false,
          message: 'Failed to start Google sign-in',
        });
      }

      return res.redirect(authUrl);
    });
  } catch (error) {
    console.error('Google OAuth start error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to start Google sign-in',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// @route   POST /api/auth/google
// @desc    Complete Google sign-in using Google Identity Services credential
// @access  Public
router.post('/google', async (req, res) => {
  try {
    const credential = String(req.body?.credential || '').trim();

    if (!credential) {
      return res.status(400).json({
        success: false,
        message: 'Google credential is required',
      });
    }

    const googleProfile = await verifyGoogleCredential(credential);
    const user = await findOrCreateGoogleUser(googleProfile);

    req.session.userId = user._id.toString();
    req.session.role = user.role;

    res.json({
      success: true,
      message: 'Google sign-in successful',
      user: buildUserPayload(user),
    });
  } catch (error) {
    console.error('Google sign-in error:', error);
    res.status(400).json({
      success: false,
      message: error.message || 'Google sign-in failed',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// @route   GET /api/auth/google/callback
// @desc    Google OAuth callback
// @access  Public
router.get('/google/callback', async (req, res) => {
  try {
    const { code, state, error: oauthError } = req.query;

    if (oauthError) {
      const redirectUrl = new URL('/login', getFrontendUrl());
      redirectUrl.searchParams.set('error', 'Google sign-in was canceled or denied.');
      return res.redirect(redirectUrl.toString());
    }

    if (!code || !state) {
      return res.status(400).json({
        success: false,
        message: 'Missing Google authorization response',
      });
    }

    if (!req.session.googleOAuthState || req.session.googleOAuthState !== state) {
      return res.status(400).json({
        success: false,
        message: 'Invalid Google OAuth state',
      });
    }

    delete req.session.googleOAuthState;

    const googleProfile = await exchangeGoogleCode(code);
    const user = await findOrCreateGoogleUser(googleProfile);

    req.session.userId = user._id.toString();
    req.session.role = user.role;

    const redirectUrl = new URL('/dashboard', getFrontendUrl());
    return res.redirect(redirectUrl.toString());
  } catch (error) {
    console.error('Google OAuth callback error:', error);

    const redirectUrl = new URL('/login', getFrontendUrl());
    redirectUrl.searchParams.set('error', error.message || 'Google sign-in failed');
    return res.redirect(redirectUrl.toString());
  }
});

// @route   POST /api/auth/register
// @desc    Register a new user
// @access  Public
// Note: uploadProfilePhoto must come BEFORE validateRegistration to parse FormData first
router.post('/register', uploadProfilePhoto, validateRegistration, async (req, res) => {
  try {
    const { name, email, password, phone, location, bio } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User with this email already exists',
      });
    }

    // Handle profile photo upload
    let profilePhoto = '';
    if (req.file) {
      profilePhoto = `/uploads/${req.file.filename}`;
    }

    // Create user
    const user = new User({
      name,
      email: email.toLowerCase(),
      password,
      phone: phone || '',
      location: location || '',
      bio: bio || '',
      profilePhoto,
    });

    // Generate email verification token
    const verificationToken = user.generateEmailVerificationToken();
    await user.save();

    // Send verification email
    const emailSent = await sendVerificationEmail(user.email, verificationToken, user.name);
    
    if (!emailSent) {
      console.warn('Failed to send verification email, but user was created');
    }

    // Ensure any existing session is destroyed so user isn't logged in
    if (req.session && req.session.userId) {
      await new Promise((resolve) => req.session.destroy(resolve));
      res.clearCookie('connect.sid');
    }

    res.status(201).json({
      success: true,
      message: 'Registration successful. Please check your email to verify your account.',
      user: buildUserPayload(user),
      requiresEmailVerification: true
    });
  } catch (error) {
    console.error('Registration error:', error);
    
    // Delete uploaded file if user creation failed
    if (req.file) {
      const filePath = path.join(process.env.UPLOAD_DIR || './uploads', req.file.filename);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    res.status(500).json({
      success: false,
      message: 'Server error during registration',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// @route   POST /api/auth/login
// @desc    Login user
// @access  Public
router.post('/login', validateLogin, async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find user and include password for comparison
    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    // Check if account is active
    if (user.status !== 'active') {
      return res.status(401).json({
        success: false,
        message: 'Account is inactive. Please contact support.',
      });
    }

    // Check password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    if (!user.isEmailVerified) {
      let emailSent = false;

      try {
        const hasValidToken = Boolean(
          user.emailVerificationToken &&
          user.emailVerificationExpires &&
          user.emailVerificationExpires > Date.now()
        );

        const verificationToken = hasValidToken
          ? user.emailVerificationToken
          : user.generateEmailVerificationToken();

        if (!hasValidToken) {
          await user.save();
        }

        emailSent = await sendVerificationEmail(user.email, verificationToken, user.name);
      } catch (emailError) {
        console.error('Failed to auto-send verification email on login:', emailError);
      }

      return res.status(403).json({
        success: false,
        message: emailSent
          ? 'Your email is not verified. We just sent a new verification email. Check inbox/spam.'
          : 'Please verify your email before logging in. We could not send a verification email right now.',
        requiresEmailVerification: true,
        verificationEmailSent: emailSent,
      });
    }

    // Create session
    req.session.userId = user._id.toString();
    req.session.role = user.role;

    res.json({
      success: true,
      message: 'Login successful',
      user: buildUserPayload(user),
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during login',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// @route   POST /api/auth/logout
// @desc    Logout user
// @access  Private
router.post('/logout', protect, (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({
        success: false,
        message: 'Error logging out',
      });
    }
    res.clearCookie('connect.sid');
    res.json({
      success: true,
      message: 'Logged out successfully',
    });
  });
});

// @route   GET /api/auth/me
// @desc    Get current user (requires verified email)
// @access  Private
router.get('/me', protect, emailVerified, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    
    res.json({
      success: true,
      user: buildUserPayload(user),
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// @route   GET /api/auth/verify-email/:token
// @desc    Verify email with token
// @access  Public
router.get('/verify-email', async (req, res) => {
  try {
    const token = req.query.token || req.params.token;
    const email = req.query.email || req.params.email;

    if (!token || !email) {
      return res.status(400).json({
        success: false,
        message: 'Token and email are required',
      });
    }

    const user = await User.findOne({
      email: email.toLowerCase(),
      emailVerificationToken: token,
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Invalid verification token',
      });
    }

    // Check if token is expired
    if (user.emailVerificationExpires < Date.now()) {
      return res.status(400).json({
        success: false,
        message: 'Verification token has expired',
        expired: true,
      });
    }

    // Verify email
    user.isEmailVerified = true;
    user.emailVerificationToken = null;
    user.emailVerificationExpires = null;
    await user.save();

    req.session.userId = user._id.toString();
    req.session.role = user.role;

    const redirectUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/dashboard`;
    return res.redirect(redirectUrl);
  } catch (error) {
    console.error('Email verification error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during email verification',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

router.get('/verify-email/:token', async (req, res) => {
  try {
    const token = req.params.token;
    const email = req.query.email || req.params.email;

    if (!token || !email) {
      return res.status(400).json({
        success: false,
        message: 'Token and email are required',
      });
    }

    const user = await User.findOne({
      email: email.toLowerCase(),
      emailVerificationToken: token,
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Invalid verification token',
      });
    }

    if (user.emailVerificationExpires < Date.now()) {
      return res.status(400).json({
        success: false,
        message: 'Verification token has expired',
        expired: true,
      });
    }

    user.isEmailVerified = true;
    user.emailVerificationToken = null;
    user.emailVerificationExpires = null;
    await user.save();

    req.session.userId = user._id.toString();
    req.session.role = user.role;

    const redirectUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/dashboard`;
    return res.redirect(redirectUrl);
  } catch (error) {
    console.error('Email verification error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during email verification',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// @route   POST /api/auth/resend-verification
// @desc    Resend verification email
// @access  Public
router.post('/resend-verification', async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email is required',
      });
    }

    const user = await User.findOne({ email });

    if (!user) {
      return res.json({
        success: true,
        message: 'If an account exists with this email, a verification email has been sent.',
      });
    }

    if (user.isEmailVerified) {
      return res.status(400).json({
        success: false,
        message: 'Email is already verified',
      });
    }

    // Generate new verification token
    const verificationToken = user.generateEmailVerificationToken();
    await user.save();

    // Send verification email
    const emailSent = await sendVerificationEmail(user.email, verificationToken, user.name);

    if (!emailSent) {
      return res.status(500).json({
        success: false,
        message: 'Failed to send verification email',
      });
    }

    res.json({
      success: true,
      message: 'Verification email sent successfully',
    });
  } catch (error) {
    console.error('Resend verification error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// @route   POST /api/auth/forgot-password
// @desc    Request password reset
// @access  Public
router.post('/forgot-password', validatePasswordReset, async (req, res) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ email: email.toLowerCase() });

    // Don't reveal if user exists for security
    if (!user) {
      return res.json({
        success: true,
        message: 'If an account exists with this email, a password reset link has been sent',
      });
    }

    // Generate password reset token
    const resetToken = user.generatePasswordResetToken();
    await user.save();

    // Send password reset email
    const emailSent = await sendPasswordResetEmail(user.email, resetToken, user.name);

    if (!emailSent) {
      return res.status(500).json({
        success: false,
        message: 'Failed to send password reset email',
      });
    }

    res.json({
      success: true,
      message: 'If an account exists with this email, a password reset link has been sent',
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// @route   POST /api/auth/reset-password
// @desc    Reset password with token
// @access  Public
router.post('/reset-password', validateResetPassword, async (req, res) => {
  try {
    const { token, email, password } = req.body;

    if (!token || !email) {
      return res.status(400).json({
        success: false,
        message: 'Token and email are required',
      });
    }

    const user = await User.findOne({
      email: email.toLowerCase(),
      passwordResetToken: token,
    }).select('+password');

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Invalid reset token',
      });
    }

    // Check if token is expired
    if (user.passwordResetExpires < Date.now()) {
      return res.status(400).json({
        success: false,
        message: 'Reset token has expired',
        expired: true,
      });
    }

    // Update password
    user.password = password;
    user.passwordResetToken = null;
    user.passwordResetExpires = null;
    await user.save();

    res.json({
      success: true,
      message: 'Password reset successfully',
    });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during password reset',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

export default router;
