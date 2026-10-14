-- Admin-managed News & Events CMS
-- Public visitors can only read published content. All changes remain restricted
-- to authenticated consortium administrators through the existing is_admin() helper.

ALTER TABLE public.news_items
  ADD COLUMN IF NOT EXISTS tagline text,
  ADD COLUMN IF NOT EXISTS description text,
  ADD COLUMN IF NOT EXISTS image_url text,
  -- Older project databases used summary/image while the baseline snapshot
  -- used excerpt/read_time. Keep both compatibility fields available.
  ADD COLUMN IF NOT EXISTS excerpt text,
  ADD COLUMN IF NOT EXISTS read_time text,
  ADD COLUMN IF NOT EXISTS summary text,
  ADD COLUMN IF NOT EXISTS image text,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

UPDATE public.news_items
SET tagline = COALESCE(NULLIF(tagline, ''), NULLIF(to_jsonb(news_items) ->> 'excerpt', ''), NULLIF(to_jsonb(news_items) ->> 'summary', ''), ''),
    description = COALESCE(NULLIF(description, ''), NULLIF(to_jsonb(news_items) ->> 'excerpt', ''), NULLIF(to_jsonb(news_items) ->> 'summary', ''), ''),
    image_url = COALESCE(NULLIF(image_url, ''), NULLIF(to_jsonb(news_items) ->> 'image', ''), '')
WHERE tagline IS NULL OR description IS NULL OR image_url IS NULL;

ALTER TABLE public.news_items
  ALTER COLUMN tagline SET NOT NULL,
  ALTER COLUMN description SET NOT NULL,
  ALTER COLUMN image_url SET NOT NULL;

CREATE TABLE IF NOT EXISTS public.consortium_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  tagline text NOT NULL,
  description text NOT NULL,
  event_date timestamptz NOT NULL,
  image_url text NOT NULL,
  status text NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.consortium_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view published consortium events" ON public.consortium_events;
CREATE POLICY "Public can view published consortium events"
ON public.consortium_events FOR SELECT
USING (status = 'published' OR public.is_admin());

DROP POLICY IF EXISTS "Admins can manage consortium events" ON public.consortium_events;
CREATE POLICY "Admins can manage consortium events"
ON public.consortium_events FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

CREATE OR REPLACE FUNCTION public.limit_published_news_items()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.status = 'published' AND (
    TG_OP = 'INSERT' OR (TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM 'published')
  ) AND (
    SELECT count(*) FROM public.news_items WHERE status = 'published'
  ) >= 3 THEN
    RAISE EXCEPTION 'Only three published news items are allowed at a time.';
  END IF;
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enforce_published_news_limit ON public.news_items;
CREATE TRIGGER enforce_published_news_limit
BEFORE INSERT OR UPDATE ON public.news_items
FOR EACH ROW EXECUTE FUNCTION public.limit_published_news_items();

CREATE OR REPLACE FUNCTION public.touch_consortium_event()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS touch_consortium_event_updated_at ON public.consortium_events;
CREATE TRIGGER touch_consortium_event_updated_at
BEFORE UPDATE ON public.consortium_events
FOR EACH ROW EXECUTE FUNCTION public.touch_consortium_event();

INSERT INTO storage.buckets (id, name, public)
VALUES ('news-media', 'news-media', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Admins can upload news media" ON storage.objects;
CREATE POLICY "Admins can upload news media"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'news-media' AND public.is_admin());

DROP POLICY IF EXISTS "Admins can update news media" ON storage.objects;
CREATE POLICY "Admins can update news media"
ON storage.objects FOR UPDATE
USING (bucket_id = 'news-media' AND public.is_admin())
WITH CHECK (bucket_id = 'news-media' AND public.is_admin());

DROP POLICY IF EXISTS "Admins can delete news media" ON storage.objects;
CREATE POLICY "Admins can delete news media"
ON storage.objects FOR DELETE
USING (bucket_id = 'news-media' AND public.is_admin());
