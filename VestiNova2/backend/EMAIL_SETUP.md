# Email Configuration Guide

## Current Issue

The email service is trying to connect to `localhost:587`, which means your email configuration is missing or incorrect in the `.env` file.

## Quick Fix

### Option 1: Configure Email (Recommended for Production)

1. **Edit your `.env` file** in the `backend` directory:

```env
# Email Configuration
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
EMAIL_FROM=noreply@vestinova.com
```

2. **For Gmail:**
   - Enable 2-Step Verification on your Google account
   - Go to [Google Account Settings](https://myaccount.google.com/)
   - Security → 2-Step Verification → App passwords
   - Generate an App Password for "Mail"
   - Use the generated password (not your regular password) in `EMAIL_PASS`

3. **Restart the server** after updating `.env`

### Option 2: Disable Email (For Development/Testing)

If you don't need email functionality right now, you can:

1. **Remove or comment out** email variables in `.env`:
```env
# EMAIL_HOST=smtp.gmail.com
# EMAIL_PORT=587
# EMAIL_USER=your-email@gmail.com
# EMAIL_PASS=your-app-password
```

2. The server will still run, but email features will be disabled
3. Verification links will be logged to console instead

## Email Provider Settings

### Gmail
```env
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password  # Use App Password, not regular password
```

### Outlook/Hotmail
```env
EMAIL_HOST=smtp-mail.outlook.com
EMAIL_PORT=587
EMAIL_USER=your-email@outlook.com
EMAIL_PASS=your-password
```

### Yahoo
```env
EMAIL_HOST=smtp.mail.yahoo.com
EMAIL_PORT=587
EMAIL_USER=your-email@yahoo.com
EMAIL_PASS=your-app-password
```

### Custom SMTP
```env
EMAIL_HOST=your-smtp-server.com
EMAIL_PORT=587  # or 465 for SSL
EMAIL_USER=your-username
EMAIL_PASS=your-password
```

## Testing Email Configuration

After configuring email, restart the server. You should see:

✅ **Success:**
```
✅ Email server is ready to send messages
```

⚠️ **Warning (but server still works):**
```
⚠️  Email configuration error: ...
⚠️  Email features will be disabled. Please check your .env file.
```

## Development Mode

For development, you can:
1. Use a test email service like [Mailtrap](https://mailtrap.io/)
2. Use Gmail with App Password
3. Disable email and check console logs for verification links

## Important Notes

- The server will **still run** even if email is not configured
- Email features (verification, password reset) will be disabled
- Verification/reset links will be logged to console for testing
- For production, email configuration is **required**

## Troubleshooting

### Error: `ECONNREFUSED 127.0.0.1:587`
- **Cause**: EMAIL_HOST is missing or set to localhost
- **Fix**: Set EMAIL_HOST to your email provider's SMTP server

### Error: `Invalid login`
- **Cause**: Wrong email or password
- **Fix**: 
  - For Gmail: Use App Password, not regular password
  - Check EMAIL_USER and EMAIL_PASS in .env

### Error: `Connection timeout`
- **Cause**: Firewall or network blocking port 587
- **Fix**: 
  - Check firewall settings
  - Try port 465 with `secure: true`
  - Use VPN if needed

### Email not sending but no error
- **Check**: Console logs for verification/reset links
- **Verify**: Email configuration in .env
- **Test**: Try sending a test email manually



