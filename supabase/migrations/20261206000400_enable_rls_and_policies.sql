-- =============================================================================
-- Migration 04: Row Level Security (RLS) Helpers & Policies for All Public Tables
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. SECURITY DEFINER Helper Functions (Avoids recursive RLS evaluation)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_workspace_member(p_workspace_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.workspace_members wm
    WHERE wm.workspace_id = p_workspace_id
      AND wm.user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.has_workspace_role(p_workspace_id uuid, p_roles text[])
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.workspace_members wm
    WHERE wm.workspace_id = p_workspace_id
      AND wm.user_id = auth.uid()
      AND wm.role = ANY(p_roles)
  );
$$;

CREATE OR REPLACE FUNCTION public.shares_workspace_with(p_other_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.workspace_members wm_me
    JOIN public.workspace_members wm_other
      ON wm_me.workspace_id = wm_other.workspace_id
    WHERE wm_me.user_id = auth.uid()
      AND wm_other.user_id = p_other_user_id
  );
$$;

GRANT EXECUTE ON FUNCTION public.is_workspace_member(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_workspace_role(uuid, text[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.shares_workspace_with(uuid) TO authenticated;

-- -----------------------------------------------------------------------------
-- 2. Enable RLS on ALL public tables
-- -----------------------------------------------------------------------------
ALTER TABLE public.users                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspaces            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_members     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plans                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.folders               ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notes                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tags                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.note_tags             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.note_links            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.note_ai_summaries     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.note_versions         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications         ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- 3. Policies: public.users
-- -----------------------------------------------------------------------------
CREATE POLICY "users_select_self_or_teammate"
  ON public.users
  FOR SELECT
  TO authenticated
  USING (id = auth.uid() OR public.shares_workspace_with(id));

CREATE POLICY "users_update_self"
  ON public.users
  FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- -----------------------------------------------------------------------------
-- 4. Policies: public.plans (Public read-only pricing catalog)
-- -----------------------------------------------------------------------------
CREATE POLICY "plans_select_active_public"
  ON public.plans
  FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

-- -----------------------------------------------------------------------------
-- 5. Policies: public.workspaces
-- -----------------------------------------------------------------------------
CREATE POLICY "workspaces_select_member"
  ON public.workspaces
  FOR SELECT
  TO authenticated
  USING (owner_id = auth.uid() OR public.is_workspace_member(id));

CREATE POLICY "workspaces_insert_owner"
  ON public.workspaces
  FOR INSERT
  TO authenticated
  WITH CHECK (owner_id = auth.uid());

CREATE POLICY "workspaces_update_admin"
  ON public.workspaces
  FOR UPDATE
  TO authenticated
  USING (public.has_workspace_role(id, ARRAY['owner', 'admin']))
  WITH CHECK (public.has_workspace_role(id, ARRAY['owner', 'admin']));

CREATE POLICY "workspaces_delete_owner"
  ON public.workspaces
  FOR DELETE
  TO authenticated
  USING (owner_id = auth.uid());

-- -----------------------------------------------------------------------------
-- 6. Policies: public.workspace_members
-- -----------------------------------------------------------------------------
CREATE POLICY "workspace_members_select_member"
  ON public.workspace_members
  FOR SELECT
  TO authenticated
  USING (public.is_workspace_member(workspace_id));

CREATE POLICY "workspace_members_insert_admin"
  ON public.workspace_members
  FOR INSERT
  TO authenticated
  WITH CHECK (public.has_workspace_role(workspace_id, ARRAY['owner', 'admin']));

CREATE POLICY "workspace_members_update_admin"
  ON public.workspace_members
  FOR UPDATE
  TO authenticated
  USING (public.has_workspace_role(workspace_id, ARRAY['owner', 'admin']))
  WITH CHECK (public.has_workspace_role(workspace_id, ARRAY['owner', 'admin']));

CREATE POLICY "workspace_members_delete_admin_or_self"
  ON public.workspace_members
  FOR DELETE
  TO authenticated
  USING (
    public.has_workspace_role(workspace_id, ARRAY['owner', 'admin'])
    OR (user_id = auth.uid() AND role <> 'owner')
  );

-- -----------------------------------------------------------------------------
-- 7. Policies: public.workspace_invitations
-- -----------------------------------------------------------------------------
CREATE POLICY "workspace_invitations_select_admin_or_invitee"
  ON public.workspace_invitations
  FOR SELECT
  TO authenticated
  USING (
    public.has_workspace_role(workspace_id, ARRAY['owner', 'admin'])
    OR lower(email) = lower((SELECT u.email FROM public.users u WHERE u.id = auth.uid()))
  );

CREATE POLICY "workspace_invitations_insert_admin"
  ON public.workspace_invitations
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.has_workspace_role(workspace_id, ARRAY['owner', 'admin'])
    AND invited_by = auth.uid()
  );

CREATE POLICY "workspace_invitations_update_admin"
  ON public.workspace_invitations
  FOR UPDATE
  TO authenticated
  USING (public.has_workspace_role(workspace_id, ARRAY['owner', 'admin']))
  WITH CHECK (public.has_workspace_role(workspace_id, ARRAY['owner', 'admin']));

CREATE POLICY "workspace_invitations_delete_admin"
  ON public.workspace_invitations
  FOR DELETE
  TO authenticated
  USING (public.has_workspace_role(workspace_id, ARRAY['owner', 'admin']));

-- -----------------------------------------------------------------------------
-- 8. Policies: public.subscriptions & public.payments
--    (Read-only for the owner; mutations executed via Server Actions / Webhooks using service_role)
-- -----------------------------------------------------------------------------
CREATE POLICY "subscriptions_select_own"
  ON public.subscriptions
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "payments_select_own"
  ON public.payments
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- -----------------------------------------------------------------------------
-- 9. Policies: public.folders
-- -----------------------------------------------------------------------------
CREATE POLICY "folders_select_member"
  ON public.folders
  FOR SELECT
  TO authenticated
  USING (public.is_workspace_member(workspace_id));

CREATE POLICY "folders_insert_editor"
  ON public.folders
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.has_workspace_role(workspace_id, ARRAY['owner', 'admin', 'editor'])
    AND created_by = auth.uid()
  );

CREATE POLICY "folders_update_editor"
  ON public.folders
  FOR UPDATE
  TO authenticated
  USING (public.has_workspace_role(workspace_id, ARRAY['owner', 'admin', 'editor']))
  WITH CHECK (public.has_workspace_role(workspace_id, ARRAY['owner', 'admin', 'editor']));

CREATE POLICY "folders_delete_editor"
  ON public.folders
  FOR DELETE
  TO authenticated
  USING (public.has_workspace_role(workspace_id, ARRAY['owner', 'admin', 'editor']));

-- -----------------------------------------------------------------------------
-- 10. Policies: public.notes
-- -----------------------------------------------------------------------------
CREATE POLICY "notes_select_member"
  ON public.notes
  FOR SELECT
  TO authenticated
  USING (public.is_workspace_member(workspace_id));

CREATE POLICY "notes_insert_editor"
  ON public.notes
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.has_workspace_role(workspace_id, ARRAY['owner', 'admin', 'editor'])
    AND author_id = auth.uid()
  );

