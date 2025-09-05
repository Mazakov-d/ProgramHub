# ProgramHub API Server

A robust Express.js API server for the ProgramHub platform, built with PostgreSQL and Prisma.

## 🚀 Features

- **User Authentication**: JWT-based auth with bcrypt password hashing
- **Program Management**: CRUD operations, forking, and liking
- **Folder Organization**: Nested folder structure with programs
- **Session Tracking**: Workout/study session management
- **Progress Logging**: Track completion and notes for sessions
- **RESTful API**: Clean, consistent endpoint design

## 🛠️ Tech Stack

- **Runtime**: Node.js + Express.js
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: JWT + bcrypt
- **Validation**: Built-in request validation
- **CORS**: Cross-origin resource sharing enabled

## 📋 Prerequisites

- Node.js 18+
- PostgreSQL 16+
- npm or yarn

## 🔧 Installation

1. **Clone and install dependencies:**
   ```bash
   npm install
   ```

2. **Set up environment variables:**
   ```bash
   cp .env.example .env
   # Edit .env with your database credentials
   ```

3. **Set up database:**
   ```bash
   npm run db:generate    # Generate Prisma client
   npm run db:migrate     # Run database migrations
   npm run db:seed        # Seed with sample data
   ```

4. **Start the server:**
   ```bash
   npm run dev            # Development mode with nodemon
   npm start             # Production mode
   ```

## 🌐 API Endpoints

### Authentication

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| `POST` | `/api/auth/signup` | User registration | No |
| `POST` | `/api/auth/login` | User login | No |
| `GET` | `/api/auth/profile` | Get user profile | Yes |

### Programs

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| `GET` | `/api/programs` | List programs (with search/filter) | No |
| `GET` | `/api/programs/:id` | Get program details | No |
| `POST` | `/api/programs` | Create new program | Yes |
| `PUT` | `/api/programs/:id` | Update program | Yes |
| `DELETE` | `/api/programs/:id` | Delete program | Yes |
| `POST` | `/api/programs/:id/fork` | Fork a program | Yes |
| `POST` | `/api/programs/:id/like` | Like a program | Yes |

### Folders

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| `GET` | `/api/folders` | List user's folders | Yes |
| `GET` | `/api/folders/:id` | Get folder details | Yes |
| `POST` | `/api/folders` | Create new folder | Yes |
| `PUT` | `/api/folders/:id` | Update folder | Yes |
| `DELETE` | `/api/folders/:id` | Delete folder | Yes |

### Sessions

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| `GET` | `/api/sessions` | List sessions (with program filter) | Yes |
| `POST` | `/api/sessions` | Create new session | Yes |
| `PUT` | `/api/sessions/:id` | Update session | Yes |
| `DELETE` | `/api/sessions/:id` | Delete session | Yes |

### Logs

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| `GET` | `/api/logs` | List user's logs | Yes |
| `POST` | `/api/logs` | Create new log entry | Yes |
| `PUT` | `/api/logs/:id` | Update log entry | Yes |

### Health Check

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| `GET` | `/api/health` | Server health status | No |

## 🔐 Authentication

The API uses JWT (JSON Web Tokens) for authentication. Include the token in the Authorization header:

```bash
Authorization: Bearer <your-jwt-token>
```

### Token Format
```json
{
  "userId": "user-id",
  "email": "user@example.com",
  "exp": 1234567890
}
```

## 📊 Database Schema

### Core Models

- **User**: Authentication and profile data
- **Program**: Main content with forking support
- **Folder**: Hierarchical organization
- **Session**: Individual workout/study sessions
- **Log**: Progress tracking and notes

### Relationships

- Users own Programs, Folders, and Logs
- Programs can be forked from other Programs
- Folders can contain Programs and sub-Folders
- Sessions belong to Programs
- Logs link Users to Sessions

## 🧪 Testing

### Sample Data

The seed script creates:
- 2 test users (john@example.com, jane@example.com)
- Sample programs, folders, and sessions
- Test credentials: `password123`

### API Testing

Test the API with curl or Postman:

```bash
# Health check
curl http://localhost:3001/api/health

# Get public programs
curl http://localhost:3001/api/programs?isPublic=true

# Login (get token)
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"john@example.com","password":"password123"}'
```

## 🚀 Development

### Scripts

```bash
npm run dev          # Start development server
npm run start        # Start production server
npm run db:generate  # Generate Prisma client
npm run db:migrate   # Run database migrations
npm run db:studio    # Open Prisma Studio
npm run db:seed      # Seed database with sample data
```

### Environment Variables

```env
DATABASE_URL="postgresql://user:password@localhost:5432/database"
JWT_SECRET="your-super-secret-jwt-key"
PORT=3001
NODE_ENV=development
```

## 🔒 Security Features

- **Password Hashing**: bcrypt with salt rounds
- **JWT Expiration**: 24-hour token validity
- **Input Validation**: Request body validation
- **Authorization**: Resource ownership checks
- **CORS**: Configurable cross-origin policies

## 📝 Error Handling

The API returns consistent error responses:

```json
{
  "error": "Error message description"
}
```

Common HTTP status codes:
- `200` - Success
- `201` - Created
- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `500` - Internal Server Error

## 🚀 Deployment

### Production Considerations

1. **Environment Variables**: Set secure JWT_SECRET
2. **Database**: Use production PostgreSQL instance
3. **HTTPS**: Enable SSL/TLS in production
4. **Rate Limiting**: Implement API rate limiting
5. **Logging**: Add structured logging
6. **Monitoring**: Health checks and metrics

### Docker Support

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3001
CMD ["npm", "start"]
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the ISC License.
