/**
 * @file Token Utilities
 * @description JWT helper functions for generating and verifying access/refresh tokens.
 */

const jwt = require('jsonwebtoken');


// ── Configuration ────────────────────────────────────────────────────────────

const ACCESS_TOKEN_SECRET  = process.env.JWT_ACCESS_SECRET;
const REFRESH_TOKEN_SECRET = process.env.JWT_REFRESH_SECRET;

const ACCESS_TOKEN_EXPIRY  = process.env.JWT_ACCESS_EXPIRY  || '15m';
const REFRESH_TOKEN_EXPIRY = process.env.JWT_REFRESH_EXPIRY || '7d';


// ── Generate Access Token ────────────────────────────────────────────────────

/**
 * Generate a short-lived access token for authenticating API requests.
 *
 * @param   {Object} payload         - Data to encode in the token.
 * @param   {String} payload.userId  - User's ID.
 * @param   {String} payload.role    - User's role (admin / trainer / member).
 * @param   {String} payload.orgId   - Organization ID.
 * @returns {String}                 - Signed JWT token.
 * @throws  {Error}                  - If required fields are missing.
 */
const generateAccessToken = (payload) => {
  if (!payload.userId || !payload.role) {
    throw new Error('Missing required fields in token payload');
  }

  // orgId is required for all roles except superadmin
  if (payload.role !== 'superadmin' && !payload.orgId) {
    throw new Error('Missing required orgId in token payload');
  }

  const tokenPayload = {
    userId: payload.userId,
    role:   payload.role,
  };

  // Only include orgId if present (superadmin won't have one)
  if (payload.orgId) {
    tokenPayload.orgId = payload.orgId;
  }

  // Include isDemo flag if present
  if (payload.isDemo) {
    tokenPayload.isDemo = true;
  }

  const token = jwt.sign(
    tokenPayload,
    ACCESS_TOKEN_SECRET,
    {
      expiresIn: ACCESS_TOKEN_EXPIRY,
      issuer:    'gym-management-saas',
      audience:  'gym-users'
    }
  );

  return token;
};


// ── Generate Refresh Token ───────────────────────────────────────────────────

/**
 * Generate a long-lived refresh token used to obtain new access tokens
 * without requiring the user to log in again.
 *
 * @param   {Object} payload        - Data to encode in the token.
 * @param   {String} payload.userId - User's ID.
 * @returns {String}                - Signed JWT token.
 * @throws  {Error}                 - If userId is missing.
 */
const generateRefreshToken = (payload) => {
  if (!payload.userId) {
    throw new Error('userId is required for refresh token');
  }

  const token = jwt.sign(
    { userId: payload.userId },
    REFRESH_TOKEN_SECRET,
    {
      expiresIn: REFRESH_TOKEN_EXPIRY,
      issuer:    'gym-management-saas',
      audience:  'gym-users'
    }
  );

  return token;
};


// ── Verify Access Token ──────────────────────────────────────────────────────

/**
 * Verify and decode an access token.
 *
 * @param   {String} token - The JWT token to verify.
 * @returns {Object}       - Decoded token payload.
 * @throws  {Error}        - If the token is invalid or expired.
 */
const verifyAccessToken = (token) => {
  try {
    const decoded = jwt.verify(token, ACCESS_TOKEN_SECRET, {
      issuer:   'gym-management-saas',
      audience: 'gym-users'
    });

    return decoded;
  } catch (error) {
    if      (error.name === 'TokenExpiredError')  throw new Error('Access token has expired');
    else if (error.name === 'JsonWebTokenError')  throw new Error('Invalid access token');
    else                                          throw new Error('Token verification failed');
  }
};


// ── Verify Refresh Token ─────────────────────────────────────────────────────

/**
 * Verify and decode a refresh token.
 *
 * @param   {String} token - The JWT token to verify.
 * @returns {Object}       - Decoded token payload.
 * @throws  {Error}        - If the token is invalid or expired.
 */
const verifyRefreshToken = (token) => {
  try {
    const decoded = jwt.verify(token, REFRESH_TOKEN_SECRET, {
      issuer:   'gym-management-saas',
      audience: 'gym-users'
    });

    return decoded;
  } catch (error) {
    if      (error.name === 'TokenExpiredError')  throw new Error('Refresh token has expired. Please log in again.');
    else if (error.name === 'JsonWebTokenError')  throw new Error('Invalid refresh token');
    else                                          throw new Error('Token verification failed');
  }
};


// ── Exports ──────────────────────────────────────────────────────────────────

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken
};