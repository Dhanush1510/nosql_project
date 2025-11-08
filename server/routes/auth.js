const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const { LoginCredentials, SigninCredentials } = require('../models/User');
const { publishMessage, TOPICS } = require('../config/kafka');
const logger = require('../utils/logger');

const router = express.Router();

// Password validation middleware
const passwordValidation = [
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .withMessage('Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character')
];

// Signup Route
router.post('/signup', [
  body('username').trim().isLength({ min: 3, max: 30 }).withMessage('Username must be 3-30 characters'),
  body('email').isEmail().normalizeEmail().withMessage('Please provide a valid email'),
  ...passwordValidation
], async (req, res) => {
  try {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { username, email, password } = req.body;

    // Check if user already exists in signup credentials
    const existingUser = await SigninCredentials.findOne({
      $or: [{ email }, { username }]
    }).catch(() => null);

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User already exists with this email or username'
      });
    }

    // Hash password
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Save to signinCredentials collection
    const newUser = new SigninCredentials({
      username,
      email,
      password: hashedPassword
    });

    await newUser.save().catch((error) => {
      // Fallback to in-memory storage for development
      logger.warn('MongoDB save failed, using fallback storage');
      const users = global.signupUsers || [];
      users.push({ username, email, password: hashedPassword, id: Date.now().toString() });
      global.signupUsers = users;
    });

    // Publish signup data to Kafka topic (same format as MongoDB)
    const signupData = {
      id: newUser._id ? newUser._id.toString() : Date.now().toString(),
      username,
      email,
      password: hashedPassword, // Note: In production, consider not storing password in Kafka
      registrationDate: new Date(),
      isVerified: false
    };

    await publishMessage(TOPICS.SIGNUP || 'userSignup', signupData);

    logger.info(`New user registered: ${email}`);

    res.status(201).json({
      success: true,
      message: 'User registered successfully'
    });

  } catch (error) {
    logger.error('Signup error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error during signup'
    });
  }
});

// Login Route
router.post('/login', [
  body('username').trim().notEmpty().withMessage('Username is required'),
  body('password').notEmpty().withMessage('Password is required')
], async (req, res) => {
  try {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { username, password } = req.body;
    const trimmedUsername = username.trim();
    const trimmedPassword = password.trim();

    // First check if user exists in signup credentials
    let user = await SigninCredentials.findOne({
      $or: [{ email: trimmedUsername }, { username: trimmedUsername }]
    }).catch(() => null);

    // Fallback to in-memory storage
    if (!user) {
      const users = global.signupUsers || [];
      user = users.find(u => u.email === trimmedUsername || u.username === trimmedUsername);
    }

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(trimmedPassword, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Move user to login credentials collection
    const loginUser = {
      username: user.username,
      email: user.email,
      password: user.password,
      lastLogin: new Date()
    };

    await LoginCredentials.findOneAndUpdate(
      { email: user.email },
      { $set: loginUser },
      { upsert: true, new: true }
    ).catch((error) => {
      // Fallback storage
      logger.warn('MongoDB update failed, using fallback storage');
      const loginUsers = global.loginUsers || [];
      const existingIndex = loginUsers.findIndex(u => u.email === user.email);
      if (existingIndex >= 0) {
        loginUsers[existingIndex] = loginUser;
      } else {
        loginUsers.push(loginUser);
      }
      global.loginUsers = loginUsers;
    });

    // Publish login data to Kafka topic (same format as MongoDB)
    const loginData = {
      id: user._id ? user._id.toString() : (user.id || Date.now().toString()),
      username: user.username,
      email: user.email,
      password: user.password, // Note: In production, consider not storing password in Kafka
      lastLogin: new Date(),
      isActive: true
    };

    await publishMessage(TOPICS.LOGIN || 'userLogin', loginData);

    // Generate JWT token
    const token = jwt.sign(
      {
        userId: user._id || user.id || Date.now().toString(),
        username: user.username,
        email: user.email
      },
      process.env.JWT_SECRET || 'fallback_secret_key',
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    logger.info(`User logged in: ${user.email}`);

    res.json({
      success: true,
      message: 'Login successful',
      token,
      userDetails: {
        id: user._id || user.id || Date.now().toString(),
        username: user.username,
        email: user.email
      }
    });

  } catch (error) {
    logger.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error during login'
    });
  }
});

// Verify Token Route
router.get('/verify', async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'No token provided'
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret_key');
    
    res.json({
      success: true,
      userDetails: {
        id: decoded.userId,
        username: decoded.username,
        email: decoded.email
      }
    });

  } catch (error) {
    logger.error('Token verification error:', error);
    res.status(401).json({
      success: false,
      message: 'Invalid token'
    });
  }
});

module.exports = router;