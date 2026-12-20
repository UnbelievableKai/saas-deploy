-- =============================================================================
-- Migration 02: Notes, Folders, Tags, Backlinks, AI Summaries, Activity & Alerts
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. public.folders (Notebooks & Categories)
-- -----------------------------------------------------------------------------
CREATE TABLE public.folders (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id  uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  created_by    uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  name          text NOT NULL,
  category_key  text NOT NULL DEFAULT 'custom'
                CHECK (category_key IN ('work', 'idea', 'personal', 'wiki', 'custom')),
  icon          text DEFAULT 'folder',
  sort_order    integer NOT NULL DEFAULT 0,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_folders_workspace_id ON public.folders(workspace_id, sort_order);

CREATE TRIGGER trg_folders_updated_at
  BEFORE UPDATE ON public.folders
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 2. public.notes
-- -----------------------------------------------------------------------------
CREATE TABLE public.notes (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id      uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  folder_id         uuid REFERENCES public.folders(id) ON DELETE SET NULL,
  author_id         uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  last_edited_by    uuid REFERENCES public.users(id) ON DELETE SET NULL,
  title             text NOT NULL DEFAULT '제목 없음',
  content           text NOT NULL DEFAULT '',
  excerpt           text,
  is_quick_memo     boolean NOT NULL DEFAULT false,
  is_starred        boolean NOT NULL DEFAULT false,
  is_template       boolean NOT NULL DEFAULT false,
  is_locked         boolean NOT NULL DEFAULT false,
  lock_hash         text,
  share_token       text UNIQUE,
  share_permission  text NOT NULL DEFAULT 'private'
                    CHECK (share_permission IN ('private', 'view', 'comment', 'edit')),
  byte_size         bigint NOT NULL DEFAULT 0 CHECK (byte_size >= 0),
  archived_at       timestamptz,
  deleted_at        timestamptz,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_notes_workspace_updated ON public.notes(workspace_id, updated_at DESC)
  WHERE deleted_at IS NULL;
CREATE INDEX idx_notes_folder_id ON public.notes(folder_id);
CREATE INDEX idx_notes_author_id ON public.notes(author_id);
CREATE INDEX idx_notes_starred ON public.notes(workspace_id)
  WHERE is_starred = true AND deleted_at IS NULL;
CREATE INDEX idx_notes_share_token ON public.notes(share_token)
  WHERE share_token IS NOT NULL;

CREATE TRIGGER trg_notes_updated_at
  BEFORE UPDATE ON public.notes
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 3. public.tags & public.note_tags
-- -----------------------------------------------------------------------------
CREATE TABLE public.tags (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id  uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  created_by    uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  name          text NOT NULL,
  color_token   text NOT NULL DEFAULT 'primary-fixed',
  created_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, name)
);

CREATE INDEX idx_tags_workspace_id ON public.tags(workspace_id);

CREATE TABLE public.note_tags (
  note_id     uuid NOT NULL REFERENCES public.notes(id) ON DELETE CASCADE,
  tag_id      uuid NOT NULL REFERENCES public.tags(id) ON DELETE CASCADE,
  created_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (note_id, tag_id)
);

CREATE INDEX idx_note_tags_tag_id ON public.note_tags(tag_id);

-- -----------------------------------------------------------------------------
-- 4. public.note_links (Bi-directional Backlinks & Knowledge Graph)
-- -----------------------------------------------------------------------------
CREATE TABLE public.note_links (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id    uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  source_note_id  uuid NOT NULL REFERENCES public.notes(id) ON DELETE CASCADE,
  target_note_id  uuid NOT NULL REFERENCES public.notes(id) ON DELETE CASCADE,
  created_by      uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  created_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (source_note_id, target_note_id),
  CHECK (source_note_id <> target_note_id)
);

CREATE INDEX idx_note_links_workspace_id ON public.note_links(workspace_id);
CREATE INDEX idx_note_links_target_note_id ON public.note_links(target_note_id);

-- -----------------------------------------------------------------------------
-- 5. public.note_ai_summaries (AI 3-line Summary & Keyword Extraction)
-- -----------------------------------------------------------------------------
CREATE TABLE public.note_ai_summaries (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  note_id             uuid NOT NULL REFERENCES public.notes(id) ON DELETE CASCADE,
  requested_by        uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  model_name          text NOT NULL DEFAULT 'GPT-4o Enterprise',
  summary_points      jsonb NOT NULL DEFAULT '[]'::jsonb,
  extracted_keywords  text[] NOT NULL DEFAULT '{}',
  created_at          timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_note_ai_summaries_note_id ON public.note_ai_summaries(note_id, created_at DESC);

-- -----------------------------------------------------------------------------
-- 6. public.note_versions (Version History)
-- -----------------------------------------------------------------------------
CREATE TABLE public.note_versions (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  note_id     uuid NOT NULL REFERENCES public.notes(id) ON DELETE CASCADE,
  edited_by   uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  title       text NOT NULL,
  content     text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_note_versions_note_id ON public.note_versions(note_id, created_at DESC);

-- -----------------------------------------------------------------------------
-- 7. public.activity_logs (Dashboard Recent Activity Timeline)
-- -----------------------------------------------------------------------------
CREATE TABLE public.activity_logs (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id  uuid REFERENCES public.workspaces(id) ON DELETE CASCADE,
  user_id       uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  event_type    text NOT NULL
                CHECK (event_type IN ('ai_summary', 'share', 'tag', 'billing', 'security', 'note', 'team')),
  badge_label   text,
  title         text NOT NULL,
  description   text,
  target_type   text,
  target_id     uuid,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_activity_logs_user_created ON public.activity_logs(user_id, created_at DESC);
CREATE INDEX idx_activity_logs_workspace_created ON public.activity_logs(workspace_id, created_at DESC);

-- -----------------------------------------------------------------------------
-- 8. public.notifications (Header Bell Alerts)
-- -----------------------------------------------------------------------------
CREATE TABLE public.notifications (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  title       text NOT NULL,
  body        text,
  link_url    text,
  is_read     boolean NOT NULL DEFAULT false,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_notifications_user_unread ON public.notifications(user_id, created_at DESC)
  WHERE is_read = false;
