import argon2 from 'argon2';
import { randomInt } from 'node:crypto';

export async function hashPassword(password: string): Promise<string> {
  return await argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 65536, // 64 MB
    timeCost: 3,
    parallelism: 1,
  });
}

export async function comparePasswords(
  plainPassword: string,
  hashedPassword: string,
): Promise<boolean> {
  return await argon2.verify(hashedPassword, plainPassword);
}

export function successResponse(message: string, data: unknown = null) {
  return { success: true, message, data };
}

// 6 digits code
export function generateOtp(): string {
  return String(randomInt(100000, 1000000));
}

export function addMinutes(minutes: number): Date {
  return new Date(Date.now() + minutes * 60 * 1000);
}

export function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
