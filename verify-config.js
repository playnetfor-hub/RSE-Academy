#!/usr/bin/env node

/**
 * Configuration Verification Script
 * This script verifies that all required environment variables are properly set
 */

// Try to load dotenv, but don't fail if not installed
try {
  require('dotenv').config();
} catch (e) {
  // If dotenv is not installed, try to read .env file manually
  const fs = require('fs');
  const path = require('path');
  const envPath = path.join(__dirname, '.env');
  
  if (fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, 'utf8');
    envContent.split('\n').forEach(line => {
      line = line.trim();
      if (line && !line.startsWith('#')) {
        const match = line.match(/^([^=]+)=(.*)$/);
        if (match) {
          const key = match[1].trim();
          const value = match[2].trim();
          process.env[key] = value;
        }
      }
    });
  }
}

const requiredVars = [
  'DATABASE_URL',
  'JWT_SECRET',
  'CLOUDINARY_CLOUD_NAME',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET',
  'FRONTEND_URL'
];

const optionalVars = [
  'ALLOWED_ORIGINS',
  'SMTP_HOST',
  'SMTP_PORT',
  'SMTP_USER',
  'SMTP_PASS',
  'RATE_LIMIT_WINDOW_MS',
  'RATE_LIMIT_MAX_REQUESTS'
];

console.log('\n🔍 Verifying Backend Configuration...\n');
console.log('=' .repeat(60));

let missingRequired = [];
let warnings = [];

// Check required variables
console.log('\n📋 Required Environment Variables:\n');
requiredVars.forEach(varName => {
  const value = process.env[varName];
  const isSet = value && value.length > 0;
  const status = isSet ? '✓' : '✗';
  const color = isSet ? '\x1b[32m' : '\x1b[31m';
  const reset = '\x1b[0m';
  
  console.log(`${color}${status}${reset} ${varName}: ${isSet ? '✓ Set' : '✗ Missing'}`);
  
  if (!isSet) {
    missingRequired.push(varName);
  }
  
  // Special validation for DATABASE_URL
  if (varName === 'DATABASE_URL' && isSet) {
    if (value.includes('[YOUR-PASSWORD]')) {
      warnings.push('DATABASE_URL contains placeholder [YOUR-PASSWORD] - needs to be replaced with actual password');
    } else if (!value.startsWith('postgresql://')) {
      warnings.push('DATABASE_URL should start with "postgresql://"');
    } else if (value.includes('wvopkxcbxzoutlhlctvp.supabase.co')) {
      console.log('  ℹ️  Using Supabase database');
    }
  }
  
  // Validate JWT_SECRET length
  if (varName === 'JWT_SECRET' && isSet && value.length < 32) {
    warnings.push('JWT_SECRET should be at least 32 characters long for security');
  }
  
  // Validate FRONTEND_URL format
  if (varName === 'FRONTEND_URL' && isSet) {
    if (!value.startsWith('http://') && !value.startsWith('https://')) {
      warnings.push('FRONTEND_URL should start with http:// or https://');
    }
    if (value === 'https://rse-academy.vercel.app') {
      console.log('  ℹ️  Using production frontend URL');
    }
  }
  
  // Validate Cloudinary
  if (varName === 'CLOUDINARY_CLOUD_NAME' && isSet && value === 'djxtfnmkl') {
    console.log('  ℹ️  Using configured Cloudinary account');
  }
});

// Check optional variables
console.log('\n📋 Optional Environment Variables:\n');
optionalVars.forEach(varName => {
  const value = process.env[varName];
  const isSet = value && value.length > 0;
  const status = isSet ? '✓' : '○';
  const color = isSet ? '\x1b[32m' : '\x1b[33m';
  const reset = '\x1b[0m';
  
  console.log(`${color}${status}${reset} ${varName}: ${isSet ? '✓ Set' : '○ Not set (optional)'}`);
});

// Show warnings
if (warnings.length > 0) {
  console.log('\n⚠️  Warnings:\n');
  warnings.forEach(warning => {
    console.log(`  ⚠️  ${warning}`);
  });
}

// Summary
console.log('\n' + '='.repeat(60));
console.log('\n📊 Summary:\n');

if (missingRequired.length === 0 && warnings.length === 0) {
  console.log('\x1b[32m✓ All required variables are properly configured!\x1b[0m');
  console.log('\nYou can now:');
  console.log('  1. Run: npm run db:generate');
  console.log('  2. Run: npm run db:push');
  console.log('  3. Start the server: npm run dev\n');
  process.exit(0);
} else {
  if (missingRequired.length > 0) {
    console.log(`\x1b[31m✗ Missing ${missingRequired.length} required variable(s):\x1b[0m`);
    missingRequired.forEach(varName => {
      console.log(`  - ${varName}`);
    });
  }
  
  if (warnings.length > 0) {
    console.log(`\x1b[33m⚠️  ${warnings.length} warning(s) detected\x1b[0m`);
  }
  
  console.log('\n📝 Next Steps:');
  console.log('  1. Edit the .env file: code .env');
  console.log('  2. Fill in the missing/incorrect values');
  console.log('  3. Run this script again: node verify-config.js\n');
  
  console.log('💡 Tip: Check CREDENTIALS_UPDATE_SUMMARY.md for detailed instructions\n');
  process.exit(1);
}
