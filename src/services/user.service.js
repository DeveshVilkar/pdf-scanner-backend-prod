const crypto = require("crypto");

const {
  AdminCreateUserCommand,
  AdminSetUserPasswordCommand,
  AdminDisableUserCommand,
  AdminEnableUserCommand,
  AdminDeleteUserCommand,
} = require("@aws-sdk/client-cognito-identity-provider");

const cognitoClient = require("../config/cognito");
const { getPool } = require("../config/database");
const { sendWelcomeEmail } = require("../utils/email");
const { v4: uuidv4 } = require("uuid");

const createUser = async (payload) => {
  const pool = getPool();
  const conn = await pool.getConnection();

  try {
    const { name, email, role, status } = payload;
    const userId = uuidv4();
    const password = crypto.randomBytes(4).toString("hex") + "@A1";

    // Create Cognito user
    const cognitoResponse = await cognitoClient.send(
      new AdminCreateUserCommand({
        UserPoolId: process.env.COGNITO_USER_POOL_ID,
        Username: email,
        MessageAction: "SUPPRESS",
        UserAttributes: [
          { Name: "email", Value: email },
          { Name: "email_verified", Value: "true" },
          { Name: "name", Value: name },
        ],
      })
    );

    // Get Cognito sub
    const cognitoSub = cognitoResponse.User?.Attributes?.find(
      (attr) => attr.Name === "sub"
    )?.Value;

    // Set permanent password
    await cognitoClient.send(
      new AdminSetUserPasswordCommand({
        UserPoolId: process.env.COGNITO_USER_POOL_ID,
        Username: email,
        Password: password,
        Permanent: true,
      })
    );

    // Save user in DB
    await conn.execute(
      `
      INSERT INTO users (
        userId,
        cognito_sub,
        name,
        email,
        role,
        status
      )
      VALUES (?, ?, ?, ?, ?, ?)
      `,
      [userId, cognitoSub, name, email, role, status]
    );

    // Send email
    await sendWelcomeEmail({
      name,
      email,
      password,
    });

    return {
      userId,
      cognitoSub,
      name,
      email,
      role,
      status,
      emailSent: true,
    };
  } catch (error) {
    throw error;
  } finally {
    conn.release();
  }
};

const updateUser = async (userId, payload) => {
  const pool = getPool();
  const conn = await pool.getConnection();

  try {
    const [users] = await conn.execute(
      `SELECT * FROM users WHERE userId = ?`,
      [userId]
    );

    if (!users.length) throw new Error("User not found");

    const user = users[0];

    if (payload.status === "INACTIVE" && user.status === "ACTIVE") {  
      await cognitoClient.send(
        new AdminDisableUserCommand({
          UserPoolId: process.env.COGNITO_USER_POOL_ID,
          Username: user.email,
        })
      );
    }

    if (payload.status === "ACTIVE" && user.status === "INACTIVE") {
      await cognitoClient.send(
        new AdminEnableUserCommand({
          UserPoolId: process.env.COGNITO_USER_POOL_ID,
          Username: user.email,
        })
      );
    }

    await conn.execute(
      `UPDATE users SET name=?, role=?, status=? WHERE userId=?`,
      [payload.name, payload.role, payload.status, userId]
    );

    return true;
  } finally {
    conn.release();
  }
};

const deleteUser = async (userId) => {
  const pool = getPool();
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    // Find user
    const [users] = await conn.execute(
      `SELECT * FROM users WHERE userId = ?`,
      [userId]
    );

    if (!users.length) {
      throw new Error("User not found");
    }

    const user = users[0];

    // Delete from Cognito
    await cognitoClient.send(
      new AdminDeleteUserCommand({
        UserPoolId: process.env.COGNITO_USER_POOL_ID,
        Username: user.email,
      })
    );

    // Delete from MySQL
    await conn.execute(
      `DELETE FROM users WHERE userId = ?`,
      [userId]
    );

    await conn.commit();

    return true;

  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
};

const listUsers = async () => {
  const pool = getPool();
  const conn = await pool.getConnection();

  try {
    const [rows] = await conn.execute(`SELECT * FROM users`);
    return rows;
  } finally {
    conn.release();
  }
};

const getUserByCognitoSub = async (cognitoSub) => {
  const pool = getPool();
  const conn = await pool.getConnection();

  try {
    const [rows] = await conn.execute(
      `
      SELECT
        userId,
        cognito_sub,
        name,
        email,
        role,
        status,
        created_at,
        updated_at
      FROM users
      WHERE cognito_sub = ?
      `,
      [cognitoSub]
    );

    if (!rows.length) {
      throw new Error("User not found");
    }

    return rows[0];
  } finally {
    conn.release();
  }
};

module.exports = {
  createUser,
  updateUser,
  deleteUser,
  listUsers,
  getUserByCognitoSub
};