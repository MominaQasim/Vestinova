# How to Check Your Email Configuration

## Quick Check

Run this command to verify your email configuration:

```bash
npm run check-config
```

This will show you:
- ✅ Which email variables are set
- ✗ Which email variables are missing
- Whether email is ready to use

## Manual Check

### 1. Check if `.env` file exists

Make sure you have a `.env` file in the `backend` directory.

### 2. Required Email Variables

Your `.env` file should contain these email variables:

```env
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
EMAIL_FROM=noreply@vestinova.com
```

### 3. Verify Each Variable

**EMAIL_HOST:**
- Gmail: `smtp.gmail.com`
- Outlook: `smtp-mail.outlook.com`
- Yahoo: `smtp.mail.yahoo.com`
- Custom: Your SMTP server address

**EMAIL_PORT:**
- Usually `587` (TLS) or `465` (SSL)
- Gmail uses `587`

**EMAIL_USER:**
- Your full email address
- Example: `yourname@gmail.com`

**EMAIL_PASS:**
- For Gmail: **App Password** (not your regular password)
- For other providers: Your email password or app password
- ⚠️ **Important**: Gmail requires App Password if 2-Step Verification is enabled

**EMAIL_FROM:**
- Display name and email for sent emails
- Example: `noreply@vestinova.com` or `"VestiNova" <noreply@vestinova.com>`

## Current Status

Based on your terminal output:
```
⚠️  Email not configured. Email features will be disabled.
```

This means one or more email variables are missing from your `.env` file.

## How to Fix

### Step 1: Open your `.env` file

Located at: `backend/.env`

### Step 2: Add email configuration

Add these lines (replace with your actual values):

```env
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password-here
EMAIL_FROM=noreply@vestinova.com
```

### Step 3: For Gmail - Get App Password

1. Go to [Google Account Settings](https://myaccount.google.com/)
2. Click **Security** → **2-Step Verification**
3. Scroll down to **App passwords**
4. Select **Mail** and your device
5. Click **Generate**
6. Copy the 16-character password
7. Use it in `EMAIL_PASS` (not your regular password!)

### Step 4: Restart Server

After updating `.env`, restart your server:

```bash
# Stop server (Ctrl+C)
npm run dev
```

### Step 5: Verify

You should now see:
```
✅ Email server is ready to send messages
```

Instead of:
```
⚠️  Email not configured...
```

## Testing Email

After configuration, test by:

1. **Register a new user** - Check if verification email is sent
2. **Check server logs** - Look for "Verification email sent" message
3. **Check your email inbox** - You should receive the email

## Troubleshooting

### Still showing "Email not configured"

1. ✅ Check `.env` file exists in `backend/` directory
2. ✅ Verify all 5 email variables are present
3. ✅ Make sure there are no typos in variable names
4. ✅ Restart the server after changes

### "Invalid login" error

- **Gmail**: Make sure you're using App Password, not regular password
- **Other providers**: Verify username and password are correct

### "Connection refused" error

- Check `EMAIL_HOST` is correct (not localhost)
- Verify `EMAIL_PORT` matches your provider
- Check firewall/network settings

### Email not sending

- Check server logs for error messages
- Verify email credentials are correct
- Test SMTP settings with an email client first

## Quick Reference

**Gmail Configuration:**
```env
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=yourname@gmail.com
EMAIL_PASS=xxxx xxxx xxxx xxxx  # 16-char App Password
EMAIL_FROM=noreply@vestinova.com
```

**Outlook Configuration:**
```env
EMAIL_HOST=smtp-mail.outlook.com
EMAIL_PORT=587
EMAIL_USER=yourname@outlook.com
EMAIL_PASS=your-password
EMAIL_FROM=noreply@vestinova.com
```

## Need Help?

1. Run `npm run check-config` to see what's missing
2. Check `backend/EMAIL_SETUP.md` for detailed setup
3. Verify your `.env` file has all required variables



