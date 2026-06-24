const transporter = require('./mailer');
require('dotenv').config();

const sendEmail = async (to, subject, html) => {
  try {
    await transporter.sendMail({
      from: process.env.MAIL_FROM,
      to,
      subject,
      html
    });
    console.log(`✉️  Email sent to ${to}`);
  } catch (err) {
    // Never crash the app if email fails
    console.error(`Email failed to ${to}:`, err.message);
  }
};

module.exports = sendEmail;