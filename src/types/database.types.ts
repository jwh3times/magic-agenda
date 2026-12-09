export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      account_profiles: {
        Row: {
          account_id: string
          created_at: string
          display_name: string
          updated_at: string
        }
        Insert: {
          account_id: string
          created_at?: string
          display_name?: string
          updated_at?: string
        }
        Update: {
          account_id?: string
          created_at?: string
          display_name?: string
          updated_at?: string
        }
        Relationships: []
      }
      board_activity_records: {
        Row: {
          actor_account_id: string | null
          actor_display_name: string
          board_id: string
          created_at: string
          id: string
          kind: string
        }
        Insert: {
          actor_account_id?: string | null
          actor_display_name?: string
          board_id: string
          created_at?: string
          id?: string
          kind: string
        }
        Update: {
          actor_account_id?: string | null
          actor_display_name?: string
          board_id?: string
          created_at?: string
          id?: string
          kind?: string
        }
        Relationships: [
          {
            foreignKeyName: 'board_activity_records_board_id_fkey'
            columns: ['board_id']
            isOneToOne: false
            referencedRelation: 'boards'
            referencedColumns: ['id']
          },
        ]
      }
      board_invitations: {
        Row: {
          accepted_by: string | null
          board_id: string
          created_at: string
          expires_at: string
          id: string
          invited_by: string | null
          responded_at: string | null
          role: string
          status: string
          target_email: string | null
          token_hash: string
        }
        Insert: {
          accepted_by?: string | null
          board_id: string
          created_at?: string
          expires_at?: string
          id?: string
          invited_by?: string | null
          responded_at?: string | null
          role: string
          status?: string
          target_email?: string | null
          token_hash: string
        }
        Update: {
          accepted_by?: string | null
          board_id?: string
          created_at?: string
          expires_at?: string
          id?: string
          invited_by?: string | null
          responded_at?: string | null
          role?: string
          status?: string
          target_email?: string | null
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: 'board_invitations_board_id_fkey'
            columns: ['board_id']
            isOneToOne: false
            referencedRelation: 'boards'
            referencedColumns: ['id']
          },
        ]
      }
      board_member_labels: {
        Row: {
          account_id: string
          board_id: string
          nickname: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          account_id: string
          board_id: string
          nickname: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          account_id?: string
          board_id?: string
          nickname?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'board_member_labels_board_id_fkey'
            columns: ['board_id']
            isOneToOne: false
            referencedRelation: 'boards'
            referencedColumns: ['id']
          },
        ]
      }
      board_memberships: {
        Row: {
          account_id: string | null
          board_id: string
          created_at: string
          default_view: string
          end_reason: string | null
          ended_at: string | null
          ical_token: string
          id: string
          joined_at: string
          remind_unassigned: boolean
          role: string
          updated_at: string
        }
        Insert: {
          account_id?: string | null
          board_id: string
          created_at?: string
          default_view?: string
          end_reason?: string | null
          ended_at?: string | null
          ical_token?: string
          id?: string
          joined_at?: string
          remind_unassigned?: boolean
          role: string
          updated_at?: string
        }
        Update: {
          account_id?: string | null
          board_id?: string
          created_at?: string
          default_view?: string
          end_reason?: string | null
          ended_at?: string | null
          ical_token?: string
          id?: string
          joined_at?: string
          remind_unassigned?: boolean
          role?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'board_memberships_board_id_fkey'
            columns: ['board_id']
            isOneToOne: false
            referencedRelation: 'boards'
            referencedColumns: ['id']
          },
        ]
      }
      boards: {
        Row: {
          created_at: string
          id: string
          name: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      daily_agenda_deliveries: {
        Row: {
          account_id: string
          attempt_count: number
          claim_expires_at: string | null
          claim_token: string | null
          claimed_at: string | null
          created_at: string
          id: string
          last_status_code: number | null
          local_date: string
          next_attempt_at: string
          sent_at: string | null
          skip_reason: string | null
          skipped_at: string | null
          updated_at: string
          window_closes_at: string
          window_opens_at: string
        }
        Insert: {
          account_id: string
          attempt_count?: number
          claim_expires_at?: string | null
          claim_token?: string | null
          claimed_at?: string | null
          created_at?: string
          id?: string
          last_status_code?: number | null
          local_date: string
          next_attempt_at?: string
          sent_at?: string | null
          skip_reason?: string | null
          skipped_at?: string | null
          updated_at?: string
          window_closes_at: string
          window_opens_at: string
        }
        Update: {
          account_id?: string
          attempt_count?: number
          claim_expires_at?: string | null
          claim_token?: string | null
          claimed_at?: string | null
          created_at?: string
          id?: string
          last_status_code?: number | null
          local_date?: string
          next_attempt_at?: string
          sent_at?: string | null
          skip_reason?: string | null
          skipped_at?: string | null
          updated_at?: string
          window_closes_at?: string
          window_opens_at?: string
        }
        Relationships: []
      }
      feature_flags: {
        Row: {
          description: string
          enabled: boolean
          key: string
        }
        Insert: {
          description?: string
          enabled?: boolean
          key: string
        }
        Update: {
          description?: string
          enabled?: boolean
          key?: string
        }
        Relationships: []
      }
      labels: {
        Row: {
          board_id: string
          created_at: string
          dot_color: string
          id: string
          name: string
          position: number
          updated_at: string
        }
        Insert: {
          board_id: string
          created_at?: string
          dot_color: string
          id?: string
          name: string
          position: number
          updated_at?: string
        }
        Update: {
          board_id?: string
          created_at?: string
          dot_color?: string
          id?: string
          name?: string
          position?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'labels_board_id_fkey'
            columns: ['board_id']
            isOneToOne: false
            referencedRelation: 'boards'
            referencedColumns: ['id']
          },
        ]
      }
      push_subscriptions: {
        Row: {
          account_id: string
          auth_secret: string
          created_at: string
          device_label: string | null
          endpoint: string
          expiration_time: string | null
          id: string
          p256dh: string
          updated_at: string
        }
        Insert: {
          account_id: string
          auth_secret: string
          created_at?: string
          device_label?: string | null
          endpoint: string
          expiration_time?: string | null
          id?: string
          p256dh: string
          updated_at?: string
        }
        Update: {
          account_id?: string
          auth_secret?: string
          created_at?: string
          device_label?: string | null
          endpoint?: string
          expiration_time?: string | null
          id?: string
          p256dh?: string
          updated_at?: string
        }
        Relationships: []
      }
      reminder_deliveries: {
        Row: {
          account_id: string
          claim_expires_at: string | null
          claim_token: string | null
          claimed_at: string | null
          created_at: string
          delivered_at: string | null
          due_moment: string
          id: string
          suppressed_at: string | null
          suppression_reason: string | null
          task_id: string
          updated_at: string
          window_opens_at: string
        }
        Insert: {
          account_id: string
          claim_expires_at?: string | null
          claim_token?: string | null
          claimed_at?: string | null
          created_at?: string
          delivered_at?: string | null
          due_moment: string
          id?: string
          suppressed_at?: string | null
          suppression_reason?: string | null
          task_id: string
          updated_at?: string
          window_opens_at: string
        }
        Update: {
          account_id?: string
          claim_expires_at?: string | null
          claim_token?: string | null
          claimed_at?: string | null
          created_at?: string
          delivered_at?: string | null
          due_moment?: string
          id?: string
          suppressed_at?: string | null
          suppression_reason?: string | null
          task_id?: string
          updated_at?: string
          window_opens_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'reminder_deliveries_task_id_fkey'
            columns: ['task_id']
            isOneToOne: false
            referencedRelation: 'tasks'
            referencedColumns: ['id']
          },
        ]
      }
      reminder_delivery_targets: {
        Row: {
          attempt_count: number
          claim_expires_at: string | null
          claim_token: string | null
          claimed_at: string | null
          created_at: string
          delivered_at: string | null
          delivery_id: string
          endpoint_hash: string
          id: string
          last_error: string | null
          last_status_code: number | null
          next_attempt_at: string
          status: string
          subscription_id: string | null
          updated_at: string
        }
        Insert: {
          attempt_count?: number
          claim_expires_at?: string | null
          claim_token?: string | null
          claimed_at?: string | null
          created_at?: string
          delivered_at?: string | null
          delivery_id: string
          endpoint_hash: string
          id?: string
          last_error?: string | null
          last_status_code?: number | null
          next_attempt_at?: string
          status?: string
          subscription_id?: string | null
          updated_at?: string
        }
        Update: {
          attempt_count?: number
          claim_expires_at?: string | null
          claim_token?: string | null
          claimed_at?: string | null
          created_at?: string
          delivered_at?: string | null
          delivery_id?: string
          endpoint_hash?: string
          id?: string
          last_error?: string | null
          last_status_code?: number | null
          next_attempt_at?: string
          status?: string
          subscription_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'reminder_delivery_targets_delivery_id_fkey'
            columns: ['delivery_id']
            isOneToOne: false
            referencedRelation: 'reminder_deliveries'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'reminder_delivery_targets_subscription_id_fkey'
            columns: ['subscription_id']
            isOneToOne: false
            referencedRelation: 'push_subscriptions'
            referencedColumns: ['id']
          },
        ]
      }
      task_attachments: {
        Row: {
          board_id: string
          created_at: string
          filename: string
          id: string
          mime_type: string
          size_bytes: number
          storage_path: string
          task_id: string
          uploaded_by: string | null
        }
        Insert: {
          board_id: string
          created_at?: string
          filename: string
          id?: string
          mime_type: string
          size_bytes: number
          storage_path?: string
          task_id: string
          uploaded_by?: string | null
        }
        Update: {
          board_id?: string
          created_at?: string
          filename?: string
          id?: string
          mime_type?: string
          size_bytes?: number
          storage_path?: string
          task_id?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'task_attachments_task_same_board'
            columns: ['board_id', 'task_id']
            isOneToOne: false
            referencedRelation: 'tasks'
            referencedColumns: ['board_id', 'id']
          },
        ]
      }
      tasks: {
        Row: {
          archived_at: string | null
          assignee_account_id: string | null
          at_time: string | null
          author_id: string | null
          author_kind: string
          board_id: string
          checklist: Json
          color: string
          completed_at: string | null
          created_at: string
          day: string | null
          description: string
          id: string
          korder: number
          label_id: string | null
          last_editor_id: string | null
          order_index: number
          pinned: boolean
          recur_count: number | null
          recur_freq: string
          recur_interval: number
          recur_origin_day: string | null
          recur_parent_id: string | null
          recur_skip: Json
          recur_until: string | null
          recur_weekdays: number[]
          reopen_status: string
          revision: number
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          archived_at?: string | null
          assignee_account_id?: string | null
          at_time?: string | null
          author_id?: string | null
          author_kind?: string
          board_id: string
          checklist?: Json
          color?: string
          completed_at?: string | null
          created_at?: string
          day?: string | null
          description?: string
          id?: string
          korder?: number
          label_id?: string | null
          last_editor_id?: string | null
          order_index?: number
          pinned?: boolean
          recur_count?: number | null
          recur_freq?: string
          recur_interval?: number
          recur_origin_day?: string | null
          recur_parent_id?: string | null
          recur_skip?: Json
          recur_until?: string | null
          recur_weekdays?: number[]
          reopen_status?: string
          revision?: number
          status?: string
          title?: string
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          assignee_account_id?: string | null
          at_time?: string | null
          author_id?: string | null
          author_kind?: string
          board_id?: string
          checklist?: Json
          color?: string
          completed_at?: string | null
          created_at?: string
          day?: string | null
          description?: string
          id?: string
          korder?: number
          label_id?: string | null
          last_editor_id?: string | null
          order_index?: number
          pinned?: boolean
          recur_count?: number | null
          recur_freq?: string
          recur_interval?: number
          recur_origin_day?: string | null
          recur_parent_id?: string | null
          recur_skip?: Json
          recur_until?: string | null
          recur_weekdays?: number[]
          reopen_status?: string
          revision?: number
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'tasks_board_id_fkey'
            columns: ['board_id']
            isOneToOne: false
            referencedRelation: 'boards'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'tasks_label_same_board'
            columns: ['board_id', 'label_id']
            isOneToOne: false
            referencedRelation: 'labels'
            referencedColumns: ['board_id', 'id']
          },
          {
            foreignKeyName: 'tasks_recur_parent_same_board'
            columns: ['board_id', 'recur_parent_id']
            isOneToOne: false
            referencedRelation: 'tasks'
            referencedColumns: ['board_id', 'id']
          },
        ]
      }
      user_roles: {
        Row: {
          role: string
          user_id: string
        }
        Insert: {
          role: string
          user_id: string
        }
        Update: {
          role?: string
          user_id?: string
        }
        Relationships: []
      }
      user_settings: {
        Row: {
          daily_agenda_hour: number | null
          keyboard_shortcuts: boolean
          reminder_lead_minutes: number | null
          theme: string
          timezone: string | null
          updated_at: string
          user_id: string
          week_start: number
        }
        Insert: {
          daily_agenda_hour?: number | null
          keyboard_shortcuts?: boolean
          reminder_lead_minutes?: number | null
          theme?: string
          timezone?: string | null
          updated_at?: string
          user_id: string
          week_start?: number
        }
        Update: {
          daily_agenda_hour?: number | null
          keyboard_shortcuts?: boolean
          reminder_lead_minutes?: number | null
          theme?: string
          timezone?: string | null
          updated_at?: string
          user_id?: string
          week_start?: number
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_invitation: { Args: { p_token: string }; Returns: string }
      account_deletion_plan: {
        Args: { p_account_id: string }
        Returns: {
          board_id: string
          disposition: string
        }[]
      }
      admin_stats: { Args: never; Returns: Json }
      admin_users: {
        Args: {
          page_limit: number
          page_offset: number
          search?: string
          sort_desc?: boolean
          sort_key?: string
        }
        Returns: {
          created_at: string
          email: string
          has_mfa: boolean
          id: string
          is_admin: boolean
          last_sign_in_at: string
          owned_boards: number
          owned_tasks: number
          total_count: number
        }[]
      }
      apply_task_writes: {
        Args: {
          p_board_id: string
          p_deletions: Json
          p_expected: Json
          p_inserts: Json
          p_updates: Json
        }
        Returns: {
          archived_at: string | null
          assignee_account_id: string | null
          at_time: string | null
          author_id: string | null
          author_kind: string
          board_id: string
          checklist: Json
          color: string
          completed_at: string | null
          created_at: string
          day: string | null
          description: string
          id: string
          korder: number
          label_id: string | null
          last_editor_id: string | null
          order_index: number
          pinned: boolean
          recur_count: number | null
          recur_freq: string
          recur_interval: number
          recur_origin_day: string | null
          recur_parent_id: string | null
          recur_skip: Json
          recur_until: string | null
          recur_weekdays: number[]
          reopen_status: string
          revision: number
          status: string
          title: string
          updated_at: string
        }[]
        SetofOptions: {
          from: '*'
          to: 'tasks'
          isOneToOne: false
          isSetofReturn: true
        }
      }
      board_members: {
        Args: { p_board_id: string }
        Returns: {
          account_id: string
          display_name: string
          email: string
          joined_at: string
          membership_id: string
          nickname: string
          role: string
        }[]
      }
      caller_verified_email: { Args: never; Returns: string }
      cancel_attachment_upload: {
        Args: { p_account_id: string; p_attachment_id: string }
        Returns: undefined
      }
      change_member_role: {
        Args: { p_membership_id: string; p_role: string }
        Returns: undefined
      }
      collect_attachment_orphans: {
        Args: { p_grace_seconds: number; p_limit: number }
        Returns: string[]
      }
      create_board: { Args: { board_name: string }; Returns: string }
      create_invitation: {
        Args: { p_board_id: string; p_email: string; p_role: string }
        Returns: string
      }
      daily_agenda_candidate_rows: {
        Args: never
        Returns: {
          account_id: string
          agenda_hour: number
          board_id: string
          board_name: string
          email: string
          recur_freq: string
          recur_parent_id: string
          task_at_time: string
          task_day: string
          task_id: string
          task_order: number
          task_status: string
          task_title: string
          timezone: string
        }[]
      }
      decline_invitation: { Args: { p_token: string }; Returns: undefined }
      delete_board_as_owner: {
        Args: { p_account_id: string; p_board_id: string }
        Returns: boolean
      }
      expire_board_invitations: { Args: never; Returns: undefined }
      ical_feed: { Args: { p_token: string }; Returns: Json }
      insert_materialized_occurrences: {
        Args: { p_rows: Json }
        Returns: number
      }
      invitation_for_caller: {
        Args: { p_lock: boolean; p_token: string }
        Returns: {
          accepted_by: string | null
          board_id: string
          created_at: string
          expires_at: string
          id: string
          invited_by: string | null
          responded_at: string | null
          role: string
          status: string
          target_email: string | null
          token_hash: string
        }
        SetofOptions: {
          from: '*'
          to: 'board_invitations'
          isOneToOne: true
          isSetofReturn: false
        }
      }
      invitation_preview: {
        Args: { p_token: string }
        Returns: {
          board_name: string
          expires_at: string
          inviter_name: string
          role: string
        }[]
      }
      invitation_token_hash: { Args: { p_token: string }; Returns: string }
      is_current_board_owner: {
        Args: { p_account_id: string; p_board_id: string }
        Returns: boolean
      }
      leave_board: { Args: { p_board_id: string }; Returns: undefined }
      record_board_export: { Args: { p_board_id: string }; Returns: undefined }
      reminder_candidate_rows: {
        Args: never
        Returns: {
          account_id: string
          board_id: string
          lead_minutes: number
          recur_freq: string
          recur_parent_id: string
          task_at_time: string
          task_day: string
          task_id: string
          task_status: string
          task_title: string
          task_updated_at: string
          timezone: string
        }[]
      }
      remove_member: { Args: { p_membership_id: string }; Returns: undefined }
      reserve_attachment_upload: {
        Args: {
          p_account_id: string
          p_attachment_id: string
          p_board_id: string
          p_filename: string
          p_mime_type: string
          p_size_bytes: number
          p_task_id: string
        }
        Returns: {
          board_id: string
          created_at: string
          filename: string
          id: string
          mime_type: string
          size_bytes: number
          storage_path: string
          task_id: string
          uploaded_by: string | null
        }
        SetofOptions: {
          from: '*'
          to: 'task_attachments'
          isOneToOne: true
          isSetofReturn: false
        }
      }
      revoke_invitation: {
        Args: { p_invitation_id: string }
        Returns: undefined
      }
      rotate_ical_token: { Args: { p_board_id: string }; Returns: string }
      series_materialization_state: { Args: { p_from: string }; Returns: Json }
      set_member_label: {
        Args: { p_membership_id: string; p_nickname: string }
        Returns: undefined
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

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const
