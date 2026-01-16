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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      analysis: {
        Row: {
          analyst_name: string
          analyst_user_id: string
          created_at: string | null
          evidence_id: string
          id: string
          report_hash: string
          report_pointer: string
          summary: string
          tools_used: string
        }
        Insert: {
          analyst_name: string
          analyst_user_id: string
          created_at?: string | null
          evidence_id: string
          id?: string
          report_hash: string
          report_pointer: string
          summary: string
          tools_used: string
        }
        Update: {
          analyst_name?: string
          analyst_user_id?: string
          created_at?: string | null
          evidence_id?: string
          id?: string
          report_hash?: string
          report_pointer?: string
          summary?: string
          tools_used?: string
        }
        Relationships: [
          {
            foreignKeyName: "analysis_evidence_id_fkey"
            columns: ["evidence_id"]
            isOneToOne: false
            referencedRelation: "evidence"
            referencedColumns: ["id"]
          },
        ]
      }
      cases: {
        Row: {
          case_number: string
          created_at: string | null
          created_by: string
          description: string | null
          id: string
          title: string
          updated_at: string | null
        }
        Insert: {
          case_number: string
          created_at?: string | null
          created_by: string
          description?: string | null
          id?: string
          title: string
          updated_at?: string | null
        }
        Update: {
          case_number?: string
          created_at?: string | null
          created_by?: string
          description?: string | null
          id?: string
          title?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      coc_events: {
        Row: {
          actor_name: string
          actor_user_id: string
          blockchain_block_number: number | null
          blockchain_tx_hash: string | null
          event_type: Database["public"]["Enums"]["coc_event_type"]
          evidence_id: string
          from_user_id: string | null
          from_user_name: string | null
          id: string
          notes: string | null
          occurred_at: string | null
          reason: string | null
          to_user_id: string | null
          to_user_name: string | null
        }
        Insert: {
          actor_name: string
          actor_user_id: string
          blockchain_block_number?: number | null
          blockchain_tx_hash?: string | null
          event_type: Database["public"]["Enums"]["coc_event_type"]
          evidence_id: string
          from_user_id?: string | null
          from_user_name?: string | null
          id?: string
          notes?: string | null
          occurred_at?: string | null
          reason?: string | null
          to_user_id?: string | null
          to_user_name?: string | null
        }
        Update: {
          actor_name?: string
          actor_user_id?: string
          blockchain_block_number?: number | null
          blockchain_tx_hash?: string | null
          event_type?: Database["public"]["Enums"]["coc_event_type"]
          evidence_id?: string
          from_user_id?: string | null
          from_user_name?: string | null
          id?: string
          notes?: string | null
          occurred_at?: string | null
          reason?: string | null
          to_user_id?: string | null
          to_user_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "coc_events_evidence_id_fkey"
            columns: ["evidence_id"]
            isOneToOne: false
            referencedRelation: "evidence"
            referencedColumns: ["id"]
          },
        ]
      }
      evidence: {
        Row: {
          case_id: string
          collected_at: string
          collected_by: string
          created_at: string | null
          current_custodian_id: string | null
          description: string
          evidence_number: string
          evidence_type: Database["public"]["Enums"]["evidence_type"]
          file_hash: string
          file_pointer: string
          file_size: number
          id: string
          location: string | null
          mime_type: string
          source_method: string
          status: Database["public"]["Enums"]["evidence_status"] | null
          updated_at: string | null
          uploader_id: string
        }
        Insert: {
          case_id: string
          collected_at: string
          collected_by: string
          created_at?: string | null
          current_custodian_id?: string | null
          description: string
          evidence_number: string
          evidence_type: Database["public"]["Enums"]["evidence_type"]
          file_hash: string
          file_pointer: string
          file_size: number
          id?: string
          location?: string | null
          mime_type: string
          source_method: string
          status?: Database["public"]["Enums"]["evidence_status"] | null
          updated_at?: string | null
          uploader_id: string
        }
        Update: {
          case_id?: string
          collected_at?: string
          collected_by?: string
          created_at?: string | null
          current_custodian_id?: string | null
          description?: string
          evidence_number?: string
          evidence_type?: Database["public"]["Enums"]["evidence_type"]
          file_hash?: string
          file_pointer?: string
          file_size?: number
          id?: string
          location?: string | null
          mime_type?: string
          source_method?: string
          status?: Database["public"]["Enums"]["evidence_status"] | null
          updated_at?: string | null
          uploader_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "evidence_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          agency_id: string | null
          created_at: string | null
          email: string
          id: string
          is_active: boolean | null
          name: string
          updated_at: string | null
        }
        Insert: {
          agency_id?: string | null
          created_at?: string | null
          email: string
          id: string
          is_active?: boolean | null
          name: string
          updated_at?: string | null
        }
        Update: {
          agency_id?: string | null
          created_at?: string | null
          email?: string
          id?: string
          is_active?: boolean | null
          name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      user_public_info: {
        Row: {
          id: string | null
          name: string | null
        }
        Insert: {
          id?: string | null
          name?: string | null
        }
        Update: {
          id?: string | null
          name?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role:
        | "ADMIN"
        | "UPLOADER"
        | "CUSTODIAN"
        | "INVESTIGATOR"
        | "FORENSIC"
        | "PROSECUTOR"
        | "AUDITOR"
      coc_event_type:
        | "EVIDENCE_REGISTERED"
        | "CUSTODY_ACCEPTED"
        | "CUSTODY_TRANSFER_REQUESTED"
        | "CUSTODY_TRANSFERRED"
        | "ANALYSIS_UPLOADED"
        | "ACCESS_LOGGED"
      evidence_status:
        | "PENDING_ACCEPTANCE"
        | "IN_STORAGE"
        | "IN_TRANSFER"
        | "WITH_LAB"
        | "PRESENTED"
      evidence_type: "VIDEO" | "IMAGE" | "AUDIO" | "DOCUMENT" | "OTHER"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      app_role: [
        "ADMIN",
        "UPLOADER",
        "CUSTODIAN",
        "INVESTIGATOR",
        "FORENSIC",
        "PROSECUTOR",
        "AUDITOR",
      ],
      coc_event_type: [
        "EVIDENCE_REGISTERED",
        "CUSTODY_ACCEPTED",
        "CUSTODY_TRANSFER_REQUESTED",
        "CUSTODY_TRANSFERRED",
        "ANALYSIS_UPLOADED",
        "ACCESS_LOGGED",
      ],
      evidence_status: [
        "PENDING_ACCEPTANCE",
        "IN_STORAGE",
        "IN_TRANSFER",
        "WITH_LAB",
        "PRESENTED",
      ],
      evidence_type: ["VIDEO", "IMAGE", "AUDIO", "DOCUMENT", "OTHER"],
    },
  },
} as const
