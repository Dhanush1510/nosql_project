const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { LoginCredentials, SigninCredentials } = require('../models/User');
const logger = require('../utils/logger');

class AuthController {
  // Handle user signup
  static async signup(req, res) {
    try {
      const { username, email, password } = req.body;

      // Check if user already exists
      const existingUser = await SigninCredentials.findOne({
        $or: [{ email }, { username }]
      });

      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: 'User already exists with this email or username'
        });
      }

      // Hash password using bcrypt
      const saltRounds = 12;
      const hashedPassword = await bcrypt.hash(password, saltRounds);

      // Save to signinCredentials collection
      const newUser = new SigninCredentials({
        username,
        email,
        password: hashedPassword
      });

      await newUser.save();
      logger.info(`New user registered: ${email}`);

      res.status(201).json({
        success: true,
        message: 'User registered successfully'
      });

    } catch (error) {
      logger.error('Signup controller error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error during signup'
      });
    }
  }

  // Handle user login
  static async login(req, res) {
    try {
      const { username, password } = req.body;

      // Find user in signup credentials
      const user = await SigninCredentials.findOne({
        $or: [{ email: username }, { username }]
      });

      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'Invalid credentials'
        });
      }

      // Verify password using bcrypt
      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        return res.status(401).json({
          success: false,
          message: 'Invalid credentials'
        });
      }

      // Move/update user in loginCredentials collection
      await LoginCredentials.findOneAndUpdate(
        { email: user.email },
        {
          username: user.username,
          email: user.email,
          password: user.password,
          lastLogin: new Date()
        },
        { upsert: true, new: true }
      );

      // Generate JWT token
      const token = jwt.sign(
        { 
          userId: user._id.toString(),
          username: user.username,
          email: user.email 
        },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN }
      );

      logger.info(`User logged in: ${user.email}`);

      res.json({
        success: true,
        message: 'Login successful',
        token,
        userDetails: {
          id: user._id.toString(),
          username: user.username,
          email: user.email
        }
      });

    } catch (error) {
      logger.error('Login controller error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error during login'
      });
    }
  }
}

module.exports = AuthController;