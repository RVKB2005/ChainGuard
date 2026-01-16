CREATE EXTENSION IF NOT EXISTS "pg_graphql";
CREATE EXTENSION IF NOT EXISTS "pg_stat_statements" WITH SCHEMA "extensions";
CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA "extensions";
CREATE EXTENSION IF NOT EXISTS "plpgsql";
CREATE EXTENSION IF NOT EXISTS "supabase_vault";
CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA "extensions";
BEGIN;

--
-- PostgreSQL database dump
--


-- Dumped from database version 17.6
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: public; Type: SCHEMA; Schema: -; Owner: -
--



--
-- Name: app_role; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.app_role AS ENUM (
    'ADMIN',
    'UPLOADER',
    'CUSTODIAN',
    'INVESTIGATOR',
    'FORENSIC',
    'PROSECUTOR',
    'AUDITOR'
);


--
-- Name: coc_event_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.coc_event_type AS ENUM (
    'EVIDENCE_REGISTERED',
    'CUSTODY_ACCEPTED',
    'CUSTODY_TRANSFER_REQUESTED',
    'CUSTODY_TRANSFERRED',
    'ANALYSIS_UPLOADED',
    'ACCESS_LOGGED'
);


--
-- Name: evidence_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.evidence_status AS ENUM (
    'PENDING_ACCEPTANCE',
    'IN_STORAGE',
    'IN_TRANSFER',
    'WITH_LAB',
    'PRESENTED'
);


--
-- Name: evidence_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.evidence_type AS ENUM (
    'VIDEO',
    'IMAGE',
    'AUDIO',
    'DOCUMENT',
    'OTHER'
);


--
-- Name: handle_new_user(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.handle_new_user() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
BEGIN
  -- Insert into profiles
  INSERT INTO public.profiles (id, name, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name', NEW.email),
    NEW.email
  );
  
  -- Insert into user_roles if role is provided in metadata
  IF NEW.raw_user_meta_data->>'role' IS NOT NULL THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (
      NEW.id,
      (NEW.raw_user_meta_data->>'role')::app_role
    );
  ELSE
    -- Default to UPLOADER role if no role specified
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'UPLOADER'::app_role);
  END IF;
  
  RETURN NEW;
END;
$$;


--
-- Name: has_role(uuid, public.app_role); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.has_role(_user_id uuid, _role public.app_role) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;


