/**
 * Zod validation schemas for auth routes.
 *
 * Requirements: 1.2, 21.1
 */

import { z } from 'zod'

export const RegisterBody = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  display_name: z.string().min(2).max(50),
})

export const LoginBody = z.object({
  email: z.string().email(),
  password: z.string().min(1),
})

export const VerifyEmailBody = z.object({
  token: z.string().min(1),
})

export const ResendBody = z.object({
  email: z.string().email(),
})

export type RegisterBodyType = z.infer<typeof RegisterBody>
export type LoginBodyType = z.infer<typeof LoginBody>
export type VerifyEmailBodyType = z.infer<typeof VerifyEmailBody>
export type ResendBodyType = z.infer<typeof ResendBody>
