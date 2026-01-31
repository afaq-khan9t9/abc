# Task & Reward Earning Platform

A complete full-stack web application for a task and reward earning platform built with Node.js, Express, MongoDB, and Bootstrap.

## Features

### User Features
- **User Authentication**: Secure registration and login with JWT tokens
- **Dashboard**: View balance, points, completed tasks, and recent activity
- **Quiz System**: Take quizzes to earn points with timer functionality
- **Video Watching**: Watch videos and earn points with progress tracking
- **Withdrawal System**: Request withdrawals to Easypaisa/JazzCash with admin approval
- **Profile Management**: Update personal information and change password

### Admin Features
- **User Management**: View, edit, and manage all users
- **Content Management**: Create and manage quizzes and videos
- **Withdrawal Management**: Approve/reject withdrawal requests
- **Dashboard Analytics**: View platform statistics and performance metrics
- **Settings Management**: Configure conversion rates and system settings

## Tech Stack

### Backend
- **Node.js** with **Express.js** framework
- **MongoDB** with **Mongoose** ODM
- **JWT** for authentication
- **bcrypt** for password hashing
- **Express Validator** for input validation
- **Express Rate Limit** for API protection

### Frontend
- **HTML5**, **CSS3**, **JavaScript** (ES6+)
- **Bootstrap 5** for responsive design
- **Font Awesome** for icons

## Project Structure

```
task-reward-platform/
├── backend/
│   ├── config/
│   │   └── database.js          # MongoDB connection
│   ├── controllers/
│   │   ├── authController.js    # Authentication logic
│   │   ├── quizController.js    # Quiz management
│   │   ├── videoController.js   # Video management
│   │   ├── withdrawalController.js # Withdrawal system
│   │   └── adminController.js   # Admin panel logic
│   ├── middleware/
│   │   ├── auth.js             # JWT authentication
│   │   ├── validation.js       # Input validation
│   │   └── errorHandler.js     # Error handling
│   ├── models/
│   │   ├── User.js             # User schema
│   │   ├── Quiz.js             # Quiz schema
│   │   ├── Video.js            # Video schema
│   │   ├── Task.js             # Task completion schema
│   │   └── Withdrawal.js       # Withdrawal schema
│   ├── routes/
│   │   ├── auth.js             # Auth routes
│   │   ├── quizzes.js          # Quiz routes
│   │   ├── videos.js           # Video routes
│   │   ├── withdrawals.js      # Withdrawal routes
│   │   └── admin.js            # Admin routes
│   ├── .env                    # Environment variables
│   ├── package.json            # Dependencies
│   └── server.js               # Main server file
├── frontend/
│   ├── public/
│   │   ├── css/
│   │   │   └── style.css       # Custom styles
│   │   ├── js/
│   │   │   └── app.js          # Frontend JavaScript
│   │   └── images/             # Static images
│   └── views/
│       └── index.html          # Main HTML file
└── README.md                   # This file
```

## Prerequisites

Before running this application, make sure you have the following installed:

- **Node.js** (v14 or higher)
- **MongoDB** (local installation or MongoDB Atlas)
- **Git** (for cloning the repository)

## Installation & Setup

### 1. Clone the Repository
```bash
git clone <repository-url>
cd task-reward-platform
```

### 2. Backend Setup

#### Install Dependencies
```bash
cd backend
npm install
```

#### Environment Configuration
Create a `.env` file in the `backend` directory with the following variables:

```env
# Server Configuration
PORT=5000
NODE_ENV=development

# Database
MONGODB_URI=mongodb://localhost:27017/task-reward-platform

# JWT
JWT_SECRET=your-super-secret-jwt-key-here
JWT_EXPIRE=7d

# Email (for password reset - placeholder)
EMAIL_FROM=noreply@taskreward.com

# Conversion Rates
POINTS_TO_PKR_RATE=0.1
MIN_WITHDRAWAL_AMOUNT=50

# Rate Limiting
RATE_LIMIT_AUTH=5
RATE_LIMIT_API=100

# Frontend URL (for password reset links)
FRONTEND_URL=http://localhost:3000
```