CREATE POLICY "notes_update_editor"
  ON public.notes
  FOR UPDATE
  TO authenticated
  USING (public.has_workspace_role(workspace_id, ARRAY['owner', 'admin', 'editor']))
  WITH CHECK (public.has_workspace_role(workspace_id, ARRAY['owner', 'admin', 'editor']));

CREATE POLICY "notes_delete_admin_or_author"
  ON public.notes
  FOR DELETE
  TO authenticated
  USING (
    public.has_workspace_role(workspace_id, ARRAY['owner', 'admin'])
    OR author_id = auth.uid()
  );

-- -----------------------------------------------------------------------------
-- 11. Policies: public.tags
-- -----------------------------------------------------------------------------
CREATE POLICY "tags_select_member"
  ON public.tags
  FOR SELECT
  TO authenticated
  USING (public.is_workspace_member(workspace_id));

CREATE POLICY "tags_insert_editor"
  ON public.tags
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.has_workspace_role(workspace_id, ARRAY['owner', 'admin', 'editor'])
    AND created_by = auth.uid()
  );

CREATE POLICY "tags_update_editor"
  ON public.tags
  FOR UPDATE
  TO authenticated
  USING (public.has_workspace_role(workspace_id, ARRAY['owner', 'admin', 'editor']))
  WITH CHECK (public.has_workspace_role(workspace_id, ARRAY['owner', 'admin', 'editor']));

