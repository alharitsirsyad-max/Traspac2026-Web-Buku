/**
 * Mailer abstraction — Brevo (ex-Sendinblue) implementation.
 *
 * Uses Brevo Transactional Email REST API.
 * Free tier: 300 emails/day, no domain verification required.
 *
 * Requirements: 1.1, 23.1
 */

import { config } from '../config/env.js'

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------
export interface Mailer {
  sendVerificationEmail(to: string, token: string): Promise<void>
}

// ---------------------------------------------------------------------------
// Brevo implementation
// ---------------------------------------------------------------------------
export class BrevoMailer implements Mailer {
  async sendVerificationEmail(to: string, token: string): Promise<void> {
    const verificationLink = `${config.FRONTEND_ORIGIN}/verifikasi-email?token=${token}`

    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': config.BREVO_API_KEY,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        sender: { name: 'Buku', email: config.EMAIL_FROM },
        to: [{ email: to }],
        subject: 'Verifikasi email Buku kamu',
        htmlContent: `
          <p>Selamat datang di Buku!</p>
          <p>Klik link di bawah untuk memverifikasi email kamu:</p>
          <p><a href="${verificationLink}">Verifikasi Email</a></p>
          <p>Link ini berlaku selama 24 jam.</p>
          <p>Jika kamu tidak mendaftar di Buku, abaikan email ini.</p>
        `.trim(),
      }),
    })

    if (!response.ok) {
      const text = await response.text()
      throw new Error(`Brevo API error (${String(response.status)}): ${text}`)
    }
  }
}

export const mailer = new BrevoMailer()
