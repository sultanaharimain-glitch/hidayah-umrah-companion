CREATE TABLE public.package_commissions (
  package_id uuid PRIMARY KEY REFERENCES public.packages(id) ON DELETE CASCADE,
  commission_idr bigint NOT NULL DEFAULT 0 CHECK (commission_idr >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.package_commissions TO authenticated;
GRANT ALL ON public.package_commissions TO service_role;
ALTER TABLE public.package_commissions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "commissions read team or agent" ON public.package_commissions FOR SELECT TO authenticated
USING ((SELECT public.is_team((SELECT auth.uid()))) OR (SELECT public.has_role((SELECT auth.uid()), 'agent'::public.app_role)));
CREATE POLICY "commissions team insert" ON public.package_commissions FOR INSERT TO authenticated
WITH CHECK ((SELECT public.is_team((SELECT auth.uid()))));
CREATE POLICY "commissions team update" ON public.package_commissions FOR UPDATE TO authenticated
USING ((SELECT public.is_team((SELECT auth.uid())))) WITH CHECK ((SELECT public.is_team((SELECT auth.uid()))));

DROP FUNCTION public.agent_booking_summary();
CREATE FUNCTION public.agent_booking_summary()
RETURNS TABLE (month date, status text, bookings bigint, pax bigint, commission_idr bigint)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$
  SELECT date_trunc('month', b.created_at AT TIME ZONE 'Asia/Jakarta')::date, b.status, count(*)::bigint,
         coalesce(sum(b.pax), 0)::bigint, coalesce(sum(b.pax * coalesce(c.commission_idr, 0)), 0)::bigint
  FROM public.bookings b
  LEFT JOIN public.package_commissions c ON c.package_id = b.package_id
  WHERE b.agent_id = (SELECT auth.uid())
  GROUP BY 1, 2
$$;
REVOKE EXECUTE ON FUNCTION public.agent_booking_summary() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.agent_booking_summary() TO authenticated, service_role;