CREATE POLICY "tags_delete_editor"
  ON public.tags
  FOR DELETE
  TO authenticated
  USING (public.has_workspace_role(workspace_id, ARRAY['owner', 'admin', 'editor']));

-- -----------------------------------------------------------------------------
-- 12. Policies: public.note_tags
-- -----------------------------------------------------------------------------
CREATE POLICY "note_tags_select_member"
  ON public.note_tags
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.notes n
      WHERE n.id = note_id AND public.is_workspace_member(n.workspace_id)
    )
  );

CREATE POLICY "note_tags_insert_editor"
  ON public.note_tags
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.notes n
      WHERE n.id = note_id
        AND public.has_workspace_role(n.workspace_id, ARRAY['owner', 'admin', 'editor'])
    )
  );

CREATE POLICY "note_tags_delete_editor"
  ON public.note_tags
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.notes n
      WHERE n.id = note_id
        AND public.has_workspace_role(n.workspace_id, ARRAY['owner', 'admin', 'editor'])
    )
  );

-- -----------------------------------------------------------------------------
-- 13. Policies: public.note_links (Knowledge Graph)
-- -----------------------------------------------------------------------------
CREATE POLICY "note_links_select_member"
  ON public.note_links
  FOR SELECT
  TO authenticated
  USING (public.is_workspace_member(workspace_id));

CREATE POLICY "note_links_insert_editor"
  ON public.note_links
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.has_workspace_role(workspace_id, ARRAY['owner', 'admin', 'editor'])
    AND created_by = auth.uid()
  );

CREATE POLICY "note_links_delete_editor"
  ON public.note_links
  FOR DELETE
  TO authenticated
  USING (public.has_workspace_role(workspace_id, ARRAY['owner', 'admin', 'editor']));

-- -----------------------------------------------------------------------------
-- 14. Policies: public.note_ai_summaries
-- -----------------------------------------------------------------------------
CREATE POLICY "note_ai_summaries_select_member"
  ON public.note_ai_summaries
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.notes n
      WHERE n.id = note_id AND public.is_workspace_member(n.workspace_id)
    )
  );

CREATE POLICY "note_ai_summaries_insert_editor"
  ON public.note_ai_summaries
  FOR INSERT
  TO authenticated
  WITH CHECK (
    requested_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.notes n
      WHERE n.id = note_id
        AND public.has_workspace_role(n.workspace_id, ARRAY['owner', 'admin', 'editor'])
    )
  );

CREATE POLICY "note_ai_summaries_delete_editor"
  ON public.note_ai_summaries
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.notes n
      WHERE n.id = note_id
        AND public.has_workspace_role(n.workspace_id, ARRAY['owner', 'admin', 'editor'])
    )
  );

-- -----------------------------------------------------------------------------
-- 15. Policies: public.note_versions
-- -----------------------------------------------------------------------------
CREATE POLICY "note_versions_select_member"
  ON public.note_versions
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.notes n
      WHERE n.id = note_id AND public.is_workspace_member(n.workspace_id)
    )
  );

CREATE POLICY "note_versions_insert_editor"
  ON public.note_versions
  FOR INSERT
  TO authenticated
  WITH CHECK (
    edited_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.notes n
      WHERE n.id = note_id
        AND public.has_workspace_role(n.workspace_id, ARRAY['owner', 'admin', 'editor'])
    )
  );

-- -----------------------------------------------------------------------------
-- 16. Policies: public.activity_logs
-- -----------------------------------------------------------------------------
CREATE POLICY "activity_logs_select_own_or_workspace"
  ON public.activity_logs
  FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    OR (workspace_id IS NOT NULL AND public.is_workspace_member(workspace_id))
  );

CREATE POLICY "activity_logs_insert_own"
  ON public.activity_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND (workspace_id IS NULL OR public.is_workspace_member(workspace_id))
  );

-- -----------------------------------------------------------------------------
-- 17. Policies: public.notifications
-- -----------------------------------------------------------------------------
CREATE POLICY "notifications_select_own"
  ON public.notifications
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "notifications_update_own"
  ON public.notifications
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "notifications_delete_own"
  ON public.notifications
  FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());
