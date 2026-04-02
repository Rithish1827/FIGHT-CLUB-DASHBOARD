import nodemailer from 'nodemailer';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const { to, subject, html, text } = req.body;

    if (!to || !subject || !html) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
      console.warn("SMTP credentials missing. Email not sent.");
      return res.status(500).json({ error: 'SMTP Configuration Missing' });
    }

    // Configure nodemailer with environment variables
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: process.env.SMTP_PORT || 465,
      secure: process.env.SMTP_PORT == 465 || process.env.SMTP_HOST === 'smtp.gmail.com', // true for 465 (default for gmail), false for other ports
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    // Auto-generate plain text from HTML if text is not provided to lower spam score
    const plainText = text || html.replace(/<[^>]*>?/gm, '\n').replace(/\n\s*\n/g, '\n').trim();

    const info = await transporter.sendMail({
      from: `"Fight Club Dashboard" <${process.env.SMTP_USER}>`, // EXACT match required for SPF/DMARC compliance (avoids spam)
      replyTo: process.env.SMTP_USER,
      to: Array.isArray(to) ? to.join(', ') : to,
      subject: subject,
      text: plainText, // Adding a plain text version drastically lowers spam likelihood
      html: html,
    });

    res.status(200).json({ success: true, messageId: info.messageId });
  } catch (error) {
    console.error('Error sending email:', error);
    res.status(500).json({ error: 'Internal Server Error', details: error.message });
  }
}
