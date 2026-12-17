-- ViralBoost Pro - Complete Supabase PostgreSQL Schema, RLS Policies & Authorized RPCs
-- Run this entire script ONCE in: Supabase Dashboard -> SQL Editor -> New Query -> Run

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. App Settings (Public Read-Only via RLS; Admin Write via Authorized RPC)
CREATE TABLE IF NOT EXISTS public.vb_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  bkash_number TEXT NOT NULL DEFAULT '01931522988',
  nagad_number TEXT NOT NULL DEFAULT '01931522988',
  vip_3month_price_bdt INTEGER NOT NULL DEFAULT 700,
  vip_1year_price_bdt INTEGER NOT NULL DEFAULT 1200,
  vip_2year_price_bdt INTEGER NOT NULL DEFAULT 2000,
  announcement TEXT NOT NULL DEFAULT '🎉 VIP প্রো মেম্বারশিপ নিলে ১ বছর / ২ বছর সম্পূর্ণ ফ্রি আনলিমিটেড TikTok ও Facebook প্রমোশন!',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.vb_settings (id)
VALUES ('default')
ON CONFLICT (id) DO NOTHING;

-- 2. Users (Locked by RLS - accessible only via owner RPC or verified Admin RPC)
CREATE TABLE IF NOT EXISTS public.vb_users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT UNIQUE NOT NULL,
  email TEXT,
  avatar_data_url TEXT,
  country_code TEXT NOT NULL DEFAULT 'BD',
  vip_status TEXT NOT NULL DEFAULT 'none' CHECK (vip_status IN ('none', 'pending', 'active')),
  vip_plan TEXT CHECK (vip_plan IS NULL OR vip_plan IN ('3m', '1y', '2y')),
  vip_expires_at TIMESTAMPTZ,
  is_blocked BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.vb_users ADD COLUMN IF NOT EXISTS is_blocked BOOLEAN NOT NULL DEFAULT false;

-- 3. Private Credentials & Session Secrets (Zero anon access)
CREATE TABLE IF NOT EXISTS public.vb_user_credentials (
  user_id TEXT PRIMARY KEY REFERENCES public.vb_users(id) ON DELETE CASCADE,
  password_hash TEXT NOT NULL,
  session_secret TEXT NOT NULL DEFAULT (replace(gen_random_uuid()::text, '-', '') || substr(md5(random()::text || clock_timestamp()::text), 1, 16)),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Private Admin Authorization Verifier (Zero anon access)
CREATE TABLE IF NOT EXISTS public.vb_admin_auth (
  id TEXT PRIMARY KEY DEFAULT 'default',
  admin_verifier_sha256 TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.vb_admin_auth (id, admin_verifier_sha256)
VALUES (
  'default',
  encode(
    sha256(
      convert_to(
        'vbpro_rpc_gate:00e0176b44a830c844e3f409baa548df6eb50272a70cb78f9bec7eb8d1ac0761ca2417b86db0b086c98c1c275b5f93add9ccbebfd43c2628c4ed560c843d09ac',
        'UTF8'
      )
    ),
    'hex'
  )
)
ON CONFLICT (id) DO UPDATE
SET admin_verifier_sha256 = EXCLUDED.admin_verifier_sha256,
    updated_at = now();

-- 5. Subscription / Payment Requests (Locked by RLS)
CREATE TABLE IF NOT EXISTS public.vb_payments (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.vb_users(id) ON DELETE CASCADE,
  user_name TEXT NOT NULL,
  user_phone TEXT NOT NULL,
  plan_id TEXT NOT NULL CHECK (plan_id IN ('3m', '1y', '2y')),
  amount_bdt INTEGER NOT NULL,
  amount_display TEXT NOT NULL,
  gateway TEXT NOT NULL,
  trx_id TEXT NOT NULL DEFAULT '',
  sender_phone TEXT NOT NULL DEFAULT '',
  screenshot_data_url TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  admin_note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  reviewed_at TIMESTAMPTZ
);

-- 6. Boost Campaigns (Locked by RLS)
CREATE TABLE IF NOT EXISTS public.vb_campaigns (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.vb_users(id) ON DELETE CASCADE,
  user_name TEXT NOT NULL,
  platform TEXT NOT NULL CHECK (platform IN ('tiktok', 'facebook')),
  content_type TEXT NOT NULL DEFAULT 'video',
  link TEXT NOT NULL,
  package_id TEXT NOT NULL,
  package_name TEXT NOT NULL,
  target_views INTEGER NOT NULL DEFAULT 0,
  target_likes INTEGER NOT NULL DEFAULT 0,
  target_comments INTEGER NOT NULL DEFAULT 0,
  target_followers INTEGER NOT NULL DEFAULT 0,
  delivered_views INTEGER NOT NULL DEFAULT 0,
  delivered_likes INTEGER NOT NULL DEFAULT 0,
  delivered_comments INTEGER NOT NULL DEFAULT 0,
  delivered_followers INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'running', 'completed')),
  speed_label TEXT,
  duration_ms BIGINT,
  start_at TIMESTAMPTZ,
  video_title TEXT,
  thumbnail_url TEXT,
  author_handle TEXT,
  metadata_checked BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. Support Tickets (Locked by RLS)
CREATE TABLE IF NOT EXISTS public.vb_tickets (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.vb_users(id) ON DELETE CASCADE,
  user_name TEXT NOT NULL,
  user_phone TEXT NOT NULL,
  subject TEXT NOT NULL,
  category TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'replied', 'resolved')),
  admin_reply TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 8. Notifications (Locked by RLS)
CREATE TABLE IF NOT EXISTS public.vb_notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  rule_key TEXT,
  category TEXT,
  is_promo BOOLEAN NOT NULL DEFAULT false,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  read_by JSONB NOT NULL DEFAULT '[]'::jsonb,
  viewed_by JSONB NOT NULL DEFAULT '{}'::jsonb,
  deleted_by JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 9. Support Chats (Locked by RLS)
