-- Fix: plan_data kolonunu nullable yap
-- Çünkü plan henüz oluşturulmamışken NULL olması normal

ALTER TABLE weekly_plans 
ALTER COLUMN plan_data DROP NOT NULL;

-- Alternatif: Eğer mevcut NULL değerler varsa temizle
UPDATE weekly_plans 
SET plan_data = '{}'::jsonb 
WHERE plan_data IS NULL;

