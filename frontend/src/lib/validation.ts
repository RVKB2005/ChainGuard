import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string()
    .trim()
    .email({ message: "Invalid email address" })
    .max(255, "Email too long"),
  password: z.string()
    .min(6, "Password must be at least 6 characters")
    .max(128, "Password too long")
});

export const signupSchema = z.object({
  name: z.string()
    .trim()
    .min(1, "Name is required")
    .max(200, "Name too long"),
  email: z.string()
    .trim()
    .email({ message: "Invalid email address" })
    .max(255, "Email too long"),
  password: z.string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password too long"),
  role: z.enum(['UPLOADER', 'CUSTODIAN', 'INVESTIGATOR', 'FORENSIC', 'PROSECUTOR', 'AUDITOR', 'ADMIN'])
});

export const evidenceSchema = z.object({
  caseId: z.string().uuid("Invalid case ID"),
  evidenceType: z.enum(['VIDEO', 'IMAGE', 'AUDIO', 'DOCUMENT', 'OTHER']),
  collectedBy: z.string()
    .trim()
    .min(1, "Collector name required")
    .max(200, "Name too long"),
  collectedAt: z.string().min(1, "Collection date/time required"),
  description: z.string()
    .trim()
    .min(10, "Description must be at least 10 characters")
    .max(5000, "Description too long"),
  location: z.string().max(500).optional().or(z.literal('')),
  sourceMethod: z.string()
    .trim()
    .min(1, "Source method required")
    .max(500, "Source method too long")
});

export const transferSchema = z.object({
  evidenceId: z.string().uuid("Invalid evidence ID"),
  toUserId: z.string().uuid("Invalid user ID"),
  reason: z.string()
    .trim()
    .min(10, "Reason must be at least 10 characters")
    .max(1000, "Reason too long"),
  notes: z.string().max(2000).optional()
});

export const analysisSchema = z.object({
  evidenceId: z.string().uuid("Invalid evidence ID"),
  toolsUsed: z.string()
    .trim()
    .min(1, "Tools used is required"),
  methodology: z.string()
    .trim()
    .min(20, "Methodology must be at least 20 characters"),
  findings: z.string()
    .trim()
    .min(20, "Findings must be at least 20 characters"),
  conclusion: z.string()
    .trim()
    .min(10, "Conclusion must be at least 10 characters")
});

export const certificate65BSchema = z.object({
  evidenceId: z.string().uuid("Invalid evidence ID"),
  certifierName: z.string()
    .trim()
    .min(2, "Certifier name is required"),
  certifierDesignation: z.string()
    .trim()
    .min(2, "Designation is required"),
  organization: z.string()
    .trim()
    .min(2, "Organization is required"),
  computerDetails: z.string()
    .trim()
    .min(10, "Computer details are required"),
  periodOfOperation: z.string()
    .trim()
    .min(5, "Period of operation is required")
});
