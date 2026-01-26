-- ============================================================================
-- Migration: Update text length constraints
-- ============================================================================
-- Description: Changes minimum text length from 1000 to 100 characters
-- Affected Tables: generations, generation_error_logs
-- ============================================================================

-- Drop existing constraints
ALTER TABLE public.generations 
DROP CONSTRAINT IF EXISTS generations_source_text_length_check;

ALTER TABLE public.generation_error_logs 
DROP CONSTRAINT IF EXISTS generation_error_logs_source_text_length_check;

-- Add new constraints with updated minimum (100 instead of 1000)
ALTER TABLE public.generations 
ADD CONSTRAINT generations_source_text_length_check 
CHECK (source_text_length BETWEEN 100 AND 10000);

ALTER TABLE public.generation_error_logs 
ADD CONSTRAINT generation_error_logs_source_text_length_check 
CHECK (source_text_length BETWEEN 100 AND 10000);

-- ============================================================================
-- MIGRATION COMPLETE
-- ============================================================================
