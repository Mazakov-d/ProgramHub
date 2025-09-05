# ProgramHub

A comprehensive fitness and program management platform with web and mobile applications, built with Next.js, React Native, Express.js, and PostgreSQL.

## 🚀 Features

- **Program Management**: Create, organize, and manage fitness/learning programs
- **Calendar Integration**: Schedule programs and track progress
- **Plan Organization**: Organize programs into custom plans (formerly folders)
- **Progress Tracking**: Log activities, mark completion, and add personal notes
- **Cross-Platform**: Web application and mobile app (React Native + Expo)
- **File Upload**: Support for Excel, PDF, and CSV file parsing
- **User Authentication**: Secure JWT-based authentication
- **Social Features**: Like programs, view public programs

## 🏗️ Architecture

- **Frontend (Web)**: Next.js 14 + React + Tailwind CSS
- **Frontend (Mobile)**: React Native + Expo
- **Backend**: Node.js + Express.js
- **Database**: PostgreSQL + Prisma ORM
- **File Parser**: Python + FastAPI
- **Authentication**: JWT tokens

## 📋 Prerequisites

Before running the application, make sure you have the following installed:

- **Node.js** (v18 or higher)
- **npm** or **yarn**
- **PostgreSQL** (v12 or higher)
- **Python** (v3.8 or higher)
- **Git**

## 🛠️ Installation & Setup

### 1. Clone the Repository

```bash
git clone <your-repository-url>
cd ProgramHub
```

### 2. Database Setup

1. **Install PostgreSQL** and create a database:
```sql
CREATE DATABASE programhub;
```

2. **Set up environment variables**:
```bash
# Copy the example environment file
cp .env.example .env
```

3. **Edit `.env` file** with your database credentials:
```env
DATABASE_URL="postgresql://username:password@localhost:5432/programhub"
JWT_SECRET="your-super-secret-jwt-key-here"
PARSER_API_URL="http://localhost:8000"
```

### 3. Backend Setup

```bash
# Install dependencies
npm install

# Generate Prisma client
npx prisma generate

# Run database migrations
npx prisma migrate dev

# (Optional) Seed the database
npx prisma db seed
```

### 4. File Parser Service Setup

```bash
# Navigate to parser directory
cd parser

# Create virtual environment
python -m venv venv

# Activate virtual environment
# On Windows:
venv\Scripts\activate
# On macOS/Linux:
source venv/bin/activate

# Install Python dependencies
pip install -r requirements.txt

# Start the parser service
uvicorn main:app --reload --port 8000
```

### 5. Frontend Setup

#### Web Application
```bash
# Navigate to web directory
cd web

# Install dependencies
npm install

# Start development server
npm run dev
```

#### Mobile Application
```bash
# Navigate to mobile directory
cd mobile

# Install dependencies
npm install

# Start Expo development server
npx expo start
```

## 🚀 Running the Application

### Complete Startup Sequence

1. **Start PostgreSQL** (make sure it's running on port 5432)

2. **Start the File Parser Service**:
```bash
cd parser
source venv/bin/activate  # or venv\Scripts\activate on Windows
uvicorn main:app --reload --port 8000
```

3. **Start the Backend API**:
```bash
cd server
npm start
```

4. **Start the Web Application**:
```bash
cd web
npm run dev
```

5. **Start the Mobile Application** (in a new terminal):
```bash
cd mobile
npx expo start
```

### Access Points

- **Web Application**: http://localhost:3000
- **Backend API**: http://localhost:3001
- **File Parser API**: http://localhost:8000
- **Mobile App**: Use Expo Go app to scan QR code

## 📱 Mobile App Setup

1. **Install Expo Go** on your mobile device:
   - iOS: [App Store](https://apps.apple.com/app/expo-go/id982107779)
   - Android: [Google Play](https://play.google.com/store/apps/details?id=host.exp.exponent)

2. **Scan QR Code**: Use Expo Go to scan the QR code displayed in the terminal

3. **Development**: The app will automatically reload when you make changes

## 🗄️ Database Schema

The application uses the following main models:

- **User**: User accounts with authentication
- **Program**: Fitness/learning programs with content and metadata
- **Plan**: Organizational containers for programs (formerly folders)
- **Log**: User activity logs for scheduling and progress tracking
- **UserLike**: User likes for programs

## 🔧 Development

### Available Scripts

#### Backend (server/)
- `npm start` - Start the API server
- `npm run dev` - Start with nodemon for development

#### Web (web/)
- `npm run dev` - Start Next.js development server
- `npm run build` - Build for production
- `npm run start` - Start production server

#### Mobile (mobile/)
- `npx expo start` - Start Expo development server
- `npx expo start --tunnel` - Start with tunnel for external access

### Database Commands

```bash
# Generate Prisma client
npx prisma generate

# Create new migration
npx prisma migrate dev --name migration_name

# Reset database (WARNING: deletes all data)
npx prisma migrate reset

# View database in Prisma Studio
npx prisma studio
```

## 🐛 Troubleshooting

### Common Issues

1. **Port Already in Use**:
```bash
# Kill processes using ports
pkill -f "node.*3001"  # Backend
pkill -f "next.*3000"  # Web
```

2. **Database Connection Issues**:
   - Verify PostgreSQL is running
   - Check DATABASE_URL in .env file
   - Ensure database exists

3. **JWT Token Issues**:
   - Verify JWT_SECRET is set in .env
   - Clear browser localStorage if needed

4. **Mobile App Not Loading**:
   - Ensure backend is running on port 3001
   - Check network connectivity
   - Try `npx expo start --tunnel`

### Environment Variables

Required environment variables:

```env
DATABASE_URL="postgresql://username:password@localhost:5432/programhub"
JWT_SECRET="your-super-secret-jwt-key-here"
PARSER_API_URL="http://localhost:8000"
```

## 📁 Project Structure

```
ProgramHub/
├── server/                 # Backend API (Express.js)
│   ├── index.js           # Main server file
│   └── package.json
├── web/                   # Web frontend (Next.js)
│   ├── src/
│   │   ├── app/          # App router pages
│   │   ├── components/   # Reusable components
│   │   ├── contexts/     # React contexts
│   │   └── types.ts      # TypeScript types
│   └── package.json
├── mobile/                # Mobile app (React Native + Expo)
│   ├── src/
│   │   ├── screens/      # App screens
│   │   ├── components/   # Reusable components
│   │   ├── types/        # TypeScript types
│   │   └── utils/        # Utility functions
│   └── package.json
├── parser/                # File parsing service (Python + FastAPI)
│   ├── main.py           # FastAPI application
│   ├── requirements.txt  # Python dependencies
│   └── venv/             # Virtual environment
├── prisma/                # Database schema and migrations
│   ├── schema.prisma     # Database schema
│   └── migrations/       # Database migrations
├── .env                   # Environment variables
├── .gitignore            # Git ignore rules
└── README.md             # This file
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

If you encounter any issues or have questions:

1. Check the troubleshooting section above
2. Review the logs in the terminal
3. Check the browser console for errors
4. Create an issue in the GitHub repository

## 🎯 Key Features Implemented

- ✅ User authentication and authorization
- ✅ Program creation and management
- ✅ Plan organization system
- ✅ Calendar integration with scheduling
- ✅ Progress tracking with logs
- ✅ File upload and parsing (Excel, PDF, CSV)
- ✅ Cross-platform support (Web + Mobile)
- ✅ Responsive design
- ✅ Real-time updates
- ✅ Social features (likes, public programs)

---

**Happy coding! 🚀**
