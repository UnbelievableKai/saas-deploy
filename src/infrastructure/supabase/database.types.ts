export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      activity_logs: {
        Row: {
          badge_label: string | null
          created_at: string
          description: string | null
          event_type: string
          id: string
          target_id: string | null
          target_type: string | null
          title: string
          user_id: string
          workspace_id: string | null
        }
        ComputedFields: never
        Insert: {
          badge_label?: string | null
          created_at?: string
          description?: string | null
          event_type: string
          id?: string
          target_id?: string | null
          target_type?: string | null
          title: string
          user_id: string
          workspace_id?: string | null
        }
        Update: {
          badge_label?: string | null
          created_at?: string
          description?: string | null
          event_type?: string
          id?: string
          target_id?: string | null
          target_type?: string | null
          title?: string
          user_id?: string
          workspace_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "activity_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activity_logs_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      folders: {
        Row: {
          category_key: string
          created_at: string
          created_by: string
          icon: string | null
          id: string
          name: string
          sort_order: number
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          category_key?: string
          created_at?: string
          created_by: string
          icon?: string | null
          id?: string
          name: string
          sort_order?: number
          updated_at?: string
          workspace_id: string
        }
        Update: {
          category_key?: string
          created_at?: string
          created_by?: string
          icon?: string | null
          id?: string
          name?: string
          sort_order?: number
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "folders_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "folders_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      note_ai_summaries: {
        Row: {
          created_at: string
          extracted_keywords: string[]
          id: string
          model_name: string
          note_id: string
          requested_by: string
          summary_points: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          extracted_keywords?: string[]
          id?: string
          model_name?: string
          note_id: string
          requested_by: string
          summary_points?: NonNullable<Json>
        }
        Update: {
          created_at?: string
          extracted_keywords?: string[]
          id?: string
          model_name?: string
          note_id?: string
          requested_by?: string
          summary_points?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "note_ai_summaries_note_id_fkey"
            columns: ["note_id"]
            isOneToOne: false
            referencedRelation: "notes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "note_ai_summaries_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      note_links: {
        Row: {
          created_at: string
          created_by: string
          id: string
          source_note_id: string
          target_note_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          source_note_id: string
          target_note_id: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          source_note_id?: string
          target_note_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "note_links_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "note_links_source_note_id_fkey"
            columns: ["source_note_id"]
            isOneToOne: false
            referencedRelation: "notes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "note_links_target_note_id_fkey"
            columns: ["target_note_id"]
            isOneToOne: false
            referencedRelation: "notes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "note_links_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      note_tags: {
        Row: {
          created_at: string
          note_id: string
          tag_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          note_id: string
          tag_id: string
        }
        Update: {
          created_at?: string
          note_id?: string
          tag_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "note_tags_note_id_fkey"
            columns: ["note_id"]
            isOneToOne: false
            referencedRelation: "notes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "note_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "tags"
            referencedColumns: ["id"]
          },
        ]
      }
      note_versions: {
        Row: {
          content: string
          created_at: string
          edited_by: string
          id: string
          note_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          edited_by: string
          id?: string
          note_id: string
          title: string
        }
        Update: {
          content?: string
          created_at?: string
          edited_by?: string
          id?: string
          note_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "note_versions_edited_by_fkey"
            columns: ["edited_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "note_versions_note_id_fkey"
            columns: ["note_id"]
            isOneToOne: false
            referencedRelation: "notes"
            referencedColumns: ["id"]
          },
        ]
      }
      notes: {
        Row: {
          archived_at: string | null
          author_id: string
          byte_size: number
          content: string
          created_at: string
          deleted_at: string | null
          excerpt: string | null
          folder_id: string | null
          id: string
          is_locked: boolean
          is_quick_memo: boolean
          is_starred: boolean
          is_template: boolean
          last_edited_by: string | null
          lock_hash: string | null
          share_permission: string
          share_token: string | null
          title: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          author_id: string
          byte_size?: number
          content?: string
          created_at?: string
          deleted_at?: string | null
          excerpt?: string | null
          folder_id?: string | null
          id?: string
          is_locked?: boolean
          is_quick_memo?: boolean
          is_starred?: boolean
          is_template?: boolean
          last_edited_by?: string | null
          lock_hash?: string | null
          share_permission?: string
          share_token?: string | null
          title?: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          archived_at?: string | null
          author_id?: string
          byte_size?: number
          content?: string
          created_at?: string
          deleted_at?: string | null
          excerpt?: string | null
          folder_id?: string | null
          id?: string
          is_locked?: boolean
          is_quick_memo?: boolean
          is_starred?: boolean
          is_template?: boolean
          last_edited_by?: string | null
          lock_hash?: string | null
          share_permission?: string
          share_token?: string | null
          title?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notes_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notes_folder_id_fkey"
            columns: ["folder_id"]
            isOneToOne: false
            referencedRelation: "folders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notes_last_edited_by_fkey"
            columns: ["last_edited_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notes_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          is_read: boolean
          link_url: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          link_url?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          link_url?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          approved_at: string | null
          billing_cycle: string
          created_at: string
          id: string
          next_billing_at: string | null
          order_number: string
          payment_method: string
          payment_method_detail: string | null
          pg_transaction_id: string | null
          plan_id: string
          receipt_url: string | null
          status: string
          subscription_id: string | null
          subtotal_krw: number
          total_amount_krw: number
          user_id: string
          vat_krw: number
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          billing_cycle: string
          created_at?: string
          id?: string
          next_billing_at?: string | null
          order_number: string
          payment_method: string
          payment_method_detail?: string | null
          pg_transaction_id?: string | null
          plan_id: string
          receipt_url?: string | null
          status?: string
          subscription_id?: string | null
          subtotal_krw: number
          total_amount_krw: number
          user_id: string
          vat_krw: number
        }
        Update: {
          approved_at?: string | null
          billing_cycle?: string
          created_at?: string
          id?: string
          next_billing_at?: string | null
          order_number?: string
          payment_method?: string
          payment_method_detail?: string | null
          pg_transaction_id?: string | null
          plan_id?: string
          receipt_url?: string | null
          status?: string
          subscription_id?: string | null
          subtotal_krw?: number
          total_amount_krw?: number
          user_id?: string
          vat_krw?: number
        }
        Relationships: [
          {
            foreignKeyName: "payments_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "subscriptions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      plans: {
        Row: {
          annual_price_krw: number
          badge: string | null
          created_at: string
          features: NonNullable<Json>
          id: string
          is_active: boolean
          max_collaborators: number | null
          max_notes: number | null
          monthly_ai_summary_limit: number | null
          monthly_price_krw: number
          name: string
          sort_order: number
          storage_limit_bytes: number | null
          tagline: string
          version_retention_days: number
        }
        ComputedFields: never
        Insert: {
          annual_price_krw: number
          badge?: string | null
          created_at?: string
          features?: NonNullable<Json>
          id: string
          is_active?: boolean
          max_collaborators?: number | null
          max_notes?: number | null
          monthly_ai_summary_limit?: number | null
          monthly_price_krw: number
          name: string
          sort_order?: number
          storage_limit_bytes?: number | null
          tagline: string
          version_retention_days?: number
        }
        Update: {
          annual_price_krw?: number
          badge?: string | null
          created_at?: string
          features?: NonNullable<Json>
          id?: string
          is_active?: boolean
          max_collaborators?: number | null
          max_notes?: number | null
          monthly_ai_summary_limit?: number | null
          monthly_price_krw?: number
          name?: string
          sort_order?: number
          storage_limit_bytes?: number | null
          tagline?: string
          version_retention_days?: number
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          ai_summary_reset_at: string
          ai_summary_used_count: number
          billing_cycle: string
          billing_interval_days: number
          billing_key: string | null
          billing_key_issued_at: string | null
          cancel_at_period_end: boolean
          canceled_at: string | null
          created_at: string
          current_period_end: string | null
          current_period_start: string
          customer_key: string | null
          id: string
          next_billing_at: string | null
          payment_method_label: string | null
          payment_method_last4: string | null
          payment_method_type: string | null
          plan_id: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ai_summary_reset_at?: string
          ai_summary_used_count?: number
          billing_cycle?: string
          billing_interval_days?: number
          billing_key?: string | null
          billing_key_issued_at?: string | null
          cancel_at_period_end?: boolean
          canceled_at?: string | null
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string
          customer_key?: string | null
          id?: string
          next_billing_at?: string | null
          payment_method_label?: string | null
          payment_method_last4?: string | null
          payment_method_type?: string | null
          plan_id?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          ai_summary_reset_at?: string
          ai_summary_used_count?: number
          billing_cycle?: string
          billing_interval_days?: number
          billing_key?: string | null
          billing_key_issued_at?: string | null
          cancel_at_period_end?: boolean
          canceled_at?: string | null
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string
          customer_key?: string | null
          id?: string
          next_billing_at?: string | null
          payment_method_label?: string | null
          payment_method_last4?: string | null
          payment_method_type?: string | null
          plan_id?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      tags: {
        Row: {
          color_token: string
          created_at: string
          created_by: string
          id: string
          name: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          color_token?: string
          created_at?: string
          created_by: string
          id?: string
          name: string
          workspace_id: string
        }
        Update: {
          color_token?: string
          created_at?: string
          created_by?: string
          id?: string
          name?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tags_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tags_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      users: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string
          full_name: string | null
          id: string
          job_title: string | null
          locale: string
          storage_used_bytes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email: string
          full_name?: string | null
          id: string
          job_title?: string | null
          locale?: string
          storage_used_bytes?: number
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string
          full_name?: string | null
          id?: string
          job_title?: string | null
          locale?: string
          storage_used_bytes?: number
          updated_at?: string
        }
        Relationships: []
      }
      workspace_invitations: {
        Row: {
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_by: string
          role: string
          status: string
          token: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          expires_at?: string
          id?: string
          invited_by: string
          role?: string
          status?: string
          token?: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string
          role?: string
          status?: string
          token?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_invitations_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workspace_invitations_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspace_members: {
        Row: {
          id: string
          invited_by: string | null
          joined_at: string
          role: string
          title: string | null
          user_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          invited_by?: string | null
          joined_at?: string
          role?: string
          title?: string | null
          user_id: string
          workspace_id: string
        }
        Update: {
          id?: string
          invited_by?: string | null
          joined_at?: string
          role?: string
          title?: string | null
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_members_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workspace_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workspace_members_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspaces: {
        Row: {
          created_at: string
          id: string
          name: string
          owner_id: string
          region: string
          slug: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          owner_id: string
          region?: string
          slug?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          owner_id?: string
          region?: string
          slug?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspaces_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_shared_note: {
        Args: { p_share_token: string }
        Returns: {
          author_name: string
          content: string
          id: string
          share_permission: string
          title: string
          updated_at: string
        }[]
      }
      has_workspace_role: {
        Args: { p_roles: string[]; p_workspace_id: string }
        Returns: boolean
      }
      is_workspace_member: {
        Args: { p_workspace_id: string }
        Returns: boolean
      }
      shares_workspace_with: {
        Args: { p_other_user_id: string }
        Returns: boolean
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
