const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

const sendWelcomeEmail = async ({ name, email, password }) => {
  const html = `
  <div style="font-family:Arial;max-width:600px;margin:auto;border:1px solid #eee;border-radius:10px;overflow:hidden">
    <div style="background:#2c3e50;color:white;padding:20px;text-align:center">
      <h2>Welcome to Your Sanchita's Application</h2>
    </div>

    <div style="padding:25px">
      <p>Hi <b>${name}</b>,</p>

      <p>Your account has been created successfully. Below are your login details:</p>

      <table style="width:100%;border-collapse:collapse;margin-top:15px">
        <tr>
          <td style="padding:10px;font-weight:bold">Email</td>
          <td>${email}</td>
        </tr>
        <tr>
          <td style="padding:10px;font-weight:bold">Password</td>
          <td>${password}</td>
        </tr>
      </table>

      <div style="text-align:center;margin-top:25px">
        <a href="https://www.sanchitamarine.in/login"
          style="background:#2c3e50;color:white;padding:12px 25px;text-decoration:none;border-radius:6px">
          Login Now
        </a>
      </div>

      <p style="margin-top:20px;font-size:12px;color:gray">
        Please change your password after first login.
      </p>
    </div>
  </div>
  `;

  await transporter.sendMail({
    from: `"Admin" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: "Your Account Credentials",
    html,
  });
};

module.exports = { sendWelcomeEmail };