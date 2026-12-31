DROP TRIGGER agent_applications_set_code ON public.agent_applications;
DROP FUNCTION public.set_agent_code();
DROP FUNCTION public.agent_id_for_code(text);
COMMENT ON COLUMN public.agent_applications.agent_code IS 'DEPRECATED: kode agen tidak dipakai; jamaah agen dicatat lewat bookings.agent_id saat agen mendaftarkannya';

ALTER POLICY "bookings insert own pending" ON public.bookings
WITH CHECK ((user_id = (SELECT auth.uid())) AND (status = 'pending'::text) AND (agent_id IS NULL OR (agent_id = (SELECT auth.uid()) AND (SELECT public.has_role((SELECT auth.uid()), 'agent'::public.app_role)))));