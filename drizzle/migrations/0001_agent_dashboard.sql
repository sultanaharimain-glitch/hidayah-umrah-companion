ALTER TABLE public.agent_applications ADD COLUMN agent_code text;
CREATE UNIQUE INDEX agent_applications_agent_code_key ON public.agent_applications (agent_code) WHERE agent_code IS NOT NULL;

ALTER TABLE public.bookings ADD COLUMN agent_id uuid;
CREATE INDEX bookings_agent_id_created_idx ON public.bookings (agent_id, created_at DESC) WHERE agent_id IS NOT NULL;

CREATE FUNCTION public.set_agent_code() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE candidate text;
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.agent_code := NULL;
    RETURN NEW;
  END IF;
  IF OLD.agent_code IS NOT NULL THEN
    NEW.agent_code := OLD.agent_code;
    RETURN NEW;
  END IF;
  NEW.agent_code := NULL;
  IF NEW.status = 'approved' AND NEW.role_wanted = 'agent' THEN
    LOOP
      candidate := 'KH' || upper(substr(md5(gen_random_uuid()::text), 1, 5));
      EXIT WHEN NOT EXISTS (SELECT 1 FROM public.agent_applications a WHERE a.agent_code = candidate);
    END LOOP;
    NEW.agent_code := candidate;
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER agent_applications_set_code
BEFORE INSERT OR UPDATE ON public.agent_applications
FOR EACH ROW EXECUTE FUNCTION public.set_agent_code();

UPDATE public.agent_applications SET status = status WHERE status = 'approved' AND role_wanted = 'agent';

CREATE FUNCTION public.agent_id_for_code(_code text) RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT a.user_id
  FROM public.agent_applications a
  WHERE a.agent_code = upper(btrim(_code))
    AND a.status = 'approved'
    AND EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = a.user_id AND r.role = 'agent'::public.app_role)
  LIMIT 1
$$;
REVOKE EXECUTE ON FUNCTION public.agent_id_for_code(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.agent_id_for_code(text) TO authenticated, service_role;

CREATE FUNCTION public.agent_booking_summary()
RETURNS TABLE (month date, status text, bookings bigint, pax bigint)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$
  SELECT date_trunc('month', b.created_at AT TIME ZONE 'Asia/Jakarta')::date, b.status, count(*)::bigint, coalesce(sum(b.pax), 0)::bigint
  FROM public.bookings b
  WHERE b.agent_id = (SELECT auth.uid())
  GROUP BY 1, 2
$$;
REVOKE EXECUTE ON FUNCTION public.agent_booking_summary() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.agent_booking_summary() TO authenticated, service_role;

ALTER POLICY "bookings read own or team" ON public.bookings
USING ((user_id = (SELECT auth.uid())) OR (agent_id = (SELECT auth.uid())) OR (SELECT public.is_team((SELECT auth.uid()))));

ALTER POLICY "bookings insert own pending" ON public.bookings
WITH CHECK ((user_id = (SELECT auth.uid())) AND (status = 'pending'::text) AND (agent_id IS NULL OR public.has_role(agent_id, 'agent'::public.app_role)));