#### Start MongoDB
Make sure MongoDB is running on your system:
```bash
# On Windows
net start MongoDB

# On macOS
brew services start mongodb/brew/mongodb-community

# On Linux
sudo systemctl start mongod
```

#### Run the Backend Server
```bash
npm run dev  # For development (with nodemon)
# or
npm start    # For production
```

The backend server will start on `http://localhost:5000`

### 3. Frontend Setup

The frontend is served statically by the backend, so no additional setup is required. The main HTML file is located at `frontend/views/index.html` and will be accessible at `http://localhost:5000`.

## Usage

### Accessing the Application

1. Open your browser and navigate to `http://localhost:5000`
2. Register a new account or login with existing credentials
3. Start earning points by completing quizzes and watching videos
4. Request withdrawals once you have sufficient balance

### Admin Access

To access admin features:
1. Register a normal user account
2. Manually update the user's role to 'admin' in the database
3. Login with the admin account
4. Access admin panel through the user dropdown menu

### Sample Data

You can create sample quizzes and videos through the admin panel, or directly in the database.

Example Quiz Data:
```javascript
{
  title: "General Knowledge Quiz",
  description: "Test your general knowledge",
  questions: [
    {
      question: "What is the capital of Pakistan?",
      options: ["Karachi", "Lahore", "Islamabad", "Peshawar"],
      correctAnswer: 2
    }
  ],
  timeLimit: 600,
  points: 10
}
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/profile` - Update user profile
- `PUT /api/auth/change-password` - Change password

### Quizzes
- `GET /api/quizzes` - Get all quizzes
- `GET /api/quizzes/:id` - Get single quiz
- `POST /api/quizzes/:id/submit` - Submit quiz answers

### Videos
- `GET /api/videos` - Get all videos
- `POST /api/videos/:id/watch` - Start watching video
- `PUT /api/videos/:id/progress` - Update watch progress
- `POST /api/videos/:id/complete` - Complete video watching

### Withdrawals
- `GET /api/withdrawals` - Get user withdrawal history
- `POST /api/withdrawals` - Create withdrawal request

### Admin (Requires Admin Role)
- `GET /api/admin/users` - Get all users
- `GET /api/admin/dashboard` - Get dashboard statistics
- `GET /api/admin/withdrawals` - Get all withdrawals
- `PUT /api/admin/withdrawals/:id/approve` - Approve withdrawal
- `PUT /api/admin/withdrawals/:id/reject` - Reject withdrawal

## Security Features

- **JWT Authentication**: Secure token-based authentication
- **Password Hashing**: bcrypt with 12 salt rounds
- **Input Validation**: Comprehensive validation using express-validator
- **Rate Limiting**: Protection against brute force attacks
- **CORS**: Cross-origin resource sharing configuration
- **Helmet**: Security headers
- **IP Tracking**: Fraud prevention for task completion

## Development

### Adding New Features

1. **Models**: Create new Mongoose schemas in `backend/models/`
2. **Controllers**: Add business logic in `backend/controllers/`
3. **Routes**: Define API endpoints in `backend/routes/`
4. **Middleware**: Add custom middleware in `backend/middleware/`
5. **Frontend**: Update HTML, CSS, and JavaScript as needed

### Testing

```bash
# Run tests (if implemented)
npm test

# Check code linting
npm run lint
```

## Deployment

### Production Deployment

1. Set `NODE_ENV=production` in environment variables
2. Use a production MongoDB instance (MongoDB Atlas recommended)
3. Set strong `JWT_SECRET`
4. Configure proper CORS origins
5. Use a reverse proxy like Nginx
6. Enable SSL/HTTPS

### Environment Variables for Production

```env
NODE_ENV=production
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/task-reward-prod
JWT_SECRET=your-production-jwt-secret
FRONTEND_URL=https://yourdomain.com
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For support and questions:
- Create an issue in the repository
- Contact the development team

## Future Enhancements

- Email notifications for password reset and withdrawals
- Real ad integration (AdMob, etc.)
- Mobile app development
- Advanced analytics and reporting
- Multi-language support
- Social features (leaderboards, referrals)
- Payment gateway integration for instant withdrawals
