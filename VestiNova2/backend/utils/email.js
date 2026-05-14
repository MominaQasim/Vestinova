import nodemailer from 'nodemailer';

const getEmailConfig = () => {
  const host = (process.env.EMAIL_HOST || '').trim();
  const port = parseInt((process.env.EMAIL_PORT || '587').trim(), 10) || 587;
  const user = (process.env.EMAIL_USER || '').trim();
  // Gmail app passwords are often copied with spaces; remove whitespace safely.
  const pass = (process.env.EMAIL_PASS || '').trim().replace(/\s+/g, '');

  return { host, port, user, pass };
};

// Check if email is configured
const isEmailConfigured = () => {
  const config = getEmailConfig();
  return Boolean(config.host && config.user && config.pass);
};

// Get or create transporter (lazy initialization)
let transporter = null;
let transporterInitialized = false;

const getTransporter = () => {
  // Check if already initialized
  if (transporterInitialized) {
    return transporter;
  }

  transporterInitialized = true;

  // Check if email is configured
  if (!isEmailConfigured()) {
    console.warn('⚠️  Email not configured. Email features will be disabled.');
    console.warn('   To enable email, set EMAIL_HOST, EMAIL_USER, and EMAIL_PASS in .env');
    return null;
  }

  // Create transporter
  const { host, port, user, pass } = getEmailConfig();

  transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: {
      user,
      pass,
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 10000,
  });

  // Verify transporter configuration (non-blocking)
  transporter.verify(function (error, success) {
    if (error) {
      console.warn('⚠️  Email configuration error:', error.message);
      console.warn('   Email features will be disabled. Please check your .env file.');
      console.warn('   Required: EMAIL_HOST, EMAIL_USER, EMAIL_PASS');
      transporter = null; // Disable transporter on error
    } else {
      console.log('✅ Email server is ready to send messages');
    }
  });

  return transporter;
};

// Send email verification
export const sendVerificationEmail = async (email, token, name) => {
  // Get transporter (will initialize if needed)
  const emailTransporter = getTransporter();
  
  // Check if email is configured
  if (!emailTransporter) {
    console.warn('⚠️  Email not configured. Verification email not sent.');
    console.warn(`   Verification link: ${(process.env.BACKEND_URL || 'http://localhost:5000')}/api/auth/verify-email?token=${token}&email=${encodeURIComponent(email)}`);
    return false;
  }

  const verificationUrl = `${(process.env.BACKEND_URL || 'http://localhost:5000')}/api/auth/verify-email?token=${token}&email=${encodeURIComponent(email)}`;

  const mailOptions = {
    from: `"VestiNova" <${process.env.EMAIL_FROM || process.env.EMAIL_USER}>`,
    to: email,
    subject: 'Verify Your Email - VestiNova',
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #ec4899 0%, #8b5cf6 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f9fafb; padding: 30px; border-radius: 0 0 10px 10px; }
          .button { display: inline-block; padding: 12px 30px; background: linear-gradient(135deg, #ec4899 0%, #8b5cf6 100%); color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
          .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Welcome to VestiNova!</h1>
          </div>
          <div class="content">
            <p>Hi ${name},</p>
            <p>Thank you for registering with VestiNova! Please verify your email address to complete your registration.</p>
            <p style="text-align: center;">
              <a href="${verificationUrl}" class="button">Verify Email Address</a>
            </p>
            <p>Or copy and paste this link into your browser:</p>
            <p style="word-break: break-all; color: #8b5cf6;">${verificationUrl}</p>
            <p><strong>Important:</strong> This verification link will expire in 24 hours.</p>
            <p>If you didn't create an account with VestiNova, please ignore this email.</p>
          </div>
          <div class="footer">
            <p>&copy; 2024 VestiNova - Resell with Style</p>
          </div>
        </div>
      </body>
      </html>
    `,
    text: `
      Welcome to VestiNova!
      
      Hi ${name},
      
      Thank you for registering with VestiNova! Please verify your email address by clicking the link below:
      
      ${verificationUrl}
      
      This verification link will expire in 24 hours.
      
      If you didn't create an account with VestiNova, please ignore this email.
      
      © 2024 VestiNova - Resell with Style
    `,
  };

  try {
    const info = await emailTransporter.sendMail(mailOptions);
    console.log('Verification email sent:', info.messageId);
    if (info.accepted && info.accepted.length > 0 && (!info.rejected || info.rejected.length === 0)) {
      return true;
    }
    console.warn('Email send result:', {
      accepted: info.accepted,
      rejected: info.rejected,
      response: info.response,
    });
    return false;
  } catch (error) {
    console.error('Error sending verification email:', error);
    return false;
  }
};

// Send password reset email
export const sendPasswordResetEmail = async (email, token, name) => {
  // Get transporter (will initialize if needed)
  const emailTransporter = getTransporter();
  
  // Check if email is configured
  if (!emailTransporter) {
    console.warn('⚠️  Email not configured. Password reset email not sent.');
    console.warn(`   Reset link: ${process.env.FRONTEND_URL || 'http://localhost:5173'}/reset-password?token=${token}&email=${encodeURIComponent(email)}`);
    return false;
  }

  const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/reset-password?token=${token}&email=${encodeURIComponent(email)}`;

  const mailOptions = {
    from: `"VestiNova" <${process.env.EMAIL_FROM || process.env.EMAIL_USER}>`,
    to: email,
    subject: 'Reset Your Password - VestiNova',
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #ec4899 0%, #8b5cf6 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f9fafb; padding: 30px; border-radius: 0 0 10px 10px; }
          .button { display: inline-block; padding: 12px 30px; background: linear-gradient(135deg, #ec4899 0%, #8b5cf6 100%); color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
          .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
          .warning { background: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Password Reset Request</h1>
          </div>
          <div class="content">
            <p>Hi ${name},</p>
            <p>We received a request to reset your password for your VestiNova account.</p>
            <p style="text-align: center;">
              <a href="${resetUrl}" class="button">Reset Password</a>
            </p>
            <p>Or copy and paste this link into your browser:</p>
            <p style="word-break: break-all; color: #8b5cf6;">${resetUrl}</p>
            <div class="warning">
              <p><strong>Security Notice:</strong></p>
              <ul>
                <li>This link will expire in 24 hours</li>
                <li>If you didn't request a password reset, please ignore this email</li>
                <li>Your password will remain unchanged if you don't click the link</li>
              </ul>
            </div>
          </div>
          <div class="footer">
            <p>&copy; 2024 VestiNova - Resell with Style</p>
          </div>
        </div>
      </body>
      </html>
    `,
    text: `
      Password Reset Request
      
      Hi ${name},
      
      We received a request to reset your password for your VestiNova account.
      
      Click the link below to reset your password:
      
      ${resetUrl}
      
      This link will expire in 24 hours.
      
      If you didn't request a password reset, please ignore this email. Your password will remain unchanged.
      
      © 2024 VestiNova - Resell with Style
    `,
  };

  try {
    const info = await emailTransporter.sendMail(mailOptions);
    console.log('Password reset email sent:', info.messageId);
    if (info.accepted && info.accepted.length > 0 && (!info.rejected || info.rejected.length === 0)) {
      return true;
    }
    console.warn('Email send result:', {
      accepted: info.accepted,
      rejected: info.rejected,
      response: info.response,
    });
    return false;
  } catch (error) {
    console.error('Error sending password reset email:', error);
    return false;
  }
};