--
-- Name: update_updated_at_column(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.update_updated_at_column() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;


SET default_table_access_method = heap;

--
-- Name: analysis; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.analysis (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    evidence_id uuid NOT NULL,
    analyst_user_id uuid NOT NULL,
    analyst_name text NOT NULL,
    report_pointer text NOT NULL,
    report_hash text NOT NULL,
    tools_used text NOT NULL,
    summary text NOT NULL,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: cases; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.cases (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    case_number text NOT NULL,
    title text NOT NULL,
    description text,
    created_by uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);


--
-- Name: coc_events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.coc_events (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    evidence_id uuid NOT NULL,
    event_type public.coc_event_type NOT NULL,
    actor_user_id uuid NOT NULL,
    actor_name text NOT NULL,
    from_user_id uuid,
    from_user_name text,
    to_user_id uuid,
    to_user_name text,
    reason text,
    notes text,
    blockchain_tx_hash text,
    blockchain_block_number integer,
    occurred_at timestamp with time zone DEFAULT now()
);


--
-- Name: evidence; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.evidence (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    evidence_number text NOT NULL,
    case_id uuid NOT NULL,
    uploader_id uuid NOT NULL,
    evidence_type public.evidence_type NOT NULL,
    source_method text NOT NULL,
    collected_by text NOT NULL,
    collected_at timestamp with time zone NOT NULL,
    location text,
    description text NOT NULL,
    file_pointer text NOT NULL,
    file_hash text NOT NULL,
    file_size bigint NOT NULL,
    mime_type text NOT NULL,
    status public.evidence_status DEFAULT 'PENDING_ACCEPTANCE'::public.evidence_status,
    current_custodian_id uuid,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);


--
-- Name: profiles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.profiles (
    id uuid NOT NULL,
    name text NOT NULL,
    email text NOT NULL,
    agency_id uuid,
    is_active boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);


--
-- Name: user_public_info; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.user_public_info WITH (security_invoker='true') AS
 SELECT id,
    name
   FROM public.profiles
  WHERE (is_active = true);


--
-- Name: user_roles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_roles (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    role public.app_role NOT NULL
);


--
-- Name: analysis analysis_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analysis
    ADD CONSTRAINT analysis_pkey PRIMARY KEY (id);


--
-- Name: cases cases_case_number_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cases
    ADD CONSTRAINT cases_case_number_key UNIQUE (case_number);


--
-- Name: cases cases_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cases
    ADD CONSTRAINT cases_pkey PRIMARY KEY (id);


--
-- Name: coc_events coc_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.coc_events
    ADD CONSTRAINT coc_events_pkey PRIMARY KEY (id);


--
-- Name: evidence evidence_evidence_number_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.evidence
    ADD CONSTRAINT evidence_evidence_number_key UNIQUE (evidence_number);


--
-- Name: evidence evidence_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.evidence
    ADD CONSTRAINT evidence_pkey PRIMARY KEY (id);


--
-- Name: profiles profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_pkey PRIMARY KEY (id);


--
-- Name: user_roles user_roles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_roles
    ADD CONSTRAINT user_roles_pkey PRIMARY KEY (id);


--
-- Name: user_roles user_roles_user_id_role_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_roles
    ADD CONSTRAINT user_roles_user_id_role_key UNIQUE (user_id, role);


--
-- Name: cases update_cases_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_cases_updated_at BEFORE UPDATE ON public.cases FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: evidence update_evidence_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_evidence_updated_at BEFORE UPDATE ON public.evidence FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: profiles update_profiles_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: analysis analysis_analyst_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analysis
    ADD CONSTRAINT analysis_analyst_user_id_fkey FOREIGN KEY (analyst_user_id) REFERENCES auth.users(id);


--
-- Name: analysis analysis_evidence_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analysis
    ADD CONSTRAINT analysis_evidence_id_fkey FOREIGN KEY (evidence_id) REFERENCES public.evidence(id) ON DELETE CASCADE;


--
-- Name: cases cases_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cases
    ADD CONSTRAINT cases_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id);


--
-- Name: coc_events coc_events_actor_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.coc_events
    ADD CONSTRAINT coc_events_actor_user_id_fkey FOREIGN KEY (actor_user_id) REFERENCES auth.users(id);


--
-- Name: coc_events coc_events_evidence_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.coc_events
    ADD CONSTRAINT coc_events_evidence_id_fkey FOREIGN KEY (evidence_id) REFERENCES public.evidence(id) ON DELETE CASCADE;


--
-- Name: coc_events coc_events_from_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.coc_events
    ADD CONSTRAINT coc_events_from_user_id_fkey FOREIGN KEY (from_user_id) REFERENCES auth.users(id);


--
-- Name: coc_events coc_events_to_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.coc_events
    ADD CONSTRAINT coc_events_to_user_id_fkey FOREIGN KEY (to_user_id) REFERENCES auth.users(id);


--
-- Name: evidence evidence_case_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.evidence
    ADD CONSTRAINT evidence_case_id_fkey FOREIGN KEY (case_id) REFERENCES public.cases(id);


--
-- Name: evidence evidence_current_custodian_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.evidence
    ADD CONSTRAINT evidence_current_custodian_id_fkey FOREIGN KEY (current_custodian_id) REFERENCES auth.users(id);


--
-- Name: evidence evidence_uploader_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.evidence
    ADD CONSTRAINT evidence_uploader_id_fkey FOREIGN KEY (uploader_id) REFERENCES auth.users(id);


--
-- Name: profiles profiles_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: user_roles user_roles_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_roles
    ADD CONSTRAINT user_roles_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: cases Admins and investigators can create cases; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins and investigators can create cases" ON public.cases FOR INSERT TO authenticated WITH CHECK ((public.has_role(auth.uid(), 'ADMIN'::public.app_role) OR public.has_role(auth.uid(), 'INVESTIGATOR'::public.app_role)));


--
-- Name: user_roles Admins can manage roles; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can manage roles" ON public.user_roles TO authenticated USING (public.has_role(auth.uid(), 'ADMIN'::public.app_role));


--
-- Name: cases Admins can update cases; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update cases" ON public.cases FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'ADMIN'::public.app_role));


--
-- Name: coc_events Authenticated users can create CoC events; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Authenticated users can create CoC events" ON public.coc_events FOR INSERT TO authenticated WITH CHECK ((auth.uid() = actor_user_id));


--
-- Name: coc_events Authenticated users can view CoC events; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Authenticated users can view CoC events" ON public.coc_events FOR SELECT TO authenticated USING (true);


--
-- Name: analysis Authenticated users can view analysis; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Authenticated users can view analysis" ON public.analysis FOR SELECT TO authenticated USING (true);


--
-- Name: cases Authenticated users can view cases; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Authenticated users can view cases" ON public.cases FOR SELECT TO authenticated USING (true);


--
-- Name: evidence Authenticated users can view evidence; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Authenticated users can view evidence" ON public.evidence FOR SELECT TO authenticated USING (true);


--
-- Name: evidence Authorized users can create evidence; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Authorized users can create evidence" ON public.evidence FOR INSERT TO authenticated WITH CHECK ((public.has_role(auth.uid(), 'ADMIN'::public.app_role) OR public.has_role(auth.uid(), 'UPLOADER'::public.app_role) OR public.has_role(auth.uid(), 'CUSTODIAN'::public.app_role) OR public.has_role(auth.uid(), 'INVESTIGATOR'::public.app_role) OR public.has_role(auth.uid(), 'FORENSIC'::public.app_role)));


--
-- Name: evidence Custodians and admins can update evidence; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Custodians and admins can update evidence" ON public.evidence FOR UPDATE TO authenticated USING ((public.has_role(auth.uid(), 'ADMIN'::public.app_role) OR public.has_role(auth.uid(), 'CUSTODIAN'::public.app_role)));


--
-- Name: analysis Forensic analysts can create analysis; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Forensic analysts can create analysis" ON public.analysis FOR INSERT TO authenticated WITH CHECK ((public.has_role(auth.uid(), 'ADMIN'::public.app_role) OR public.has_role(auth.uid(), 'FORENSIC'::public.app_role)));


--
-- Name: profiles Users can update own profile; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE TO authenticated USING ((auth.uid() = id));


--
-- Name: user_roles Users can view all roles; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can view all roles" ON public.user_roles FOR SELECT TO authenticated USING (true);


--
-- Name: profiles Users can view own profile; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT TO authenticated USING ((auth.uid() = id));


--
-- Name: analysis; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.analysis ENABLE ROW LEVEL SECURITY;

--
-- Name: cases; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.cases ENABLE ROW LEVEL SECURITY;

--
-- Name: coc_events; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.coc_events ENABLE ROW LEVEL SECURITY;

--
-- Name: evidence; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.evidence ENABLE ROW LEVEL SECURITY;

--
-- Name: profiles; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

--
-- Name: user_roles; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

--
-- PostgreSQL database dump complete
--




COMMIT;