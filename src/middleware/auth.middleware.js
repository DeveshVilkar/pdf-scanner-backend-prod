const jwt = require('jsonwebtoken');
const jwksClient = require('jwks-rsa');
const logger = require('../utils/logger');

const client = jwksClient({
  jwksUri: process.env.COGNITO_JWKS_URI
});

function getKey(header, callback) {
  client.getSigningKey(header.kid, (err, key) => {
    if (err) {
      callback(err);
    } else {
      const signingKey = key.getPublicKey();
      callback(null, signingKey);
    }
  });
}

const verifyCognitoToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Unauthorized: No token provided'
    });
  }

  const token = authHeader.slice(7); // Remove 'Bearer '

  jwt.verify(token, getKey, {
    audience: process.env.COGNITO_CLIENT_ID,
    issuer: `https://cognito-idp.${process.env.COGNITO_REGION}.amazonaws.com/${process.env.COGNITO_USER_POOL_ID}`
  }, (err, decoded) => {
    if (err) {
      logger.error('Token verification failed:', err.message);
      return res.status(403).json({
        success: false,
        message: 'Unauthorized: Invalid token'
      });
    }
    
    // Attach user info to request
    req.user = {
      sub: decoded.sub,
      email: decoded.email,
      email_verified: decoded.email_verified
    };
    
    next();
  });
};

module.exports = { verifyCognitoToken };
