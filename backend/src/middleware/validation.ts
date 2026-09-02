import { Request, Response, NextFunction } from 'express';
import { z, ZodSchema } from 'zod';

export const validate = (schema: ZodSchema) => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      schema.parse(req.body);
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          error: 'Validation failed',
          details: error.errors.map(e => ({
            field: e.path.join('.'),
            message: e.message
          }))
        });
      }
      return res.status(400).json({ error: 'Invalid request data' });
    }
  };
};

// Validation schemas
export const schemas = {
  login: z.object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
  }),

  register: z.object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    name: z.string().min(2, 'Name must be at least 2 characters').max(255),
    role: z.enum(['ADMIN', 'UPLOADER', 'CUSTODIAN', 'INVESTIGATOR', 'FORENSIC', 'PROSECUTOR', 'AUDITOR']),
    agency_id: z.string().optional(),
    badge_number: z.string().optional(),
    designation: z.string().optional(),
  }),

  createCase: z.object({
    case_number: z.string().min(1, 'Case number is required'),
    fir_number: z.string().optional(),
    title: z.string().min(5, 'Title must be at least 5 characters'),
    description: z.string().optional(),
    assigned_investigator: z.string().uuid().optional(),
  }),

  evidenceUpload: z.object({
    case_id: z.string().uuid('Invalid case ID'),
    evidence_type: z.enum(['VIDEO', 'IMAGE', 'AUDIO', 'DOCUMENT', 'OTHER']),
    source_method: z.string().min(1, 'Source method is required'),
    collected_by: z.string().min(1, 'Collector name is required'),
    collected_at: z.string().min(1, 'Collection date is required'),
    location: z.string().optional(),
    description: z.string().min(10, 'Description must be at least 10 characters'),
  }),

  transferRequest: z.object({
    evidence_id: z.string().uuid('Invalid evidence ID'),
    to_user_id: z.string().uuid('Invalid user ID'),
    reason: z.string().min(10, 'Reason must be at least 10 characters'),
    notes: z.string().optional(),
  }),

  transferResponse: z.object({
    approved: z.boolean(),
    notes: z.string().optional(),
  }),

  analysisSubmit: z.object({
    evidence_id: z.string().uuid('Invalid evidence ID'),
    tools_used: z.string().min(1, 'Tools used is required'),
    methodology: z.string().min(20, 'Methodology must be at least 20 characters'),
    findings: z.string().min(20, 'Findings must be at least 20 characters'),
    conclusion: z.string().min(10, 'Conclusion must be at least 10 characters'),
  }),

  certificate65B: z.object({
    evidence_id: z.string().uuid('Invalid evidence ID'),
    certifier_name: z.string().min(2, 'Certifier name is required'),
    certifier_designation: z.string().min(2, 'Designation is required'),
    organization: z.string().min(2, 'Organization is required'),
    computer_details: z.string().min(10, 'Computer details are required'),
    period_of_operation: z.string().min(5, 'Period of operation is required'),
  }),
};
