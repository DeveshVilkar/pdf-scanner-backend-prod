const jwt = require('jsonwebtoken');
const jwksClient = require('jwks-rsa');

const client = jwksClient({
  jwksUri: 'https://cognito-idp.ap-south-1.amazonaws.com/ap-south-1_ew9eCAIdM/.well-known/jwks.json'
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
    issuer: 'https://cognito-idp.ap-south-1.amazonaws.com/ap-south-1_ew9eCAIdM',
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