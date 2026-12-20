-- =============================================================================
-- Migration 03: Auth User Sync Triggers & Shared Note RPC
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Sync new auth.users -> public.users + provision default workspace/folders/plan
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_full_name     text;
  v_avatar_url    text;
  v_workspace_id  uuid;
BEGIN
  v_full_name := COALESCE(
    NEW.raw_user_meta_data ->> 'full_name',
    NEW.raw_user_meta_data ->> 'name',
    split_part(COALESCE(NEW.email, ''), '@', 1)
  );

  v_avatar_url := COALESCE(
    NEW.raw_user_meta_data ->> 'avatar_url',
    NEW.raw_user_meta_data ->> 'picture'
  );

  -- 1) Create public.users record
  INSERT INTO public.users (id, email, full_name, avatar_url)
  VALUES (NEW.id, NEW.email, v_full_name, v_avatar_url)
  ON CONFLICT (id) DO UPDATE
    SET email      = EXCLUDED.email,
        full_name  = COALESCE(EXCLUDED.full_name, public.users.full_name),
        avatar_url = COALESCE(EXCLUDED.avatar_url, public.users.avatar_url),
        updated_at = now();

  -- 2) Provision default personal workspace
  INSERT INTO public.workspaces (owner_id, name)
  VALUES (NEW.id, COALESCE(v_full_name, '내') || '의 워크스페이스')
  RETURNING id INTO v_workspace_id;

  -- 3) Add owner membership
  INSERT INTO public.workspace_members (workspace_id, user_id, role, title)
  VALUES (v_workspace_id, NEW.id, 'owner', '소유자 (Owner)')
  ON CONFLICT (workspace_id, user_id) DO NOTHING;

  -- 4) Seed default folders matching design/note.html
  INSERT INTO public.folders (workspace_id, created_by, name, category_key, icon, sort_order)
  VALUES
    (v_workspace_id, NEW.id, '업무 프로젝트 (Work Projects)', 'work', 'work', 1),
    (v_workspace_id, NEW.id, '아이디어 & 브레인스토밍', 'idea', 'lightbulb', 2),
    (v_workspace_id, NEW.id, '개인 아카이브 & 독서', 'personal', 'person', 3),
    (v_workspace_id, NEW.id, '공통 리소스 & 위키', 'wiki', 'folder_shared', 4);

  -- 5) Initialize default Free subscription
  INSERT INTO public.subscriptions (user_id, plan_id, billing_cycle, status)
  VALUES (NEW.id, 'free', 'monthly', 'active')
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_auth_user();

-- -----------------------------------------------------------------------------
-- 2. Keep public.users in sync when auth.users email or metadata updates
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_updated_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.users
  SET
    email      = NEW.email,
    full_name  = COALESCE(
      NEW.raw_user_meta_data ->> 'full_name',
      NEW.raw_user_meta_data ->> 'name',
      full_name
    ),
    avatar_url = COALESCE(
      NEW.raw_user_meta_data ->> 'avatar_url',
      NEW.raw_user_meta_data ->> 'picture',
      avatar_url
    ),
    updated_at = now()
  WHERE id = NEW.id;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_updated ON auth.users;
CREATE TRIGGER on_auth_user_updated
  AFTER UPDATE OF email, raw_user_meta_data ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_auth_user();

-- -----------------------------------------------------------------------------
-- 3. Safe RPC for reading a note by share_token (prevents table-wide enumeration)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_shared_note(p_share_token text)
RETURNS TABLE (
  id                uuid,
  title             text,
  content           text,
  share_permission  text,
  author_name       text,
  updated_at        timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    n.id,
    n.title,
    n.content,
    n.share_permission,
    u.full_name AS author_name,
    n.updated_at
  FROM public.notes n
  JOIN public.users u ON u.id = n.author_id
  WHERE n.share_token = p_share_token
    AND n.share_permission <> 'private'
    AND n.deleted_at IS NULL
    AND n.is_locked = false
  LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.get_shared_note(text) TO anon, authenticated;
