# ShopHeal - Self-Healing E-commerce Platform

A comprehensive MERN stack e-commerce application with self-healing capabilities, offline-first architecture, and Kafka integration.

## 🚀 Features

### Frontend (React + TypeScript)
- **Authentication System**: Secure login/signup with JWT tokens
- **Product Catalog**: Beautiful product grid with detailed product pages
- **Shopping Cart**: Offline-first cart with IndexedDB storage
- **Order Processing**: Complete checkout flow with customer details and payment
- **Self-Healing UI**: Error boundaries with dynamic component recovery
- **Responsive Design**: Mobile-first design with beautiful gradients

### Backend (Node.js + Express)
- **MongoDB Integration**: Separate collections for different data types
- **Kafka Integration**: Message queuing for order processing
- **Authentication**: JWT tokens with bcrypt password hashing
- **API Security**: Rate limiting, CORS, input validation
- **Error Handling**: Comprehensive error handling and logging

### Self-Healing Features
1. **Offline-First Cart System**: Uses IndexedDB and localStorage for offline functionality
2. **Dynamic UI Recovery**: Error boundaries fetch updated components from MongoDB GridFS

## 📁 Project Structure

```
├── src/                    # Frontend React application
│   ├── components/         # Reusable React components
│   ├── contexts/          # React context providers
│   ├── pages/             # Page components
│   ├── utils/             # Utility functions
│   ├── config/            # API configuration
│   └── data/              # Mock data
├── server/                # Backend Node.js application
│   ├── config/            # Database and Kafka configuration
│   ├── controllers/       # Business logic controllers
│   ├── middleware/        # Express middleware
│   ├── models/            # MongoDB schemas
│   ├── routes/            # API route definitions
│   ├── utils/             # Backend utilities
│   └── test/              # Backend testing
```

## 🛠️ Installation & Setup

### Prerequisites
- Node.js (v16 or higher)
- MongoDB (optional - fallback mode available)
- Apache Kafka (optional - simulation mode available)

### Frontend Setup
```bash
npm install
npm run dev
```

### Backend Setup
```bash
cd server
npm install
cp .env.example .env
# Edit .env with your configuration
npm run dev
```

## 🧪 Testing the Backend

To verify the backend is working correctly:

```bash
# Start the backend server
npm run dev:server

# In another terminal, run the tests
npm run test:backend
```

The test suite will verify:
- ✅ Health check endpoint
- ✅ User signup functionality
- ✅ User login with JWT token generation
- ✅ Add to cart with Kafka publishing
- ✅ Order initiation workflow
- ✅ Customer details submission
- ✅ Payment processing and data commitment

## 📊 MongoDB Collections

### Authentication Collections
- `loginCredentials`: Stores user login data with hashed passwords
- `signinCredentials`: Stores user registration data

### Cart & Order Collections
- `addToCart`: Real-time cart items with Kafka sync
- `prodDetails`: Final confirmed order details
- `custDetails`: Customer shipping information
- `payment`: Payment records and transaction history

## 🔄 Kafka Topics

- `addToCart`: Real-time cart operations
- `orderDetails`: Temporary order holding (until payment)
- `custDetails`: Temporary customer data (until payment)

## 🔐 API Endpoints

### Authentication
- `POST /api/auth/signup` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/verify` - Token verification

### Cart Management
- `POST /api/cart/add` - Add item to cart
- `DELETE /api/cart/remove/:itemId` - Remove item from cart
- `GET /api/cart/items` - Get user's cart items
- `PUT /api/cart/update/:itemId` - Update item quantity
- `DELETE /api/cart/clear` - Clear entire cart

### Order Processing
- `POST /api/order/initiate` - Initiate order (Kafka only)
- `GET /api/order/status/:orderId` - Get order status

### Customer Details
- `POST /api/customer/details` - Submit customer details (Kafka only)
- `GET /api/customer/details/:orderId` - Get customer details

### Payment Processing
- `POST /api/payment/process` - Process payment (commits all data to MongoDB)
- `GET /api/payment/status/:orderId` - Get payment status

## 🔧 Environment Variables

Create a `.env` file in the `server` directory:

```env
# MongoDB Configuration
MONGODB_URI=mongodb://localhost:27017/shopheal_ecommerce
DB_NAME=shopheal_ecommerce

# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_here
JWT_EXPIRES_IN=7d

# Server Configuration
PORT=5000
NODE_ENV=development

# Kafka Configuration (Optional)
KAFKA_BROKERS=localhost:9092
KAFKA_CLIENT_ID=shopheal-backend

# CORS Configuration
FRONTEND_URL=http://localhost:5173
```

## 🚀 Deployment

The application supports deployment to various platforms:
- Frontend: Bolt Hosting, Netlify, Vercel
- Backend: Heroku, AWS, DigitalOcean
- Database: MongoDB Atlas
- Message Queue: Confluent Cloud (Kafka)

## 🔍 Self-Healing Architecture

### Level 1: Offline-First Cart System
- Uses browser IndexedDB for persistent storage
- Automatic synchronization when connectivity returns
- Graceful degradation during network failures

### Level 2: Dynamic UI Recovery
- Error boundaries catch component crashes
- Automatic fetching of updated components from MongoDB GridFS
- Seamless recovery without full page reload

## 📱 Responsive Design

The application is fully responsive with:
- Mobile-first design approach
- Breakpoints for tablet and desktop
- Touch-friendly interface elements
- Optimized performance across devices

## 🎨 Design System

- **Colors**: Black and sky-blue gradient backgrounds
- **Typography**: Arial font family with proper hierarchy
- **Spacing**: 8px grid system for consistent layouts
- **Animations**: Smooth transitions and micro-interactions
- **Components**: Reusable, accessible UI components

## 🔒 Security Features

- Password hashing with bcrypt (12 salt rounds)
- JWT token authentication
- Input validation and sanitization
- Rate limiting and CORS protection
- SQL injection prevention
- XSS protection with helmet

## 📈 Performance Optimizations

- Lazy loading of components
- Image optimization
- Database indexing
- Efficient state management
- Minimal bundle size
- Fast development server

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.