# VestiNova Backend API

Complete Node.js backend with MongoDB for VestiNova fashion marketplace.

## Features

✅ **Complete Authentication System**
- User registration with email verification
- Login with session management
- Google sign-in with OAuth
- Password reset via email
- Profile photo upload

✅ **User Management**
- Profile CRUD operations
- Password change
- Email verification (tokens valid for 24 hours)
- Session-based authentication

✅ **Admin Features**
- View all users
- Delete users
- Manage user status
- Dashboard statistics

✅ **Security**
- Password hashing with bcrypt
- Session management with MongoDB store
- Input validation (client and server-side)
- File upload validation

## Installation

1. **Install dependencies:**
```bash
npm install
```

2. **Set up environment variables:**
```bash
cp .env.example .env
```

Edit `.env` and configure:
- MongoDB connection string
- JWT and session secrets
- Email service credentials
- Frontend URL

3. **Start MongoDB:**
Make sure MongoDB is running on your system.

4. **Run the server:**
```bash
# Development mode (with nodemon)
npm run dev

# Production mode
npm start
```

## Environment Variables

```env
# Server
PORT=5000
NODE_ENV=development

# MongoDB
MONGODB_URI=mongodb://localhost:27017/vestinova

# Secrets
JWT_SECRET=your-jwt-secret
SESSION_SECRET=your-session-secret

# Google OAuth
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
GOOGLE_CALLBACK_URL=http://localhost:5000/api/auth/google/callback

# Gemini API
GEMINI_API_KEY=your-gemini-api-key

# Email (Gmail example)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
EMAIL_FROM=noreply@vestinova.com

# Frontend
FRONTEND_URL=http://localhost:5173

# File Upload
UPLOAD_DIR=./uploads
MAX_FILE_SIZE=5242880
```

## API Endpoints

### Authentication

- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/google` - Start Google sign-in
- `GET /api/auth/google/callback` - Handle Google sign-in callback
- `POST /api/auth/logout` - Logout user
- `GET /api/auth/me` - Get current user
- `GET /api/auth/verify-email?token=xxx&email=xxx` - Verify email
- `POST /api/auth/resend-verification` - Resend verification email
- `POST /api/auth/forgot-password` - Request password reset
- `POST /api/auth/reset-password` - Reset password with token

### User Profile

- `GET /api/users/profile` - Get user profile
- `PUT /api/users/profile` - Update user profile
- `POST /api/users/change-password` - Change password
- `POST /api/users/request-password-change` - Request password change via email

### Admin

- `GET /api/admin/users` - Get all users (with pagination)
- `GET /api/admin/users/:id` - Get user by ID
- `DELETE /api/admin/users/:id` - Delete user
- `PATCH /api/admin/users/:id/status` - Update user status
- `GET /api/admin/stats` - Get dashboard statistics

## Request/Response Examples

### Register User

**Request:**
```bash
POST /api/auth/register
Content-Type: multipart/form-data

{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "Password123",
  "confirmPassword": "Password123",
  "phone": "+1234567890",
  "location": "New York",
  "bio": "Fashion enthusiast",
  "profilePhoto": <file>
}
```

**Response:**
```json
{
  "success": true,
  "message": "Registration successful. Please check your email to verify your account.",
  "user": {
    "id": "user_id",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "user",
    "profilePhoto": "/uploads/profile-1234567890.jpg",
    "isEmailVerified": false
  }
}
```

### Login

**Request:**
```bash
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "Password123"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Login successful",
  "user": {
    "id": "user_id",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "user",
    "profilePhoto": "/uploads/profile-1234567890.jpg",
    "isEmailVerified": true
  }
}
```

## Email Configuration

### Gmail Setup

1. Enable 2-Step Verification on your Google account
2. Generate an App Password:
   - Go to Google Account settings
   - Security → 2-Step Verification → App passwords
   - Generate password for "Mail"
3. Use the generated password in `EMAIL_PASS`

### Other Email Providers

Update `EMAIL_HOST` and `EMAIL_PORT` in `.env`:
- **Outlook**: `smtp-mail.outlook.com:587`
- **Yahoo**: `smtp.mail.yahoo.com:587`
- **Custom SMTP**: Use your provider's settings

## File Uploads

- Profile photos are stored in `./uploads` directory
- Supported formats: JPEG, JPG, PNG, GIF, WEBP
- Maximum file size: 5MB (configurable)
- Files are automatically renamed with unique identifiers

## Session Management

- Sessions are stored in MongoDB using `connect-mongo`
- Session duration: 7 days
- Secure cookies in production
- HttpOnly cookies for security

## Validation

All endpoints include:
- **Client-side validation** (handled by frontend)
- **Server-side validation** (using express-validator)

Validation rules:
- Email: Valid email format
- Password: Min 8 characters, uppercase, lowercase, number
- Name: 2-50 characters
- Phone: Valid phone format (optional)
- Bio: Max 500 characters

## Security Features

1. **Password Hashing**: bcrypt with salt rounds
2. **Session Security**: HttpOnly, Secure (production), SameSite
3. **Token Expiration**: 24 hours for email verification and password reset
4. **Input Validation**: Server-side validation on all inputs
5. **File Upload Security**: Type and size validation
6. **CORS**: Configured for frontend origin only

## Error Handling

All errors return consistent format:
```json
{
  "success": false,
  "message": "Error message",
  "errors": ["Detailed error messages"] // Optional
}
```

## Database Schema

### User Model

```javascript
{
  name: String (required),
  email: String (required, unique),
  password: String (required, hashed),
  phone: String (optional),
  location: String (optional),
  bio: String (optional, max 500),
  profilePhoto: String (optional),
  role: String (enum: 'user', 'admin', default: 'user'),
  isEmailVerified: Boolean (default: false),
  emailVerificationToken: String,
  emailVerificationExpires: Date,
  passwordResetToken: String,
  passwordResetExpires: Date,
  status: String (enum: 'active', 'inactive', default: 'active'),
  createdAt: Date,
  updatedAt: Date
}
```

## Testing

Test endpoints using:
- **Postman**
- **cURL**
- **Frontend application**

Example cURL:
```bash
# Register
curl -X POST http://localhost:5000/api/auth/register \
  -F "name=John Doe" \
  -F "email=john@example.com" \
  -F "password=Password123" \
  -F "confirmPassword=Password123"

# Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"john@example.com","password":"Password123"}' \
  -c cookies.txt
```

## Production Deployment

1. Set `NODE_ENV=production`
2. Use strong secrets for JWT and session
3. Configure secure MongoDB connection
4. Set up proper email service
5. Configure HTTPS
6. Set secure cookie options
7. Use environment variables for all sensitive data

## License

MIT



