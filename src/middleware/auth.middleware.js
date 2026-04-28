const jwt = require('jsonwebtoken');
const jwksClient = require('jwks-rsa');

const client = jwksClient({
  jwksUri: process.env.COGNITO_JWKS_URI
});

function getKey(header, callback) {
  client.getSigningKey(header.kid, function (err, key) {
    const signingKey = key.getPublicKey();
    callback(null, signingKey);
  });
}

function verifyToken(req, res, next) {

  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'No token provided' });
  }

  const token = authHeader.split(' ')[1];

  jwt.verify(token, getKey, {
    issuer: process.env.COGNITO_JWKS_URI.split('/.well-known')[0],
    algorithms: ['RS256']
  }, (err, decoded) => {

    if (err) {
      return res.status(401).json({ message: 'Invalid token' });
    }

    // ✅ Attach user info
    req.user = decoded;

    next();
  });
}

module.exports = verifyToken;