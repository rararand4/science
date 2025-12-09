-- Admin role and notice system

-- 1. Add role column to profiles table
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'user' CHECK (role IN ('user', 'admin'));

-- 2. Add is_notice column to posts table
ALTER TABLE public.posts ADD COLUMN IF NOT EXISTS is_notice BOOLEAN DEFAULT false;

-- 3. Create index for notices
CREATE INDEX IF NOT EXISTS idx_posts_is_notice ON public.posts(is_notice, created_at DESC);

-- 4. Update RLS policies for notices

-- Drop existing notice-related policies if they exist
DROP POLICY IF EXISTS "Only admins can create notices" ON public.posts;
DROP POLICY IF EXISTS "Only admins can update notices" ON public.posts;
DROP POLICY IF EXISTS "Only admins can delete notices" ON public.posts;

-- Policy: Only admins can create notices
CREATE POLICY "Only admins can create notices" ON public.posts
  FOR INSERT
  WITH CHECK (
    CASE 
      WHEN is_notice = true THEN 
        EXISTS (
          SELECT 1 FROM public.profiles
          WHERE profiles.user_id = auth.uid()
          AND profiles.role = 'admin'
        )
      ELSE true
    END
  );

-- Policy: Only admins can mark posts as notices (update)
CREATE POLICY "Only admins can update notices" ON public.posts
  FOR UPDATE
  USING (
    CASE 
      WHEN is_notice = true THEN 
        EXISTS (
          SELECT 1 FROM public.profiles
          WHERE profiles.user_id = auth.uid()
          AND profiles.role = 'admin'
        )
      ELSE auth.uid() = user_id
    END
  );

-- Policy: Only admins can delete notices
CREATE POLICY "Only admins can delete notices" ON public.posts
  FOR DELETE
  USING (
    CASE 
      WHEN is_notice = true THEN 
        EXISTS (
          SELECT 1 FROM public.profiles
          WHERE profiles.user_id = auth.uid()
          AND profiles.role = 'admin'
        )
      ELSE auth.uid() = user_id
    END
  );

-- 5. Function to check if user is admin
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid()
    AND role = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 6. Set your account as admin (REPLACE 'your-user-id' with your actual user_id)
-- To find your user_id, run: SELECT id, email FROM auth.users;
-- Then uncomment and run:
-- UPDATE public.profiles SET role = 'admin' WHERE user_id = 'your-user-id-here';

-- Example: 
-- UPDATE public.profiles SET role = 'admin' WHERE user_id = '12345678-1234-1234-1234-123456789012';
