import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { Subscription, User } from '../models/index.js';

export function signToken(payload, expiresIn = env.jwtExpiresIn) {
  return jwt.sign(payload, env.jwtSecret, { expiresIn });
}

export async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const token = authHeader.slice(7);
    const decoded = jwt.verify(token, env.jwtSecret);
    if (decoded.purpose && decoded.purpose !== 'access') {
      return res.status(401).json({ error: 'Invalid token purpose' });
    }

    const user = await User.findById(decoded.sub);
    if (!user || user.deletedAt) {
      return res.status(401).json({ error: 'Account not found' });
    }
    if (user.accountStatus !== 'active') {
      return res.status(403).json({ error: 'Registration is not complete' });
    }
    if (user.isBlocked) {
      return res.status(403).json({ error: 'Account is blocked. Contact admin.' });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

export async function authenticateRegistration(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Registration verification required' });
    }

    const token = authHeader.slice(7);
    const decoded = jwt.verify(token, env.jwtSecret);
    if (decoded.purpose !== 'registration') {
      return res.status(401).json({ error: 'Invalid registration token' });
    }

    const user = await User.findById(decoded.sub).select(
      '+pendingRegistrationOrderId +pendingRegistrationAmountInr'
    );
    if (!user || user.deletedAt || user.accountStatus !== 'pending') {
      return res.status(401).json({ error: 'Registration session expired' });
    }
    if (user.isBlocked) {
      return res.status(403).json({ error: 'Account is blocked. Contact admin.' });
    }

    req.registrationUser = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired registration session' });
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    next();
  };
}

export async function getActiveSubscription(userId) {
  const now = new Date();
  return Subscription.findOne({
    userId,
    status: 'active',
    endDate: { $gt: now },
  })
    .sort({ endDate: -1 })
    .populate('packageId');
}

export async function requireActiveSubscription(req, res, next) {
  try {
    if (req.user?.role === 'admin') return next();
    const activeSub = await getActiveSubscription(req.user._id);
    if (!activeSub) {
      return res.status(403).json({
        error: 'Active subscription required to view full job details',
        code: 'SUBSCRIPTION_REQUIRED',
      });
    }
    req.subscription = activeSub;
    next();
  } catch (err) {
    next(err);
  }
}
