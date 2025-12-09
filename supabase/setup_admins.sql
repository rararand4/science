-- Quick setup: Set specific accounts as admin

-- Set csuhyeok0514@gmail.com and 25_63@bssm.hs.kr as admins
UPDATE public.profiles 
SET role = 'admin' 
WHERE user_id IN (
  SELECT id FROM auth.users 
  WHERE email IN ('csuhyeok0514@gmail.com', '25_63@bssm.hs.kr')
);

-- Verify admin setup
SELECT 
  u.email,
  p.display_name,
  p.role,
  CASE 
    WHEN p.role = 'admin' THEN '✅ Admin'
    ELSE '❌ Not Admin'
  END as status
FROM auth.users u
LEFT JOIN public.profiles p ON u.id = p.user_id
WHERE u.email IN ('csuhyeok0514@gmail.com', '25_63@bssm.hs.kr');
