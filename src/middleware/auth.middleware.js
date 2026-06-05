const jwt = require('jsonwebtoken');
const jwksClient = require('jwks-rsa');

const client = jwksClient({
  jwksUri: process.env.COGNITO_JWKS_URI
});

function getKey(header, callback) {
  client.getSigningKey(header.kid, (err, key) => {
    if (err) {
      return callback(err);
    }

    const signingKey = key.getPublicKey();
    callback(null, signingKey);
  });
}

const verifyCognitoToken = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'No token provided'
    });
  }

  const token = authHeader.split(' ')[1];

  jwt.verify(
    token,
    getKey,
    {
      issuer: `https://cognito-idp.${process.env.AWS_REGION}.amazonaws.com/${process.env.COGNITO_USER_POOL_ID}`
    },
    (err, decoded) => {
      if (err) {
        console.error('JWT VERIFY ERROR:', err);

        return res.status(403).json({
          success: false,
          message: err.message
        });
      }

      console.log('JWT VERIFIED');

      req.user = {
        sub: decoded.sub,
        username: decoded.username,
        client_id: decoded.client_id,
        token_use: decoded.token_use
      };

      next();
    }
  );
};

module.exports = verifyCognitoToken;