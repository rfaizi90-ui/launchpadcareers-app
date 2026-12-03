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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      ai_usage: {
        Row: {
          created_at: string
          id: string
          kind: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          user_id?: string
        }
        Relationships: []
      }
      bookings: {
        Row: {
          amount_cents: number
          booking_status: string
          buyer_id: string
          calendly_booking_completed: boolean
          created_at: string | null
          id: string
          payment_status: string
          provider_id: string
          review_email_sent_at: string | null
          scheduled_at: string | null
          service_id: string
          stripe_checkout_session_id: string | null
          stripe_payment_intent: string | null
        }
        ComputedFields: never
        Insert: {
          amount_cents?: number
          booking_status?: string
          buyer_id: string
          calendly_booking_completed?: boolean
          created_at?: string | null
          id?: string
          payment_status?: string
          provider_id: string
          review_email_sent_at?: string | null
          scheduled_at?: string | null
          service_id: string
          stripe_checkout_session_id?: string | null
          stripe_payment_intent?: string | null
        }
        Update: {
          amount_cents?: number
          booking_status?: string
          buyer_id?: string
          calendly_booking_completed?: boolean
          created_at?: string | null
          id?: string
          payment_status?: string
          provider_id?: string
          review_email_sent_at?: string | null
          scheduled_at?: string | null
          service_id?: string
          stripe_checkout_session_id?: string | null
          stripe_payment_intent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bookings_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      digest_log: {
        Row: {
          id: string
          job_ids: string[] | null
          sent_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          job_ids?: string[] | null
          sent_at?: string | null
          user_id: string
        }
        Update: {
          id?: string
          job_ids?: string[] | null
          sent_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "digest_log_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token_hash: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          token_hash: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token_hash?: string
          used_at?: string | null
        }
        Relationships: []
      }
      guest_ai_usage: {
        Row: {
          created_at: string
          id: number
          ip_hash: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: never
          ip_hash: string
        }
        Update: {
          created_at?: string
          id?: never
          ip_hash?: string
        }
        Relationships: []
      }
      job_alerts: {
        Row: {
          created_at: string
          filters: NonNullable<Json>
          frequency: string
          id: string
          name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          filters?: NonNullable<Json>
          frequency?: string
          id?: string
          name: string
          user_id: string
        }
        Update: {
          created_at?: string
          filters?: NonNullable<Json>
          frequency?: string
          id?: string
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      job_scores: {
        Row: {
          created_at: string | null
          job_id: string
          reason: string | null
          score: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          job_id: string
          reason?: string | null
          score?: number | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          job_id?: string
          reason?: string | null
          score?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_scores_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_scores_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      jobs: {
        Row: {
          company: string | null
          description: string | null
          external_id: string | null
          fetched_at: string | null
          id: string
          is_remote: boolean | null
          location: string | null
          posted_at: string | null
          salary_max: number | null
          salary_min: number | null
          source: string | null
          title: string | null
          url: string | null
        }
        ComputedFields: never
        Insert: {
          company?: string | null
          description?: string | null
          external_id?: string | null
          fetched_at?: string | null
          id?: string
          is_remote?: boolean | null
          location?: string | null
          posted_at?: string | null
          salary_max?: number | null
          salary_min?: number | null
          source?: string | null
          title?: string | null
          url?: string | null
        }
        Update: {
          company?: string | null
          description?: string | null
          external_id?: string | null
          fetched_at?: string | null
          id?: string
          is_remote?: boolean | null
          location?: string | null
          posted_at?: string | null
          salary_max?: number | null
          salary_min?: number | null
          source?: string | null
          title?: string | null
          url?: string | null
        }
        Relationships: []
      }
      milestones: {
        Row: {
          action: string | null
          created_at: string | null
          id: string
          result: string | null
          situation: string | null
          skills_demonstrated: string[] | null
          title: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action?: string | null
          created_at?: string | null
          id?: string
          result?: string | null
          situation?: string | null
          skills_demonstrated?: string[] | null
          title?: string | null
          user_id: string
        }
        Update: {
          action?: string | null
          created_at?: string | null
          id?: string
          result?: string | null
          situation?: string | null
          skills_demonstrated?: string[] | null
          title?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "milestones_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          company: string | null
          created_at: string | null
          currency: string | null
          current_position: string | null
          digest_enabled: boolean | null
          digest_frequency: string
          experience_years: number | null
          full_name: string | null
          id: string
          industries: string[] | null
          linkedin_url: string | null
          location_preference: string | null
          onboarded: boolean | null
          remote_preference: string | null
          salary_max: number | null
          salary_min: number | null
          seniority: string | null
          skills: string[] | null
          subscription_tier: string | null
          target_titles: string[] | null
          updated_at: string | null
          username: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          company?: string | null
          created_at?: string | null
          currency?: string | null
          current_position?: string | null
          digest_enabled?: boolean | null
          digest_frequency?: string
          experience_years?: number | null
          full_name?: string | null
          id: string
          industries?: string[] | null
          linkedin_url?: string | null
          location_preference?: string | null
          onboarded?: boolean | null
          remote_preference?: string | null
          salary_max?: number | null
          salary_min?: number | null
          seniority?: string | null
          skills?: string[] | null
          subscription_tier?: string | null
          target_titles?: string[] | null
          updated_at?: string | null
          username?: string | null
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          company?: string | null
          created_at?: string | null
          currency?: string | null
          current_position?: string | null
          digest_enabled?: boolean | null
          digest_frequency?: string
          experience_years?: number | null
          full_name?: string | null
          id?: string
          industries?: string[] | null
          linkedin_url?: string | null
          location_preference?: string | null
          onboarded?: boolean | null
          remote_preference?: string | null
          salary_max?: number | null
          salary_min?: number | null
          seniority?: string | null
          skills?: string[] | null
          subscription_tier?: string | null
          target_titles?: string[] | null
          updated_at?: string | null
          username?: string | null
        }
        Relationships: []
      }
      providers: {
        Row: {
          calendly_url: string | null
          created_at: string | null
          expertise: string[] | null
          headline: string | null
          id: string
          onboarding_complete: boolean | null
          stripe_account_id: string | null
          updated_at: string | null
          user_id: string
          years_experience: number | null
        }
        ComputedFields: never
        Insert: {
          calendly_url?: string | null
          created_at?: string | null
          expertise?: string[] | null
          headline?: string | null
          id?: string
          onboarding_complete?: boolean | null
          stripe_account_id?: string | null
          updated_at?: string | null
          user_id: string
          years_experience?: number | null
        }
        Update: {
          calendly_url?: string | null
          created_at?: string | null
          expertise?: string[] | null
          headline?: string | null
          id?: string
          onboarding_complete?: boolean | null
          stripe_account_id?: string | null
          updated_at?: string | null
          user_id?: string
          years_experience?: number | null
        }
        Relationships: []
      }
      referral_listings: {
        Row: {
          company_name: string
          company_website: string | null
          connection_type: string
          created_at: string
          currency: string
          description: string
          eligible_roles: string[]
          fee_amount: number
          id: string
          is_active: boolean
          requirements: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          company_name: string
          company_website?: string | null
          connection_type?: string
          created_at?: string
          currency?: string
          description: string
          eligible_roles?: string[]
          fee_amount?: number
          id?: string
          is_active?: boolean
          requirements?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          company_name?: string
          company_website?: string | null
          connection_type?: string
          created_at?: string
          currency?: string
          description?: string
          eligible_roles?: string[]
          fee_amount?: number
          id?: string
          is_active?: boolean
          requirements?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      referral_requests: {
        Row: {
          additional_context: string | null
          created_at: string
          id: string
          job_posting_url: string | null
          listing_id: string
          message: string
          referrer_id: string
          requester_id: string
          status: string
          target_job_title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          additional_context?: string | null
          created_at?: string
          id?: string
          job_posting_url?: string | null
          listing_id: string
          message: string
          referrer_id: string
          requester_id: string
          status?: string
          target_job_title: string
          updated_at?: string
        }
        Update: {
          additional_context?: string | null
          created_at?: string
          id?: string
          job_posting_url?: string | null
          listing_id?: string
          message?: string
          referrer_id?: string
          requester_id?: string
          status?: string
          target_job_title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "referral_requests_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "referral_listings"
            referencedColumns: ["id"]
          },
        ]
      }
      resumes: {
        Row: {
          company_name: string | null
          content: string | null
          created_at: string | null
          id: string
          is_base: boolean | null
          job_title: string | null
          label: string | null
          resume_type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          company_name?: string | null
          content?: string | null
          created_at?: string | null
          id?: string
          is_base?: boolean | null
          job_title?: string | null
          label?: string | null
          resume_type?: string
          user_id: string
        }
        Update: {
          company_name?: string | null
          content?: string | null
          created_at?: string | null
          id?: string
          is_base?: boolean | null
          job_title?: string | null
          label?: string | null
          resume_type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "resumes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          booking_id: string
          created_at: string | null
          id: string
          provider_id: string
          rating: number
          review_text: string | null
          reviewer_id: string
        }
        ComputedFields: never
        Insert: {
          booking_id: string
          created_at?: string | null
          id?: string
          provider_id: string
          rating: number
          review_text?: string | null
          reviewer_id: string
        }
        Update: {
          booking_id?: string
          created_at?: string | null
          id?: string
          provider_id?: string
          rating?: number
          review_text?: string | null
          reviewer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_jobs: {
        Row: {
          job_id: string
          saved_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          job_id: string
          saved_at?: string | null
          user_id: string
        }
        Update: {
          job_id?: string
          saved_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_jobs_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "saved_jobs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      services: {
        Row: {
          category: string
          created_at: string | null
          delivery_format: string
          description: string | null
          duration_minutes: number
          id: string
          price_cents: number
          provider_id: string
          short_description: string | null
          status: string
          tags: string[] | null
          title: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string | null
          delivery_format?: string
          description?: string | null
          duration_minutes?: number
          id?: string
          price_cents?: number
          provider_id: string
          short_description?: string | null
          status?: string
          tags?: string[] | null
          title: string
          updated_at?: string | null
        }
        Update: {
          category?: string
          created_at?: string | null
          delivery_format?: string
          description?: string | null
          duration_minutes?: number
          id?: string
          price_cents?: number
          provider_id?: string
          short_description?: string | null
          status?: string
          tags?: string[] | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "services_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          cancel_at_period_end: boolean | null
          created_at: string | null
          current_period_end: string | null
          current_period_start: string | null
          environment: string
          id: string
          price_id: string
          product_id: string
          status: string
          stripe_customer_id: string
          stripe_subscription_id: string
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cancel_at_period_end?: boolean | null
          created_at?: string | null
          current_period_end?: string | null
          current_period_start?: string | null
          environment?: string
          id?: string
          price_id: string
          product_id: string
          status?: string
          stripe_customer_id: string
          stripe_subscription_id: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          cancel_at_period_end?: boolean | null
          created_at?: string | null
          current_period_end?: string | null
          current_period_start?: string | null
          environment?: string
          id?: string
          price_id?: string
          product_id?: string
          status?: string
          stripe_customer_id?: string
          stripe_subscription_id?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      delete_email: {
        Args: { message_id: number; queue_name: string }
        Returns: boolean
      }
      email_queue_dispatch: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      enqueue_email: {
        Args: { payload: Json; queue_name: string }
        Returns: number
      }
      get_public_profiles: {
        Args: { _ids: string[] }
        Returns: {
          avatar_url: string
          bio: string
          company: string
          created_at: string
          current_position: string
          full_name: string
          id: string
          linkedin_url: string
        }[]
      }
      has_active_subscription: {
        Args: { check_env?: string; user_uuid: string }
        Returns: boolean
      }
      move_to_dlq: {
        Args: {
          dlq_name: string
          message_id: number
          payload: Json
          source_queue: string
        }
        Returns: number
      }
      read_email_batch: {
        Args: { batch_size: number; queue_name: string; vt: number }
        Returns: {
          message: Json
          msg_id: number
          read_ct: number
        }[]
      }
    }
    Enums: {
      app_role: "admin" | "user" | "qa"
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
    Enums: {
      app_role: ["admin", "user", "qa"],
    },
  },
} as const
