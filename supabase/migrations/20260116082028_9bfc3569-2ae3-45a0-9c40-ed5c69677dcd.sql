-- Fix 1: Update the update_updated_at_column function to have search_path set
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Fix 2: Update cases RLS policy to be role-based instead of open to all authenticated users
-- First drop the existing overly permissive policy
DROP POLICY IF EXISTS "Authenticated users can view cases" ON public.cases;

-- Create a more restrictive policy based on roles and case involvement
CREATE POLICY "Users can view relevant cases"
ON public.cases
FOR SELECT
TO authenticated
USING (
  -- Admins and Auditors can see all cases
  has_role(auth.uid(), 'ADMIN'::app_role) OR 
  has_role(auth.uid(), 'AUDITOR'::app_role) OR
  has_role(auth.uid(), 'INVESTIGATOR'::app_role) OR
  has_role(auth.uid(), 'PROSECUTOR'::app_role) OR
  -- Case creator can see their own cases
  created_by = auth.uid() OR
  -- Users who have uploaded evidence to the case can see it
  EXISTS (
    SELECT 1 FROM public.evidence 
    WHERE evidence.case_id = cases.id 
    AND evidence.uploader_id = auth.uid()
  ) OR
  -- Custodians can see cases with evidence they're custodian of
  EXISTS (
    SELECT 1 FROM public.evidence 
    WHERE evidence.case_id = cases.id 
    AND evidence.current_custodian_id = auth.uid()
  )
);