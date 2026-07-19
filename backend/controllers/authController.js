const User = require('../models/User');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { registerSchema, loginSchema } = require('../validations/authValidation');

const generateToken = (id) => {
  const options = {};
  if (env.JWT_EXPIRES_IN) {
    options.expiresIn = env.JWT_EXPIRES_IN;
  }
  return jwt.sign({ id }, env.JWT_SECRET, options);
};

// Create a new driver profile with validation
const registerUser = async (req, res, next) => {
  try {
    const { error, value } = registerSchema.validate(req.body);
    if (error) {
      res.status(400);
      return next(new Error(error.details[0].message));
    }

    const { email, password, carrierName, mainOfficeAddress, homeTerminalAddress, truckNumber, trailerNumber } = value;

    const userExists = await User.findOne({ email });
    if (userExists) {
      res.status(400);
      return next(new Error('User already exists with this email'));
    }

    const user = await User.create({
      email,
      password,
      carrierName: carrierName || 'Unknown Carrier',
      mainOfficeAddress: mainOfficeAddress || '',
      homeTerminalAddress: homeTerminalAddress || '',
      truckNumber: truckNumber || '123',
      trailerNumber: trailerNumber || '20544'
    });

    if (user) {
      res.status(201).json({
        _id: user._id,
        email: user.email,
        carrierName: user.carrierName,
        token: generateToken(user._id)
      });
    } else {
      res.status(400);
      return next(new Error('Invalid user data'));
    }
  } catch (error) {
    next(error);
  }
};

// Authenticate user credentials and return access token
const loginUser = async (req, res, next) => {
  try {
    const { error, value } = loginSchema.validate(req.body);
    if (error) {
      res.status(400);
      return next(new Error(error.details[0].message));
    }

    const { email, password } = value;

    const user = await User.findOne({ email });
    if (user && (await user.matchPassword(password))) {
      res.json({
        _id: user._id,
        email: user.email,
        carrierName: user.carrierName,
        token: generateToken(user._id)
      });
    } else {
      res.status(401);
      return next(new Error('Invalid email or password'));
    }
  } catch (error) {
    next(error);
  }
};

// Fetch current logged-in driver's profile attributes
const getUserProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    if (user) {
      res.json(user);
    } else {
      res.status(404);
      return next(new Error('User not found'));
    }
  } catch (error) {
    next(error);
  }
};

module.exports = {
  registerUser,
  loginUser,
  getUserProfile
};
