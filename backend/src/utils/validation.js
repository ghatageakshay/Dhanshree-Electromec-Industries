import { z } from 'zod';

export function calculateAge(dobInput, now = new Date()) {
  const dob = dobInput instanceof Date ? dobInput : new Date(dobInput);
  if (Number.isNaN(dob.getTime())) return -1;

  let age = now.getUTCFullYear() - dob.getUTCFullYear();
  const monthDiff = now.getUTCMonth() - dob.getUTCMonth();
  if (
    monthDiff < 0 ||
    (monthDiff === 0 && now.getUTCDate() < dob.getUTCDate())
  ) {
    age -= 1;
  }
  return age;
}

export function isAtLeast18(dobInput, now = new Date()) {
  const age = calculateAge(dobInput, now);
  return age >= 18 && age <= 100;
}

export const preferredLocationSchema = z.object({
  state: z.string().trim().min(1, 'State is required'),
  district: z.string().trim().min(1, 'District is required'),
  taluka: z.string().trim().optional().default(''),
  city: z.string().trim().optional().default(''),
});

export const addressSchema = z.object({
  line: z.string().trim().min(3, 'Address / street is required').max(200),
  pincode: z
    .string()
    .trim()
    .regex(/^[1-9]\d{5}$/, 'Enter a valid 6-digit PIN code'),
  state: z.string().trim().min(2).default('Maharashtra'),
  district: z.string().trim().min(2, 'District is required'),
  taluka: z.string().trim().optional().default(''),
  city: z.string().trim().optional().default(''),
});

export const dobSchema = z
  .string()
  .trim()
  .min(1, 'Date of birth is required')
  .refine((val) => !Number.isNaN(new Date(val).getTime()), 'Invalid date of birth')
  .refine((val) => isAtLeast18(val), 'You must be at least 18 years old to register');

export const genderSchema = z.enum(['male', 'female', 'other'], {
  errorMap: () => ({ message: 'Please select gender' }),
});

export const EDUCATION_OPTIONS = [
  'Below 10th',
  '10th (SSC)',
  '12th (HSC)',
  'ITI / Wireman',
  'Diploma',
  'Graduate',
  'Post Graduate',
];
