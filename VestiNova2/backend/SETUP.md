# VestiNova Backend Setup Guide

## Prerequisites

1. **Node.js** (v18 or higher)
2. **MongoDB** (v5 or higher) - Install locally or use MongoDB Atlas
3. **Email Service** - Gmail, Outlook, or any SMTP service

## Step-by-Step Setup

### 1. Install Dependencies

```bash
cd backend
npm install
```

### 2. Configure Environment Variables

Create a `.env` file in the `backend` directory:

```bash
cp .env.example .env
```

Edit `.env` with your configuration:

```env
# Server Configuration
PORT=5000
NODE_ENV=development

# MongoDB Configuration
# Local MongoDB:
MONGODB_URI=mongodb://localhost:27017/vestinova

# Or MongoDB Atlas:
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/vestinova

# JWT Secret (generate a random string)
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRE=7d

# Session Secret (generate a random string)
SESSION_SECRET=your-super-secret-session-key-change-this-in-production

# Gemini API
GEMINI_API_KEY=your-gemini-api-key

# Email Configuration (Gmail example)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
EMAIL_FROM=noreply@vestinova.com

# Frontend URL
FRONTEND_URL=http://localhost:5173

# File Upload
UPLOAD_DIR=./uploads
MAX_FILE_SIZE=5242880
```

### 3. Set Up MongoDB

#### Option A: Local MongoDB

1. Install MongoDB from [mongodb.com](https://www.mongodb.com/try/download/community)
2. Start MongoDB service:
   ```bash
   # Windows
   net start MongoDB
   
   # macOS/Linux
   sudo systemctl start mongod
   # or
   mongod
   ```

#### Option B: MongoDB Atlas (Cloud)

1. Create account at [mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas)
2. Create a cluster
3. Get connection string
4. Update `MONGODB_URI` in `.env`

### 4. Configure Email Service

#### Gmail Setup:

1. Enable 2-Step Verification on your Google account
2. Go to [Google Account Settings](https://myaccount.google.com/)
3. Security → 2-Step Verification → App passwords
4. Generate password for "Mail"
5. Use generated password in `EMAIL_PASS`

#### Other Email Providers:

Update in `.env`:
- **Outlook**: `EMAIL_HOST=smtp-mail.outlook.com`, `EMAIL_PORT=587`
- **Yahoo**: `EMAIL_HOST=smtp.mail.yahoo.com`, `EMAIL_PORT=587`
- **Custom SMTP**: Use your provider's settings

### 5. Create Uploads Directory

The uploads directory will be created automatically, but you can create it manually:

```bash
mkdir uploads
```

### 6. Start the Server

```bash
# Development mode (with auto-reload)
npm run dev

# Production mode
npm start
```

Server will run on `http://localhost:5000`

### 7. Test the API

Test the health endpoint:

```bash
curl http://localhost:5000/api/health
```

Expected response:
```json
{
  "success": true,
  "message": "Server is running",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

## Testing Registration

Test user registration:

```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test User",
    "email": "test@example.com",
    "password": "Test1234",
    "confirmPassword": "Test1234"
  }'
```

## Common Issues

### MongoDB Connection Error

**Error**: `MongoNetworkError: connect ECONNREFUSED`

**Solution**:
- Make sure MongoDB is running
- Check `MONGODB_URI` in `.env`
- Verify MongoDB port (default: 27017)

### Email Not Sending

**Error**: `Error sending email`

**Solution**:
- Verify email credentials in `.env`
- For Gmail, use App Password (not regular password)
- Check firewall/network settings
- Test SMTP settings with email client

### Port Already in Use

**Error**: `EADDRINUSE: address already in use`

**Solution**:
- Change `PORT` in `.env`
- Or stop the process using port 5000:
  ```bash
  # Windows
  netstat -ano | findstr :5000
  taskkill /PID <PID> /F
  
  # macOS/Linux
  lsof -ti:5000 | xargs kill
  ```

### File Upload Error

**Error**: `MulterError: File too large`

**Solution**:
- Increase `MAX_FILE_SIZE` in `.env` (in bytes)
- Default is 5MB (5242880 bytes)

## Next Steps

1. **Frontend Integration**: Update frontend API calls to use backend endpoints
2. **Production Deployment**: Configure production environment variables
3. **Security**: Use strong secrets and enable HTTPS
4. **Monitoring**: Set up logging and error tracking

## API Documentation

See `README.md` for complete API documentation.

## Support

For issues or questions, check:
- Backend logs in console
- MongoDB connection status
- Email service configuration
- Environment variables



