import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables
dotenv.config({ path: join(__dirname, '..', '.env') });

console.log('\n📋 Configuration Check\n');
console.log('='.repeat(50));

// Check required variables
const requiredVars = {
  'MONGODB_URI': 'MongoDB connection string',
  'JWT_SECRET': 'JWT secret key',
  'SESSION_SECRET': 'Session secret key',
  'FRONTEND_URL': 'Frontend URL',
};

const emailVars = {
  'EMAIL_HOST': 'Email SMTP host',
  'EMAIL_PORT': 'Email SMTP port',
  'EMAIL_USER': 'Email username',
  'EMAIL_PASS': 'Email password',
  'EMAIL_FROM': 'Email from address',
};

let allGood = true;

// Check required variables
console.log('\n✅ Required Configuration:');
for (const [key, description] of Object.entries(requiredVars)) {
  const value = process.env[key];
  if (value) {
    // Mask sensitive values
    if (key.includes('SECRET') || key.includes('PASS')) {
      console.log(`   ✓ ${key}: ${'*'.repeat(20)} (${description})`);
    } else if (key === 'MONGODB_URI') {
      // Show only host part of MongoDB URI
      try {
        const url = new URL(value.replace('mongodb://', 'http://').replace('mongodb+srv://', 'https://'));
        console.log(`   ✓ ${key}: mongodb://***@${url.hostname} (${description})`);
      } catch {
        console.log(`   ✓ ${key}: ${value.substring(0, 20)}... (${description})`);
      }
    } else {
      console.log(`   ✓ ${key}: ${value} (${description})`);
    }
  } else {
    console.log(`   ✗ ${key}: MISSING (${description})`);
    allGood = false;
  }
}

// Check email configuration
console.log('\n📧 Email Configuration:');
let emailConfigured = true;
for (const [key, description] of Object.entries(emailVars)) {
  const value = process.env[key];
  if (value) {
    if (key === 'EMAIL_PASS') {
      console.log(`   ✓ ${key}: ${'*'.repeat(20)} (${description})`);
    } else {
      console.log(`   ✓ ${key}: ${value} (${description})`);
    }
  } else {
    console.log(`   ✗ ${key}: MISSING (${description})`);
    emailConfigured = false;
    allGood = false;
  }
}

// Summary
console.log('\n' + '='.repeat(50));
if (allGood) {
  console.log('\n✅ All configuration is set correctly!');
  if (emailConfigured) {
    console.log('✅ Email is configured and ready to use.');
  } else {
    console.log('⚠️  Email is not configured. Email features will be disabled.');
    console.log('   To enable email, add EMAIL_HOST, EMAIL_USER, and EMAIL_PASS to .env');
  }
} else {
  console.log('\n⚠️  Some configuration is missing!');
  console.log('   Please check your .env file and add the missing variables.');
}

// Check if .env file exists
const envPath = join(__dirname, '..', '.env');
if (!fs.existsSync(envPath)) {
  console.log('\n❌ .env file not found!');
  console.log('   Create a .env file in the backend directory.');
  console.log('   You can copy .env.example as a template.');
} else {
  console.log('\n✓ .env file exists');
}

console.log('\n');



