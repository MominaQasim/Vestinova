import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import nodemailer from 'nodemailer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables
dotenv.config({ path: join(__dirname, '..', '.env') });

console.log('\n🧪 Testing Email Configuration\n');
console.log('='.repeat(50));

// Check if email is configured
if (!process.env.EMAIL_HOST || !process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
  console.log('❌ Email not configured in .env file');
  process.exit(1);
}

console.log('📧 Email Settings:');
console.log(`   Host: ${process.env.EMAIL_HOST}`);
console.log(`   Port: ${process.env.EMAIL_PORT || 587}`);
console.log(`   User: ${process.env.EMAIL_USER}`);
console.log(`   From: ${process.env.EMAIL_FROM || process.env.EMAIL_USER}`);
console.log('\n⏳ Testing connection...\n');

// Create transporter
const emailHost = (process.env.EMAIL_HOST || '').trim();
const emailPort = parseInt((process.env.EMAIL_PORT || '587').trim(), 10) || 587;
const emailUser = (process.env.EMAIL_USER || '').trim();
const emailPass = (process.env.EMAIL_PASS || '').trim().replace(/\s+/g, '');

const transporter = nodemailer.createTransport({
  host: emailHost,
  port: emailPort,
  secure: false,
  auth: {
    user: emailUser,
    pass: emailPass,
  },
  connectionTimeout: 10000,
  greetingTimeout: 10000,
  socketTimeout: 10000,
});

// Test connection
transporter.verify(function (error, success) {
  if (error) {
    console.log('❌ Connection Failed!\n');
    console.log('Error Details:');
    console.log(`   Code: ${error.code || 'N/A'}`);
    console.log(`   Message: ${error.message}`);
    
    if (error.code === 'EAUTH') {
      console.log('\n💡 Troubleshooting:');
      console.log('   - For Gmail: Make sure you\'re using an App Password, not your regular password');
      console.log('   - Enable 2-Step Verification and generate App Password at:');
      console.log('     https://myaccount.google.com/apppasswords');
      console.log('   - Verify EMAIL_USER and EMAIL_PASS in .env are correct');
    } else if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT') {
      console.log('\n💡 Troubleshooting:');
      console.log('   - Check your internet connection');
      console.log('   - Verify EMAIL_HOST is correct');
      console.log('   - Check firewall settings');
      console.log('   - For Gmail: smtp.gmail.com');
    } else {
      console.log('\n💡 Troubleshooting:');
      console.log('   - Verify all email settings in .env');
      console.log('   - Check email provider documentation');
    }
    
    process.exit(1);
  } else {
    console.log('✅ Connection Successful!');
    console.log('✅ Email server is ready to send messages');
    console.log('\n📝 Next Steps:');
    console.log('   1. Restart your server: npm run dev');
    console.log('   2. You should see: "✅ Email server is ready to send messages"');
    console.log('   3. Test by registering a new user');
    process.exit(0);
  }
});