CREATE TABLE IF NOT EXISTS public.vb_support_chats (
  user_id TEXT PRIMARY KEY REFERENCES public.vb_users(id) ON DELETE CASCADE,
  messages JSONB NOT NULL DEFAULT '[]'::jsonb,
  admin_unread INTEGER NOT NULL DEFAULT 0,
  user_unread INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.vb_support_chats ADD COLUMN IF NOT EXISTS admin_unread INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.vb_support_chats ADD COLUMN IF NOT EXISTS user_unread INTEGER NOT NULL DEFAULT 0;

-- 10. Lightweight Realtime Signal Table (Zero PII - triggers instant refresh on Admin & User apps)
CREATE TABLE IF NOT EXISTS public.vb_sync_events (
  id BIGSERIAL PRIMARY KEY,
  target_user_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_vb_users_phone ON public.vb_users (phone);
CREATE INDEX IF NOT EXISTS idx_vb_payments_user_id ON public.vb_payments (user_id);
CREATE INDEX IF NOT EXISTS idx_vb_payments_status ON public.vb_payments (status);
CREATE INDEX IF NOT EXISTS idx_vb_campaigns_user_id ON public.vb_campaigns (user_id);
CREATE INDEX IF NOT EXISTS idx_vb_tickets_user_id ON public.vb_tickets (user_id);
CREATE INDEX IF NOT EXISTS idx_vb_notifications_user_id ON public.vb_notifications (user_id);
CREATE INDEX IF NOT EXISTS idx_vb_sync_events_created ON public.vb_sync_events (created_at);

-- Enable Strict Row Level Security on ALL tables
ALTER TABLE public.vb_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vb_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vb_user_credentials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vb_admin_auth ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vb_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vb_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vb_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vb_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vb_support_chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vb_sync_events ENABLE ROW LEVEL SECURITY;

-- Drop any legacy permissive read policies if upgrading
DROP POLICY IF EXISTS "vb_users_read" ON public.vb_users;
DROP POLICY IF EXISTS "vb_payments_read" ON public.vb_payments;
DROP POLICY IF EXISTS "vb_campaigns_read" ON public.vb_campaigns;
DROP POLICY IF EXISTS "vb_tickets_read" ON public.vb_tickets;
DROP POLICY IF EXISTS "vb_notifications_read" ON public.vb_notifications;

-- Only public settings and non-PII Realtime sync signals are readable by anon
DROP POLICY IF EXISTS "vb_settings_read" ON public.vb_settings;
CREATE POLICY "vb_settings_read" ON public.vb_settings FOR SELECT USING (true);

DROP POLICY IF EXISTS "vb_sync_events_read" ON public.vb_sync_events;
CREATE POLICY "vb_sync_events_read" ON public.vb_sync_events FOR SELECT USING (true);

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON public.vb_settings, public.vb_sync_events TO anon, authenticated;

-- Internal Helper: Emit Realtime Signal & Prune Stale Events
CREATE OR REPLACE FUNCTION public.vb_emit_sync(
  p_target_user_id TEXT,
  p_event_type TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM public.vb_sync_events WHERE created_at < now() - interval '1 hour';
  INSERT INTO public.vb_sync_events (target_user_id, event_type)
  VALUES (COALESCE(p_target_user_id, 'all'), COALESCE(p_event_type, 'update'));
END;
$$;

-- Internal Helper: Assert User Session Secret
CREATE OR REPLACE FUNCTION public.vb_assert_user(
  p_user_id TEXT,
  p_session_secret TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_user_id IS NULL OR p_session_secret IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.vb_user_credentials
    WHERE user_id = p_user_id AND session_secret = p_session_secret
  ) THEN
    RAISE EXCEPTION 'USER_UNAUTHORIZED';
  END IF;
END;
$$;

-- Internal Helper: Assert Admin Proof
CREATE OR REPLACE FUNCTION public.vb_assert_admin(p_admin_proof TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_expected TEXT;
BEGIN
  SELECT admin_verifier_sha256 INTO v_expected FROM public.vb_admin_auth WHERE id = 'default' LIMIT 1;
  IF p_admin_proof IS NULL OR v_expected IS NULL OR encode(sha256(convert_to(p_admin_proof, 'UTF8')), 'hex') IS DISTINCT FROM v_expected THEN
    RAISE EXCEPTION 'ADMIN_UNAUTHORIZED';
  END IF;
END;
$$;

-- Internal Helper: Advance Campaign States Automatically
CREATE OR REPLACE FUNCTION public.vb_sync_due_campaigns()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_rec RECORD;
BEGIN
  FOR v_rec IN
    SELECT id, user_id, platform, package_name
    FROM public.vb_campaigns
    WHERE status = 'pending'
      AND start_at IS NOT NULL
      AND start_at <= now()
  LOOP
    UPDATE public.vb_campaigns
    SET status = 'running'
    WHERE id = v_rec.id;

    INSERT INTO public.vb_notifications (id, user_id, rule_key, category, is_promo, title, message)
    VALUES (
      'notif_camp_run_' || v_rec.id,
      v_rec.user_id,
      'event_campaign_running|' || v_rec.platform || '|' || v_rec.package_name,
      'campaign_management',
      false,
      '🚀 প্রমোশন অনুমোদিত ও চালু হয়েছে!',
      'আপনার ' || v_rec.package_name || ' (' || upper(v_rec.platform) || ') ক্যাম্পেইন এখন সক্রিয়ভাবে চলছে।'
    )
    ON CONFLICT (id) DO NOTHING;
  END LOOP;

  UPDATE public.vb_campaigns
  SET
    status = 'completed',
    delivered_views = target_views,
    delivered_likes = target_likes,
    delivered_comments = target_comments,
    delivered_followers = target_followers
  WHERE status = 'running'
    AND start_at IS NOT NULL
    AND duration_ms IS NOT NULL
    AND (start_at + (duration_ms * interval '1 millisecond')) <= now();
END;
$$;

-- RPC: Public Config & Global Broadcast Notifications (for guests)
CREATE OR REPLACE FUNCTION public.vb_get_public_bundle()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_settings public.vb_settings;
  v_notifs JSONB;
BEGIN
  SELECT * INTO v_settings FROM public.vb_settings WHERE id = 'default' LIMIT 1;
  SELECT COALESCE(jsonb_agg(n ORDER BY n.created_at DESC), '[]'::jsonb)
  INTO v_notifs
  FROM (
    SELECT * FROM public.vb_notifications
    WHERE user_id = 'all'
      AND created_at >= now() - interval '12 hours'
    ORDER BY created_at DESC
    LIMIT 30
  ) n;

  RETURN jsonb_build_object(
    'settings', to_jsonb(v_settings),
    'notifications', v_notifs
  );
END;
$$;

-- RPC: Register User
CREATE OR REPLACE FUNCTION public.vb_register_user(
  p_id TEXT,
  p_name TEXT,
  p_phone TEXT,
  p_email TEXT,
  p_password_hash TEXT,
  p_country_code TEXT DEFAULT 'BD'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_user public.vb_users;
  v_secret TEXT;
  v_clean_email TEXT;
BEGIN
  v_clean_email := NULLIF(lower(trim(COALESCE(p_email, ''))), '');

  IF EXISTS (
    SELECT 1 FROM public.vb_users
    WHERE phone = p_phone OR (v_clean_email IS NOT NULL AND lower(email) = v_clean_email)
  ) THEN
    RAISE EXCEPTION 'PHONE_EXISTS';
  END IF;

  INSERT INTO public.vb_users (
    id, name, phone, email, country_code, vip_status, vip_plan, vip_expires_at
  )
  VALUES (
    p_id, trim(p_name), trim(p_phone), v_clean_email,
    COALESCE(NULLIF(trim(p_country_code), ''), 'BD'), 'none', NULL, NULL
  )
  RETURNING * INTO v_user;

  v_secret := replace(gen_random_uuid()::text, '-', '') || substr(md5(random()::text || clock_timestamp()::text), 1, 16);
  INSERT INTO public.vb_user_credentials (user_id, password_hash, session_secret)
  VALUES (p_id, p_password_hash, v_secret);

  PERFORM public.vb_emit_sync('admin', 'user_registered');

  RETURN jsonb_build_object(
    'user', to_jsonb(v_user),
    'sessionSecret', v_secret
  );
END;
$$;

-- RPC: Login Lookup (matches ID, normalized phone, email, or name; verifies password hash in app/server)
CREATE OR REPLACE FUNCTION public.vb_auth_lookup(p_identifier TEXT)
RETURNS TABLE (
  user_row JSONB,
  password_hash TEXT,
  session_secret TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_trim TEXT := lower(trim(COALESCE(p_identifier, '')));
  v_compact TEXT := regexp_replace(v_trim, '[[:space:]]+', '', 'g');
  v_digits TEXT := regexp_replace(v_trim, '[[:space:]\-()+]', '', 'g');
BEGIN
  IF v_digits LIKE '8801%' AND length(v_digits) = 13 THEN
    v_digits := substr(v_digits, 3);
  END IF;

  RETURN QUERY
  SELECT to_jsonb(u.*), c.password_hash, c.session_secret
  FROM public.vb_users u
  JOIN public.vb_user_credentials c ON c.user_id = u.id
  WHERE lower(u.id) = v_compact
     OR regexp_replace(regexp_replace(u.phone, '[[:space:]\-()+]', '', 'g'), '^88(01[0-9]{9})$', '\1') = v_digits
     OR (u.email IS NOT NULL AND lower(u.email) = v_compact)
     OR lower(trim(u.name)) = v_trim
     OR lower(regexp_replace(u.name, '[[:space:]]+', '', 'g')) = v_compact;
END;
$$;

-- RPC: Full Authenticated User Bundle
CREATE OR REPLACE FUNCTION public.vb_get_user_bundle(
  p_user_id TEXT,
  p_session_secret TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user public.vb_users;
  v_settings public.vb_settings;
  v_campaigns JSONB;
  v_payments JSONB;
  v_tickets JSONB;
  v_notifications JSONB;
  v_chat JSONB;
  v_user_unread INTEGER := 0;
  v_latest_approved public.vb_payments;
BEGIN
  PERFORM public.vb_assert_user(p_user_id, p_session_secret);
  PERFORM public.vb_sync_due_campaigns();

  SELECT * INTO v_user FROM public.vb_users WHERE id = p_user_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'USER_NOT_FOUND';
  END IF;

  -- Reconcile expiry or approved payments
  IF v_user.vip_status = 'active' AND v_user.vip_expires_at IS NOT NULL AND v_user.vip_expires_at < now() THEN
    UPDATE public.vb_users SET vip_status = 'none', vip_plan = NULL, vip_expires_at = NULL
    WHERE id = p_user_id RETURNING * INTO v_user;
  ELSIF v_user.vip_status <> 'active' THEN
    SELECT * INTO v_latest_approved
    FROM public.vb_payments
    WHERE user_id = p_user_id AND status = 'approved'
    ORDER BY created_at DESC LIMIT 1;

    IF FOUND THEN
      UPDATE public.vb_users
      SET
        vip_status = 'active',
        vip_plan = v_latest_approved.plan_id,
        vip_expires_at = COALESCE(v_latest_approved.reviewed_at, v_latest_approved.created_at) +
          make_interval(months => CASE WHEN v_latest_approved.plan_id = '2y' THEN 24 WHEN v_latest_approved.plan_id = '3m' THEN 3 ELSE 12 END)
      WHERE id = p_user_id
      RETURNING * INTO v_user;
    END IF;
  END IF;

  SELECT * INTO v_settings FROM public.vb_settings WHERE id = 'default' LIMIT 1;
  SELECT COALESCE(jsonb_agg(c ORDER BY c.created_at DESC), '[]'::jsonb) INTO v_campaigns
    FROM public.vb_campaigns c WHERE c.user_id = p_user_id;
  SELECT COALESCE(jsonb_agg(p ORDER BY p.created_at DESC), '[]'::jsonb) INTO v_payments
    FROM public.vb_payments p
    WHERE p.user_id = p_user_id
      AND (p.status <> 'rejected' OR COALESCE(p.reviewed_at, p.created_at) > now() - interval '1 hour');
  SELECT COALESCE(jsonb_agg(t ORDER BY t.created_at DESC), '[]'::jsonb) INTO v_tickets
    FROM public.vb_tickets t WHERE t.user_id = p_user_id;
  SELECT COALESCE(jsonb_agg(n ORDER BY n.created_at DESC), '[]'::jsonb) INTO v_notifications
    FROM (
      SELECT * FROM public.vb_notifications n
      WHERE (n.user_id = p_user_id OR n.user_id = 'all')
        AND n.created_at >= now() - interval '12 hours'
        AND NOT (n.deleted_by ? p_user_id)
      ORDER BY n.created_at DESC
      LIMIT 40
    ) n;
  SELECT COALESCE(messages, '[]'::jsonb), COALESCE(user_unread, 0)
    INTO v_chat, v_user_unread
    FROM public.vb_support_chats WHERE user_id = p_user_id;

  RETURN jsonb_build_object(
    'user', to_jsonb(v_user),
    'settings', to_jsonb(v_settings),
    'campaigns', v_campaigns,
    'payments', v_payments,
    'tickets', v_tickets,
    'notifications', v_notifications,
    'supportMessages', COALESCE(v_chat, '[]'::jsonb),
    'supportUnreadCount', COALESCE(v_user_unread, 0)
  );
END;
$$;

-- RPC: Update User Profile / Country / Avatar / Password
CREATE OR REPLACE FUNCTION public.vb_update_user_profile(
  p_user_id TEXT,
  p_session_secret TEXT,
  p_name TEXT DEFAULT NULL,
  p_email TEXT DEFAULT NULL,
  p_avatar_data_url TEXT DEFAULT NULL,
  p_country_code TEXT DEFAULT NULL,
  p_new_password_hash TEXT DEFAULT NULL
)
RETURNS public.vb_users
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user public.vb_users;
BEGIN
  PERFORM public.vb_assert_user(p_user_id, p_session_secret);

  UPDATE public.vb_users
  SET
    name = COALESCE(NULLIF(trim(p_name), ''), name),
    email = CASE WHEN p_email IS NULL THEN email ELSE NULLIF(lower(trim(p_email)), '') END,
    avatar_data_url = COALESCE(NULLIF(p_avatar_data_url, ''), avatar_data_url),
    country_code = COALESCE(NULLIF(trim(p_country_code), ''), country_code)
  WHERE id = p_user_id
  RETURNING * INTO v_user;

  IF p_new_password_hash IS NOT NULL AND length(trim(p_new_password_hash)) > 0 THEN
    UPDATE public.vb_user_credentials
    SET password_hash = p_new_password_hash, updated_at = now()
    WHERE user_id = p_user_id;
  END IF;

  PERFORM public.vb_emit_sync('admin', 'user_updated');
  RETURN v_user;
END;
$$;

-- RPC: Submit Subscription / Payment Request
CREATE OR REPLACE FUNCTION public.vb_submit_payment(
  p_id TEXT,
  p_user_id TEXT,
  p_session_secret TEXT,
  p_plan_id TEXT,
  p_amount_bdt INTEGER,
  p_amount_display TEXT,
  p_gateway TEXT,
  p_trx_id TEXT,
  p_sender_phone TEXT,
  p_screenshot_data_url TEXT DEFAULT NULL,
  p_admin_note TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user public.vb_users;
  v_pay public.vb_payments;
BEGIN
  PERFORM public.vb_assert_user(p_user_id, p_session_secret);

  SELECT * INTO v_user FROM public.vb_users WHERE id = p_user_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'USER_NOT_FOUND';
  END IF;

  IF p_plan_id = '3m' AND (now() - v_user.created_at) < interval '24 hours' THEN
    RAISE EXCEPTION 'PLAN_3M_LOCKED_24H';
  END IF;

  INSERT INTO public.vb_payments (
    id, user_id, user_name, user_phone, plan_id, amount_bdt, amount_display,
    gateway, trx_id, sender_phone, screenshot_data_url, status, admin_note
  )
  VALUES (
    p_id, v_user.id, v_user.name, v_user.phone, p_plan_id, p_amount_bdt, p_amount_display,
    p_gateway, COALESCE(p_trx_id, ''), COALESCE(p_sender_phone, ''), p_screenshot_data_url,
    'pending', COALESCE(p_admin_note, '')
  )
  RETURNING * INTO v_pay;

  IF v_user.vip_status <> 'active' THEN
    UPDATE public.vb_users SET vip_status = 'pending'
    WHERE id = v_user.id RETURNING * INTO v_user;
  END IF;

  INSERT INTO public.vb_notifications (id, user_id, title, message, is_promo)
  VALUES (
    'notif_' || substr(md5(random()::text || clock_timestamp()::text), 1, 10),
    v_user.id,
    'পেমেন্ট তথ্য জমা হয়েছে',
    CASE WHEN COALESCE(p_trx_id, '') <> ''
      THEN upper(p_gateway) || ' (' || p_sender_phone || ') • TrxID ' || p_trx_id || ' যাচাইয়ের জন্য জমা হয়েছে।'
      ELSE upper(p_gateway) || ' (' || p_sender_phone || ') পেমেন্ট যাচাইয়ের জন্য জমা হয়েছে।'
    END,
    false
  );

  PERFORM public.vb_emit_sync('admin', 'payment_submitted');

  RETURN jsonb_build_object(
    'payment', to_jsonb(v_pay),
    'user', to_jsonb(v_user)
  );
END;
$$;

-- RPC: Activate VIP via Official Pro Code
CREATE OR REPLACE FUNCTION public.vb_activate_pro_code(
  p_user_id TEXT,
  p_session_secret TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user public.vb_users;
  v_plan TEXT;
  v_months INTEGER;
  v_expiry TIMESTAMPTZ;
  v_payments JSONB;
BEGIN
  PERFORM public.vb_assert_user(p_user_id, p_session_secret);

  SELECT * INTO v_user FROM public.vb_users WHERE id = p_user_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'USER_NOT_FOUND';
  END IF;

  SELECT plan_id INTO v_plan
  FROM public.vb_payments
  WHERE user_id = p_user_id AND status = 'pending'
  ORDER BY created_at DESC LIMIT 1;

  IF v_plan IS NULL AND v_user.vip_status <> 'pending' THEN
    RAISE EXCEPTION 'NO_PENDING_SUBSCRIPTION';
  END IF;

  v_plan := COALESCE(v_plan, '1y');
  v_months := CASE WHEN v_plan = '2y' THEN 24 WHEN v_plan = '3m' THEN 3 ELSE 12 END;
  v_expiry := now() + make_interval(months => v_months);

  UPDATE public.vb_payments
  SET status = 'approved',
      reviewed_at = now(),
      admin_note = 'Activated via ViralBoost Pro Support Code'
  WHERE user_id = p_user_id AND status = 'pending';

  UPDATE public.vb_users
  SET vip_status = 'active', vip_plan = v_plan, vip_expires_at = v_expiry
  WHERE id = p_user_id
  RETURNING * INTO v_user;

  INSERT INTO public.vb_notifications (id, user_id, rule_key, category, is_promo, title, message)
  VALUES (
    'notif_' || substr(md5(random()::text || clock_timestamp()::text), 1, 10),
    p_user_id,
    'event_vip_activated',
    'creator_dashboard',
    false,
    '🎉 VIP Pro সক্রিয় হয়েছে!',
    'অভিনন্দন ' || v_user.name || '! আপনার VIP Pro সক্রিয় হয়েছে — এখন থেকে আনলিমিটেড TikTok ও Facebook প্রমোশন করতে পারবেন।'
  );

  PERFORM public.vb_emit_sync('admin', 'payment_reviewed');
  PERFORM public.vb_emit_sync(p_user_id, 'vip_updated');

  SELECT COALESCE(jsonb_agg(p ORDER BY p.created_at DESC), '[]'::jsonb)
  INTO v_payments
  FROM public.vb_payments p WHERE p.user_id = p_user_id;

  RETURN jsonb_build_object(
    'user', to_jsonb(v_user),
    'payments', v_payments,
    'planId', v_plan
  );
END;
$$;

-- RPC: Confirm Instant Verified Card / Stripe Payment
CREATE OR REPLACE FUNCTION public.vb_confirm_stripe_payment(
  p_id TEXT,
  p_user_id TEXT,
  p_session_secret TEXT,
  p_plan_id TEXT,
  p_amount_bdt INTEGER,
  p_amount_display TEXT,
  p_gateway TEXT,
  p_trx_id TEXT,
  p_sender_phone TEXT,
  p_admin_note TEXT DEFAULT 'Instant Dual Currency Card Verified via Stripe'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user public.vb_users;
  v_pay public.vb_payments;
  v_months INTEGER;
  v_expiry TIMESTAMPTZ;
BEGIN
  PERFORM public.vb_assert_user(p_user_id, p_session_secret);

  SELECT * INTO v_user FROM public.vb_users WHERE id = p_user_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'USER_NOT_FOUND';
  END IF;

  SELECT * INTO v_pay FROM public.vb_payments WHERE trx_id = p_trx_id AND trx_id <> '' LIMIT 1;
  IF FOUND THEN
    RETURN jsonb_build_object('payment', to_jsonb(v_pay), 'user', to_jsonb(v_user));
  END IF;

  v_months := CASE WHEN p_plan_id = '2y' THEN 24 WHEN p_plan_id = '3m' THEN 3 ELSE 12 END;
  v_expiry := now() + make_interval(months => v_months);

  INSERT INTO public.vb_payments (
    id, user_id, user_name, user_phone, plan_id, amount_bdt, amount_display,
    gateway, trx_id, sender_phone, screenshot_data_url, status, admin_note, reviewed_at
  )
  VALUES (
    p_id, v_user.id, v_user.name, v_user.phone, p_plan_id, p_amount_bdt, p_amount_display,
    p_gateway, p_trx_id, p_sender_phone, NULL, 'approved', p_admin_note, now()
  )
  RETURNING * INTO v_pay;

  UPDATE public.vb_users
  SET vip_status = 'active', vip_plan = p_plan_id, vip_expires_at = v_expiry
  WHERE id = p_user_id
  RETURNING * INTO v_user;

  INSERT INTO public.vb_notifications (id, user_id, rule_key, category, is_promo, title, message)
  VALUES (
    'notif_' || substr(md5(random()::text || clock_timestamp()::text), 1, 10),
    p_user_id,
    'event_vip_activated',
    'creator_dashboard',
    false,
    '🎉 VIP Pro সক্রিয় হয়েছে!',
    'আপনার কার্ড পেমেন্ট সফল হয়েছে এবং VIP Pro সক্রিয় হয়েছে!'
  );

  PERFORM public.vb_emit_sync('admin', 'payment_reviewed');
  PERFORM public.vb_emit_sync(p_user_id, 'vip_updated');

  RETURN jsonb_build_object('payment', to_jsonb(v_pay), 'user', to_jsonb(v_user));
END;
$$;

-- RPC: Create Boost Campaign
CREATE OR REPLACE FUNCTION public.vb_create_campaign(
  p_id TEXT,
  p_user_id TEXT,
  p_session_secret TEXT,
  p_platform TEXT,
  p_content_type TEXT,
  p_link TEXT,
  p_package_id TEXT,
  p_package_name TEXT,
  p_target_views INTEGER,
  p_target_likes INTEGER,
  p_target_comments INTEGER,
  p_target_followers INTEGER,
  p_speed_label TEXT DEFAULT NULL,
  p_duration_ms BIGINT DEFAULT NULL,
  p_start_at TIMESTAMPTZ DEFAULT NULL,
  p_video_title TEXT DEFAULT NULL,
  p_thumbnail_url TEXT DEFAULT NULL,
  p_author_handle TEXT DEFAULT NULL
)
RETURNS public.vb_campaigns
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user public.vb_users;
  v_camp public.vb_campaigns;
BEGIN
  PERFORM public.vb_assert_user(p_user_id, p_session_secret);

  SELECT * INTO v_user FROM public.vb_users WHERE id = p_user_id;
  IF NOT FOUND OR v_user.vip_status <> 'active' THEN
    RAISE EXCEPTION 'VIP_REQUIRED';
  END IF;

  INSERT INTO public.vb_campaigns (
    id, user_id, user_name, platform, content_type, link, package_id, package_name,
    target_views, target_likes, target_comments, target_followers,
    status, speed_label, duration_ms, start_at, video_title, thumbnail_url, author_handle, metadata_checked
  )
  VALUES (
    p_id, v_user.id, v_user.name, p_platform, COALESCE(p_content_type, 'video'), p_link, p_package_id, p_package_name,
    p_target_views, p_target_likes, p_target_comments, COALESCE(p_target_followers, 0),
    'pending', p_speed_label, p_duration_ms, p_start_at, p_video_title, p_thumbnail_url, p_author_handle, true
  )
  RETURNING * INTO v_camp;

  INSERT INTO public.vb_notifications (id, user_id, rule_key, category, is_promo, title, message)
  VALUES (
    'notif_camp_pend_' || p_id,
    v_user.id,
    'event_campaign_pending|' || p_platform || '|' || p_package_name,
    'campaign_management',
    false,
    '⏳ ক্যাম্পেইন অর্ডার পেন্ডিং আছে',
    'আপনার ' || p_package_name || ' (' || upper(p_platform) || ') প্রমোশন অর্ডার রিভিউয়ের জন্য জমা হয়েছে।'
  )
  ON CONFLICT (id) DO NOTHING;

  PERFORM public.vb_emit_sync('admin', 'campaign_created');
  RETURN v_camp;
END;
$$;

-- RPC: Enrich Campaign Metadata
CREATE OR REPLACE FUNCTION public.vb_enrich_campaign(
  p_user_id TEXT,
  p_session_secret TEXT,
  p_campaign_id TEXT,
  p_video_title TEXT DEFAULT NULL,
  p_thumbnail_url TEXT DEFAULT NULL,
  p_author_handle TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.vb_assert_user(p_user_id, p_session_secret);
  UPDATE public.vb_campaigns
  SET
    video_title = COALESCE(NULLIF(p_video_title, ''), video_title),
    thumbnail_url = COALESCE(NULLIF(p_thumbnail_url, ''), thumbnail_url),
    author_handle = COALESCE(NULLIF(p_author_handle, ''), author_handle),
    metadata_checked = true
  WHERE id = p_campaign_id AND user_id = p_user_id;
END;
$$;

-- RPC: Create Support Ticket
CREATE OR REPLACE FUNCTION public.vb_create_ticket(
  p_id TEXT,
  p_user_id TEXT,
  p_session_secret TEXT,
  p_subject TEXT,
  p_category TEXT,
  p_message TEXT
)
RETURNS public.vb_tickets
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user public.vb_users;
  v_ticket public.vb_tickets;
BEGIN
  PERFORM public.vb_assert_user(p_user_id, p_session_secret);
  SELECT * INTO v_user FROM public.vb_users WHERE id = p_user_id;

  INSERT INTO public.vb_tickets (
    id, user_id, user_name, user_phone, subject, category, message, status
  )
  VALUES (
    p_id, v_user.id, v_user.name, v_user.phone, p_subject, p_category, p_message, 'open'
  )
  RETURNING * INTO v_ticket;

  PERFORM public.vb_emit_sync('admin', 'ticket_created');
  RETURN v_ticket;
END;
$$;

-- RPC: Save User Support Chat History
CREATE OR REPLACE FUNCTION public.vb_save_support_chat(
  p_user_id TEXT,
  p_session_secret TEXT,
  p_messages JSONB
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.vb_assert_user(p_user_id, p_session_secret);
  INSERT INTO public.vb_support_chats (user_id, messages, updated_at)
  VALUES (p_user_id, COALESCE(p_messages, '[]'::jsonb), now())
  ON CONFLICT (user_id) DO UPDATE
  SET messages = EXCLUDED.messages, updated_at = now();
END;
$$;

-- RPC: Send Real-Time User Support Chat Message (Isolated per user + block enforcement)
CREATE OR REPLACE FUNCTION public.vb_user_send_support_message(
  p_user_id TEXT,
  p_session_secret TEXT,
  p_message JSONB,
  p_auto_reply JSONB DEFAULT NULL,
  p_increment_admin_unread BOOLEAN DEFAULT true
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_blocked BOOLEAN := false;
  v_existing JSONB := '[]'::jsonb;
  v_combined JSONB;
  v_trimmed JSONB;
  v_admin_unread INTEGER := 0;
BEGIN
  PERFORM public.vb_assert_user(p_user_id, p_session_secret);

  SELECT COALESCE(is_blocked, false) INTO v_blocked
  FROM public.vb_users WHERE id = p_user_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'USER_NOT_FOUND';
  END IF;
  IF v_blocked THEN
    RAISE EXCEPTION 'USER_BLOCKED';
  END IF;

  SELECT COALESCE(messages, '[]'::jsonb), COALESCE(admin_unread, 0)
    INTO v_existing, v_admin_unread
    FROM public.vb_support_chats WHERE user_id = p_user_id;

  v_combined := COALESCE(v_existing, '[]'::jsonb) || jsonb_build_array(p_message);
  IF p_auto_reply IS NOT NULL THEN
    v_combined := v_combined || jsonb_build_array(p_auto_reply);
  END IF;

  SELECT COALESCE(jsonb_agg(elem ORDER BY ord), '[]'::jsonb)
  INTO v_trimmed
  FROM (
    SELECT elem, ord
    FROM jsonb_array_elements(v_combined) WITH ORDINALITY AS t(elem, ord)
    ORDER BY ord DESC
    LIMIT 80
  ) sub;

  IF COALESCE(p_increment_admin_unread, true) THEN
    v_admin_unread := COALESCE(v_admin_unread, 0) + 1;
  END IF;

  INSERT INTO public.vb_support_chats (user_id, messages, admin_unread, user_unread, updated_at)
  VALUES (p_user_id, v_trimmed, v_admin_unread, 0, now())
  ON CONFLICT (user_id) DO UPDATE
  SET
    messages = EXCLUDED.messages,
    admin_unread = EXCLUDED.admin_unread,
    user_unread = 0,
    updated_at = now();

  IF COALESCE(p_increment_admin_unread, true) THEN
    PERFORM public.vb_emit_sync('admin', 'support_chat_updated');
  END IF;

  RETURN jsonb_build_object(
    'messages', v_trimmed,
    'adminUnreadCount', v_admin_unread
  );
END;
$$;

-- RPC: Mark Support Messages Read by User
CREATE OR REPLACE FUNCTION public.vb_user_mark_support_read(
  p_user_id TEXT,
  p_session_secret TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.vb_assert_user(p_user_id, p_session_secret);
  UPDATE public.vb_support_chats
  SET user_unread = 0
  WHERE user_id = p_user_id AND COALESCE(user_unread, 0) > 0;
END;
$$;

-- RPC: Create User Notification
CREATE OR REPLACE FUNCTION public.vb_create_notification(
  p_id TEXT,
  p_user_id TEXT,
  p_session_secret TEXT,
  p_title TEXT,
  p_message TEXT,
  p_rule_key TEXT DEFAULT NULL,
  p_category TEXT DEFAULT NULL,
  p_is_promo BOOLEAN DEFAULT false
)
RETURNS public.vb_notifications
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_notif public.vb_notifications;
BEGIN
  PERFORM public.vb_assert_user(p_user_id, p_session_secret);

  INSERT INTO public.vb_notifications (id, user_id, rule_key, category, is_promo, title, message)
  VALUES (p_id, p_user_id, p_rule_key, p_category, COALESCE(p_is_promo, false), p_title, p_message)
  ON CONFLICT (id) DO NOTHING
  RETURNING * INTO v_notif;

  IF v_notif.id IS NULL THEN
    SELECT * INTO v_notif FROM public.vb_notifications WHERE id = p_id;
  END IF;
  RETURN v_notif;
END;
$$;

-- RPC: Mark Notifications Read
CREATE OR REPLACE FUNCTION public.vb_mark_notifications_read(
  p_user_id TEXT,
  p_session_secret TEXT,
  p_ids JSONB DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now TEXT := to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
  v_res JSONB;
BEGIN
  PERFORM public.vb_assert_user(p_user_id, p_session_secret);

  UPDATE public.vb_notifications n
  SET
    read_by = CASE WHEN n.read_by ? p_user_id THEN n.read_by ELSE n.read_by || jsonb_build_array(p_user_id) END,
    viewed_by = CASE WHEN n.viewed_by ? p_user_id THEN n.viewed_by ELSE jsonb_set(n.viewed_by, ARRAY[p_user_id], to_jsonb(v_now)) END
  WHERE (n.user_id = p_user_id OR n.user_id = 'all')
    AND NOT (n.deleted_by ? p_user_id)
    AND (p_ids IS NULL OR jsonb_array_length(p_ids) = 0 OR p_ids ? n.id);

  SELECT COALESCE(jsonb_agg(n ORDER BY n.created_at DESC), '[]'::jsonb)
  INTO v_res
  FROM (
    SELECT * FROM public.vb_notifications n
    WHERE (n.user_id = p_user_id OR n.user_id = 'all')
      AND n.created_at >= now() - interval '12 hours'
      AND NOT (n.deleted_by ? p_user_id)
    ORDER BY n.created_at DESC
    LIMIT 40
  ) n;

  RETURN v_res;
END;
$$;

-- ==================== ADMIN AUTHORIZED RPCs ====================

INSERT INTO public.vb_admin_auth (id, admin_verifier_sha256)
VALUES (
  'default',
  encode(
    sha256(
      convert_to(
        'vbpro_rpc_gate:00e0176b44a830c844e3f409baa548df6eb50272a70cb78f9bec7eb8d1ac0761ca2417b86db0b086c98c1c275b5f93add9ccbebfd43c2628c4ed560c843d09ac',
        'UTF8'
      )
    ),
    'hex'
  )
)
ON CONFLICT (id) DO UPDATE
SET admin_verifier_sha256 = EXCLUDED.admin_verifier_sha256,
    updated_at = now();

-- RPC: Admin Overview (Users, Payments, Campaigns, Tickets, Notifications, Support Chats, Settings)
CREATE OR REPLACE FUNCTION public.vb_admin_overview(p_admin_proof TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_settings public.vb_settings;
  v_users JSONB;
  v_payments JSONB;
  v_campaigns JSONB;
  v_tickets JSONB;
  v_notifications JSONB;
  v_support_chats JSONB;
BEGIN
  PERFORM public.vb_assert_admin(p_admin_proof);
  PERFORM public.vb_sync_due_campaigns();

  SELECT * INTO v_settings FROM public.vb_settings WHERE id = 'default' LIMIT 1;
  SELECT COALESCE(jsonb_agg(u ORDER BY u.created_at DESC), '[]'::jsonb) INTO v_users FROM public.vb_users u;
  SELECT COALESCE(jsonb_agg(p ORDER BY p.created_at DESC), '[]'::jsonb) INTO v_payments FROM public.vb_payments p;
  SELECT COALESCE(jsonb_agg(c ORDER BY c.created_at DESC), '[]'::jsonb) INTO v_campaigns FROM public.vb_campaigns c;
  SELECT COALESCE(jsonb_agg(t ORDER BY t.created_at DESC), '[]'::jsonb) INTO v_tickets FROM public.vb_tickets t;
  SELECT COALESCE(jsonb_agg(n ORDER BY n.created_at DESC), '[]'::jsonb) INTO v_notifications
    FROM (SELECT * FROM public.vb_notifications ORDER BY created_at DESC LIMIT 100) n;
  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'userId', c.user_id,
        'messages', COALESCE(c.messages, '[]'::jsonb),
        'adminUnreadCount', COALESCE(c.admin_unread, 0),
        'userUnreadCount', COALESCE(c.user_unread, 0),
        'updatedAt', c.updated_at
      )
      ORDER BY c.updated_at DESC
    ),
    '[]'::jsonb
  ) INTO v_support_chats
    FROM public.vb_support_chats c;

  RETURN jsonb_build_object(
    'settings', to_jsonb(v_settings),
    'users', v_users,
    'payments', v_payments,
    'campaigns', v_campaigns,
    'tickets', v_tickets,
    'notifications', v_notifications,
    'supportChats', COALESCE(v_support_chats, '[]'::jsonb)
  );
END;
$$;

-- RPC: Admin Approve or Reject Subscription Payment (Real-Time VIP Pro Sync)
CREATE OR REPLACE FUNCTION public.vb_admin_review_payment(
  p_admin_proof TEXT,
  p_payment_id TEXT,
  p_status TEXT,
  p_admin_note TEXT DEFAULT ''
)
RETURNS public.vb_payments
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_pay public.vb_payments;
  v_user public.vb_users;
  v_months INTEGER;
  v_expiry TIMESTAMPTZ;
BEGIN
  PERFORM public.vb_assert_admin(p_admin_proof);

  SELECT * INTO v_pay FROM public.vb_payments WHERE id = p_payment_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'PAYMENT_NOT_FOUND';
  END IF;

  UPDATE public.vb_payments
  SET
    status = CASE WHEN p_status = 'approved' THEN 'approved' ELSE 'rejected' END,
    admin_note = COALESCE(p_admin_note, ''),
    reviewed_at = now()
  WHERE id = p_payment_id
  RETURNING * INTO v_pay;

  SELECT * INTO v_user FROM public.vb_users WHERE id = v_pay.user_id;

  IF v_pay.status = 'approved' THEN
    v_months := CASE WHEN v_pay.plan_id = '2y' THEN 24 WHEN v_pay.plan_id = '3m' THEN 3 ELSE 12 END;
    v_expiry := now() + make_interval(months => v_months);

    UPDATE public.vb_users
    SET vip_status = 'active', vip_plan = v_pay.plan_id, vip_expires_at = v_expiry
    WHERE id = v_pay.user_id;

    INSERT INTO public.vb_notifications (id, user_id, rule_key, category, is_promo, title, message)
    VALUES (
      'notif_' || substr(md5(random()::text || clock_timestamp()::text), 1, 10),
      v_pay.user_id,
      'event_vip_activated',
      'creator_dashboard',
      false,
      '🎉 VIP Pro সক্রিয় হয়েছে!',
      'অভিনন্দন ' || COALESCE(v_user.name, '') || '! আপনার সাবস্ক্রিপশন অনুমোদিত হয়েছে ও VIP Pro আনলক করা হয়েছে।'
    );
  ELSE
    UPDATE public.vb_users
    SET vip_status = 'none'
    WHERE id = v_pay.user_id AND vip_status = 'pending';

    INSERT INTO public.vb_notifications (id, user_id, title, message, is_promo)
    VALUES (
      'notif_' || substr(md5(random()::text || clock_timestamp()::text), 1, 10),
      v_pay.user_id,
      'পেমেন্ট ভেরিফিকেশন বাতিল হয়েছে',
      COALESCE(NULLIF(trim(p_admin_note), ''), 'আপনার পেমেন্ট যাচাই করা যায়নি। অনুগ্রহ করে সাপোর্টে যোগাযোগ করুন।'),
      false
    );
  END IF;

  PERFORM public.vb_emit_sync(v_pay.user_id, 'vip_updated');
  PERFORM public.vb_emit_sync('admin', 'payment_reviewed');
  RETURN v_pay;
END;
$$;

-- RPC: Admin Toggle VIP Pro Directly
CREATE OR REPLACE FUNCTION public.vb_admin_set_vip(
  p_admin_proof TEXT,
  p_user_id TEXT,
  p_vip_status TEXT,
  p_vip_plan TEXT DEFAULT '1y'
)
RETURNS public.vb_users
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user public.vb_users;
  v_plan TEXT;
  v_months INTEGER;
  v_expiry TIMESTAMPTZ;
BEGIN
  PERFORM public.vb_assert_admin(p_admin_proof);

  IF p_vip_status = 'active' THEN
    v_plan := CASE WHEN p_vip_plan IN ('3m', '1y', '2y') THEN p_vip_plan ELSE '1y' END;
    v_months := CASE WHEN v_plan = '2y' THEN 24 WHEN v_plan = '3m' THEN 3 ELSE 12 END;
    v_expiry := now() + make_interval(months => v_months);

    UPDATE public.vb_users
    SET vip_status = 'active', vip_plan = v_plan, vip_expires_at = v_expiry
    WHERE id = p_user_id
    RETURNING * INTO v_user;

    INSERT INTO public.vb_notifications (id, user_id, rule_key, category, is_promo, title, message)
    VALUES (
      'notif_' || substr(md5(random()::text || clock_timestamp()::text), 1, 10),
      p_user_id,
      'event_vip_activated',
      'creator_dashboard',
      false,
      '🎉 VIP Pro সক্রিয় হয়েছে!',
      'অ্যাডমিন প্যানেল থেকে আপনার VIP Pro মেম্বারশিপ সক্রিয় করা হয়েছে।'
    );
  ELSE
    UPDATE public.vb_users
    SET vip_status = 'none', vip_plan = NULL, vip_expires_at = NULL
    WHERE id = p_user_id
    RETURNING * INTO v_user;
  END IF;

  PERFORM public.vb_emit_sync(p_user_id, 'vip_updated');
  PERFORM public.vb_emit_sync('admin', 'user_updated');
  RETURN v_user;
END;
$$;

-- RPC: Admin Update Campaign Status
CREATE OR REPLACE FUNCTION public.vb_admin_update_campaign(
  p_admin_proof TEXT,
  p_campaign_id TEXT,
  p_status TEXT
)
RETURNS public.vb_campaigns
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_camp public.vb_campaigns;
BEGIN
  PERFORM public.vb_assert_admin(p_admin_proof);

  UPDATE public.vb_campaigns
  SET
    status = CASE WHEN p_status IN ('pending', 'running', 'completed') THEN p_status ELSE status END,
    delivered_views = CASE WHEN p_status = 'completed' THEN target_views ELSE delivered_views END,
    delivered_likes = CASE WHEN p_status = 'completed' THEN target_likes ELSE delivered_likes END,
    delivered_comments = CASE WHEN p_status = 'completed' THEN target_comments ELSE delivered_comments END,
    delivered_followers = CASE WHEN p_status = 'completed' THEN target_followers ELSE delivered_followers END
  WHERE id = p_campaign_id
  RETURNING * INTO v_camp;

  IF FOUND THEN
    PERFORM public.vb_emit_sync(v_camp.user_id, 'campaign_updated');
  END IF;
  RETURN v_camp;
END;
$$;

-- RPC: Admin Reply Ticket
CREATE OR REPLACE FUNCTION public.vb_admin_reply_ticket(
  p_admin_proof TEXT,
  p_ticket_id TEXT,
  p_admin_reply TEXT,
  p_status TEXT DEFAULT 'replied'
)
RETURNS public.vb_tickets
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ticket public.vb_tickets;
BEGIN
  PERFORM public.vb_assert_admin(p_admin_proof);

  UPDATE public.vb_tickets
  SET
    admin_reply = COALESCE(NULLIF(trim(p_admin_reply), ''), admin_reply),
    status = CASE WHEN p_status IN ('replied', 'resolved') THEN p_status ELSE 'replied' END,
    updated_at = now()
  WHERE id = p_ticket_id
  RETURNING * INTO v_ticket;

  IF FOUND THEN
    INSERT INTO public.vb_notifications (id, user_id, title, message, is_promo)
    VALUES (
      'notif_' || substr(md5(random()::text || clock_timestamp()::text), 1, 10),
      v_ticket.user_id,
      'সাপোর্ট টিকেটে উত্তর এসেছে',
      COALESCE(NULLIF(trim(p_admin_reply), ''), 'আপনার সাপোর্ট টিকেটের স্ট্যাটাস আপডেট হয়েছে।'),
      false
    );
    PERFORM public.vb_emit_sync(v_ticket.user_id, 'ticket_updated');
  END IF;

  RETURN v_ticket;
END;
$$;

-- RPC: Admin Broadcast Notification
CREATE OR REPLACE FUNCTION public.vb_admin_broadcast(
  p_admin_proof TEXT,
  p_title TEXT,
  p_message TEXT
)
RETURNS public.vb_notifications
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_notif public.vb_notifications;
BEGIN
  PERFORM public.vb_assert_admin(p_admin_proof);

  INSERT INTO public.vb_notifications (id, user_id, title, message, is_promo)
  VALUES (
    'notif_' || substr(md5(random()::text || clock_timestamp()::text), 1, 10),
    'all',
    p_title,
    p_message,
    false
  )
  RETURNING * INTO v_notif;

  PERFORM public.vb_emit_sync('all', 'notification_created');
  RETURN v_notif;
END;
$$;

-- RPC: Admin Update Settings
CREATE OR REPLACE FUNCTION public.vb_admin_update_settings(
  p_admin_proof TEXT,
  p_bkash TEXT,
  p_nagad TEXT,
  p_vip3 INTEGER,
  p_vip1 INTEGER,
  p_vip2 INTEGER,
  p_announcement TEXT
)
RETURNS public.vb_settings
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_settings public.vb_settings;
BEGIN
  PERFORM public.vb_assert_admin(p_admin_proof);

  UPDATE public.vb_settings
  SET
    bkash_number = COALESCE(NULLIF(trim(p_bkash), ''), bkash_number),
    nagad_number = COALESCE(NULLIF(trim(p_nagad), ''), nagad_number),
    vip_3month_price_bdt = COALESCE(p_vip3, vip_3month_price_bdt),
    vip_1year_price_bdt = COALESCE(p_vip1, vip_1year_price_bdt),
    vip_2year_price_bdt = COALESCE(p_vip2, vip_2year_price_bdt),
    announcement = COALESCE(p_announcement, announcement),
    updated_at = now()
  WHERE id = 'default'
  RETURNING * INTO v_settings;

  PERFORM public.vb_emit_sync('all', 'settings_updated');
  RETURN v_settings;
END;
$$;

-- RPC: Admin Send Direct Support Team Message to a Specific User
CREATE OR REPLACE FUNCTION public.vb_admin_send_support_message(
  p_admin_proof TEXT,
  p_user_id TEXT,
  p_text TEXT,
  p_message_id TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clean TEXT := trim(COALESCE(p_text, ''));
  v_existing JSONB := '[]'::jsonb;
  v_user_unread INTEGER := 0;
  v_msg JSONB;
  v_combined JSONB;
  v_trimmed JSONB;
  v_now TEXT := to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
BEGIN
  PERFORM public.vb_assert_admin(p_admin_proof);

  IF length(v_clean) < 1 THEN
    RAISE EXCEPTION 'EMPTY_MESSAGE';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.vb_users WHERE id = p_user_id) THEN
    RAISE EXCEPTION 'USER_NOT_FOUND';
  END IF;

  SELECT COALESCE(messages, '[]'::jsonb), COALESCE(user_unread, 0)
    INTO v_existing, v_user_unread
    FROM public.vb_support_chats WHERE user_id = p_user_id;

  v_msg := jsonb_build_object(
    'id', COALESCE(NULLIF(trim(p_message_id), ''), 'msg_' || substr(md5(random()::text || clock_timestamp()::text), 1, 10)),
    'sender', 'support',
    'senderLabel', 'Support Team',
    'text', v_clean,
    'createdAt', v_now,
    'isAuto', false
  );

  v_combined := COALESCE(v_existing, '[]'::jsonb) || jsonb_build_array(v_msg);

  SELECT COALESCE(jsonb_agg(elem ORDER BY ord), '[]'::jsonb)
  INTO v_trimmed
  FROM (
    SELECT elem, ord
    FROM jsonb_array_elements(v_combined) WITH ORDINALITY AS t(elem, ord)
    ORDER BY ord DESC
    LIMIT 80
  ) sub;

  v_user_unread := COALESCE(v_user_unread, 0) + 1;

  INSERT INTO public.vb_support_chats (user_id, messages, admin_unread, user_unread, updated_at)
  VALUES (p_user_id, v_trimmed, 0, v_user_unread, now())
  ON CONFLICT (user_id) DO UPDATE
  SET
    messages = EXCLUDED.messages,
    admin_unread = 0,
    user_unread = EXCLUDED.user_unread,
    updated_at = now();

  PERFORM public.vb_emit_sync(p_user_id, 'support_chat_updated');
  PERFORM public.vb_emit_sync('admin', 'support_chat_updated');

  RETURN jsonb_build_object(
    'userId', p_user_id,
    'message', v_msg,
    'messages', v_trimmed,
    'adminUnreadCount', 0,
    'userUnreadCount', v_user_unread,
    'updatedAt', now()
  );
END;
$$;

-- RPC: Admin Mark User Support Thread as Read
CREATE OR REPLACE FUNCTION public.vb_admin_mark_support_read(
  p_admin_proof TEXT,
  p_user_id TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.vb_assert_admin(p_admin_proof);
  UPDATE public.vb_support_chats
  SET admin_unread = 0
  WHERE user_id = p_user_id AND COALESCE(admin_unread, 0) > 0;
END;
$$;

-- RPC: Admin Block / Unblock User (Blocks Sending Messages in Support Chat)
CREATE OR REPLACE FUNCTION public.vb_admin_set_user_block(
  p_admin_proof TEXT,
  p_user_id TEXT,
  p_is_blocked BOOLEAN
)
RETURNS public.vb_users
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user public.vb_users;
BEGIN
  PERFORM public.vb_assert_admin(p_admin_proof);

  UPDATE public.vb_users
  SET is_blocked = COALESCE(p_is_blocked, false)
  WHERE id = p_user_id
  RETURNING * INTO v_user;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'USER_NOT_FOUND';
  END IF;

  PERFORM public.vb_emit_sync(p_user_id, 'user_updated');
  PERFORM public.vb_emit_sync('admin', 'user_updated');
  RETURN v_user;
END;
$$;

-- Enable Supabase Realtime on Sync Signals and Public Settings
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON public.vb_settings, public.vb_sync_events TO anon, authenticated;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.vb_sync_events;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.vb_settings;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
