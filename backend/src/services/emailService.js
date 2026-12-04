'use strict';

const nodemailer = require('nodemailer');

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getTransporter() {
  const user = process.env.EMAIL_APP;
  const pass = process.env.EMAIL_APP_PASSWORD;
  if (!user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    auth: { user, pass },
  });
}

function getBodyHTMLEmailVerify(dataSend) {
  const fullName = escapeHtml(`${dataSend.firstName || ''} ${dataSend.lastName || ''}`.trim() || 'bạn');
  const link = escapeHtml(dataSend.redirectLink);
  return `
    <h3>Xin chào ${fullName}!</h3>
    <p>Bạn nhận được email này vì đã yêu cầu xác thực địa chỉ email tài khoản.</p>
    <p>Vui lòng nhấn vào đường dẫn bên dưới trong vòng 15 phút để hoàn tất xác minh:</p>
    <p><a href="${link}" target="_blank" rel="noopener noreferrer">Xác thực email</a></p>
    <p>Nếu bạn không thực hiện yêu cầu này, vui lòng bỏ qua email này.</p>
  `;
}

function getBodyHTMLEmailForgotPassword(dataSend) {
  const fullName = escapeHtml(`${dataSend.firstName || ''} ${dataSend.lastName || ''}`.trim() || 'bạn');
  const link = escapeHtml(dataSend.redirectLink);
  return `
    <h3>Xin chào ${fullName}!</h3>
    <p>Bạn nhận được email này vì đã yêu cầu đặt lại mật khẩu.</p>
    <p>Vui lòng nhấn vào đường dẫn bên dưới trong vòng 15 phút để tạo mật khẩu mới:</p>
    <p><a href="${link}" target="_blank" rel="noopener noreferrer">Đặt lại mật khẩu</a></p>
    <p>Nếu bạn không thực hiện yêu cầu này, vui lòng bỏ qua email này.</p>
  `;
}

async function sendSimpleEmail(dataSend) {
  const transporter = getTransporter();
  if (!transporter) {
    console.warn(`[EmailService] SMTP not configured; skipping "${dataSend.type}" email to ${dataSend.email}`);
    return { skipped: true };
  }

  const from = process.env.EMAIL_FROM || `"DATN E-Commerce" <${process.env.EMAIL_APP}>`;

  if (dataSend.type === 'verifyEmail') {
    return transporter.sendMail({
      from,
      to: dataSend.email,
      subject: 'Xác thực email | DATN E-Commerce',
      html: getBodyHTMLEmailVerify(dataSend),
    });
  }

  if (dataSend.type === 'forgotpassword') {
    return transporter.sendMail({
      from,
      to: dataSend.email,
      subject: 'Xác nhận quên mật khẩu | DATN E-Commerce',
      html: getBodyHTMLEmailForgotPassword(dataSend),
    });
  }

  return { skipped: true };
}

module.exports = {
  sendSimpleEmail,
};
