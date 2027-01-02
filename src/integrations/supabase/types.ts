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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      agent_applications: {
        Row: {
          agent_code: string | null
          city: string
          created_at: string
          experience: string
          full_name: string
          id: string
          phone: string
          reviewed_at: string | null
          role_wanted: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          agent_code?: string | null
          city: string
          created_at?: string
          experience?: string
          full_name: string
          id?: string
          phone: string
          reviewed_at?: string | null
          role_wanted?: string
          status?: string
          user_id?: string
        }
        Update: {
          agent_code?: string | null
          city?: string
          created_at?: string
          experience?: string
          full_name?: string
          id?: string
          phone?: string
          reviewed_at?: string | null
          role_wanted?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      boarding_records: {
        Row: {
          boarded_at: string | null
          boarding_status: string
          checked_in_at: string | null
          checkin_status: string
          flight_segment_id: string
          id: string
          passenger_id: string
          seat_no: string | null
          special_request: string
          trip_id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          boarded_at?: string | null
          boarding_status?: string
          checked_in_at?: string | null
          checkin_status?: string
          flight_segment_id: string
          id?: string
          passenger_id: string
          seat_no?: string | null
          special_request?: string
          trip_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          boarded_at?: string | null
          boarding_status?: string
          checked_in_at?: string | null
          checkin_status?: string
          flight_segment_id?: string
          id?: string
          passenger_id?: string
          seat_no?: string | null
          special_request?: string
          trip_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "boarding_records_flight_segment_id_fkey"
            columns: ["flight_segment_id"]
            isOneToOne: false
            referencedRelation: "flight_segments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "boarding_records_flight_segment_id_trip_id_fkey"
            columns: ["flight_segment_id", "trip_id"]
            isOneToOne: false
            referencedRelation: "flight_segments"
            referencedColumns: ["id", "trip_id"]
          },
          {
            foreignKeyName: "boarding_records_passenger_id_trip_id_fkey"
            columns: ["passenger_id", "trip_id"]
            isOneToOne: false
            referencedRelation: "trip_passengers"
            referencedColumns: ["id", "trip_id"]
          },
          {
            foreignKeyName: "boarding_records_trip_id_fkey"
            columns: ["trip_id"]
            isOneToOne: false
            referencedRelation: "trips"
            referencedColumns: ["id"]
          },
        ]
      }
      bookings: {
        Row: {
          agent_id: string | null
          contact_name: string
          contact_phone: string
          created_at: string
          id: string
          note: string
          package_id: string
          pax: number
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          agent_id?: string | null
          contact_name: string
          contact_phone: string
          created_at?: string
          id?: string
          note?: string
          package_id: string
          pax?: number
          status?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          agent_id?: string | null
          contact_name?: string
          contact_phone?: string
          created_at?: string
          id?: string
          note?: string
          package_id?: string
          pax?: number
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookings_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
        ]
      }
      flight_segments: {
        Row: {
          airline: string
          arrival_at: string | null
          created_at: string
          departure_at: string
          destination: string
          direction: string
          flight_number: string
          gate: string | null
          id: string
          origin: string
          trip_id: string
        }
        ComputedFields: never
        Insert: {
          airline?: string
          arrival_at?: string | null
          created_at?: string
          departure_at: string
          destination: string
          direction: string
          flight_number?: string
          gate?: string | null
          id?: string
          origin: string
          trip_id: string
        }
        Update: {
          airline?: string
          arrival_at?: string | null
          created_at?: string
          departure_at?: string
          destination?: string
          direction?: string
          flight_number?: string
          gate?: string | null
          id?: string
          origin?: string
          trip_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "flight_segments_trip_id_fkey"
            columns: ["trip_id"]
            isOneToOne: false
            referencedRelation: "trips"
            referencedColumns: ["id"]
          },
        ]
      }
      location_shares: {
        Row: {
          consented_at: string
          id: string
          passenger_id: string
          revoked_at: string | null
          trip_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          consented_at?: string
          id?: string
          passenger_id: string
          revoked_at?: string | null
          trip_id: string
          user_id: string
        }
        Update: {
          consented_at?: string
          id?: string
          passenger_id?: string
          revoked_at?: string | null
          trip_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "location_shares_passenger_id_trip_id_fkey"
            columns: ["passenger_id", "trip_id"]
            isOneToOne: false
            referencedRelation: "trip_passengers"
            referencedColumns: ["id", "trip_id"]
          },
          {
            foreignKeyName: "location_shares_trip_id_fkey"
            columns: ["trip_id"]
            isOneToOne: false
            referencedRelation: "trips"
            referencedColumns: ["id"]
          },
        ]
      }
      location_updates: {
        Row: {
          accuracy_m: number | null
          latitude: number
          longitude: number
          passenger_id: string
          trip_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          accuracy_m?: number | null
          latitude: number
          longitude: number
          passenger_id: string
          trip_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          accuracy_m?: number | null
          latitude?: number
          longitude?: number
          passenger_id?: string
          trip_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "location_updates_passenger_id_trip_id_fkey"
            columns: ["passenger_id", "trip_id"]
            isOneToOne: false
            referencedRelation: "trip_passengers"
            referencedColumns: ["id", "trip_id"]
          },
          {
            foreignKeyName: "location_updates_trip_id_fkey"
            columns: ["trip_id"]
            isOneToOne: false
            referencedRelation: "trips"
            referencedColumns: ["id"]
          },
        ]
      }
      luggage_items: {
        Row: {
          created_at: string
          description: string
          id: string
          loaded_at: string | null
          notes: string
          passenger_id: string
          received_at: string | null
          scanned_by: string | null
          status: string
          tag_code: string
          trip_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          id?: string
          loaded_at?: string | null
          notes?: string
          passenger_id: string
          received_at?: string | null
          scanned_by?: string | null
          status?: string
          tag_code: string
          trip_id: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          loaded_at?: string | null
          notes?: string
          passenger_id?: string
          received_at?: string | null
          scanned_by?: string | null
          status?: string
          tag_code?: string
          trip_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "luggage_items_passenger_id_trip_id_fkey"
            columns: ["passenger_id", "trip_id"]
            isOneToOne: false
            referencedRelation: "trip_passengers"
            referencedColumns: ["id", "trip_id"]
          },
          {
            foreignKeyName: "luggage_items_trip_id_fkey"
            columns: ["trip_id"]
            isOneToOne: false
            referencedRelation: "trips"
            referencedColumns: ["id"]
          },
        ]
      }
      meeting_points: {
        Row: {
          created_at: string
          created_by: string
          description: string
          id: string
          is_active: boolean
          latitude: number
          longitude: number
          name: string
          radius_m: number
          trip_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          description?: string
          id?: string
          is_active?: boolean
          latitude: number
          longitude: number
          name: string
          radius_m?: number
          trip_id: string
        }
        Update: {
          created_at?: string
          created_by?: string
          description?: string
          id?: string
          is_active?: boolean
          latitude?: number
          longitude?: number
          name?: string
          radius_m?: number
          trip_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meeting_points_trip_id_fkey"
            columns: ["trip_id"]
            isOneToOne: false
            referencedRelation: "trips"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          id: string
          read_at: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          id?: string
          read_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          read_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      package_commissions: {
        Row: {
          commission_idr: number
          package_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          commission_idr?: number
          package_id: string
          updated_at?: string
        }
        Update: {
          commission_idr?: number
          package_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "package_commissions_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: true
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
        ]
      }
      packages: {
        Row: {
          airline: string
          created_at: string
          departure_date: string
          duration_days: number
          highlights: string[]
          hotel_madinah: string
          hotel_makkah: string
          id: string
          is_active: boolean
          name: string
          price_idr: number
          seats_left: number
          summary: string
          tier: string
        }
        ComputedFields: never
        Insert: {
          airline?: string
          created_at?: string
          departure_date: string
          duration_days: number
          highlights?: string[]
          hotel_madinah?: string
          hotel_makkah?: string
          id?: string
          is_active?: boolean
          name: string
          price_idr: number
          seats_left?: number
          summary?: string
          tier?: string
        }
        Update: {
          airline?: string
          created_at?: string
          departure_date?: string
          duration_days?: number
          highlights?: string[]
          hotel_madinah?: string
          hotel_makkah?: string
          id?: string
          is_active?: boolean
          name?: string
          price_idr?: number
          seats_left?: number
          summary?: string
          tier?: string
        }
        Relationships: []
      }
      passenger_checklist_items: {
        Row: {
          category: string
          checked_at: string | null
          checked_by: string | null
          id: string
          item_key: string
          label: string
          notes: string
          passenger_id: string
          status: string
          trip_id: string
        }
        ComputedFields: never
        Insert: {
          category: string
          checked_at?: string | null
          checked_by?: string | null
          id?: string
          item_key: string
          label: string
          notes?: string
          passenger_id: string
          status?: string
          trip_id: string
        }
        Update: {
          category?: string
          checked_at?: string | null
          checked_by?: string | null
          id?: string
          item_key?: string
          label?: string
          notes?: string
          passenger_id?: string
          status?: string
          trip_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "passenger_checklist_items_passenger_id_trip_id_fkey"
            columns: ["passenger_id", "trip_id"]
            isOneToOne: false
            referencedRelation: "trip_passengers"
            referencedColumns: ["id", "trip_id"]
          },
          {
            foreignKeyName: "passenger_checklist_items_trip_id_fkey"
            columns: ["trip_id"]
            isOneToOne: false
            referencedRelation: "trips"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          city: string | null
          created_at: string
          full_name: string | null
          id: string
          phone: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          city?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          phone?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          city?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          phone?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      trip_passengers: {
        Row: {
          booking_id: string | null
          created_at: string
          full_name: string
          group_code: string
          id: string
          passenger_no: number | null
          phone: string | null
          seat_no: string | null
          trip_id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          booking_id?: string | null
          created_at?: string
          full_name: string
          group_code?: string
          id?: string
          passenger_no?: number | null
          phone?: string | null
          seat_no?: string | null
          trip_id: string
          user_id?: string | null
        }
        Update: {
          booking_id?: string | null
          created_at?: string
          full_name?: string
          group_code?: string
          id?: string
          passenger_no?: number | null
          phone?: string | null
          seat_no?: string | null
          trip_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "trip_passengers_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trip_passengers_trip_id_fkey"
            columns: ["trip_id"]
            isOneToOne: false
            referencedRelation: "trips"
            referencedColumns: ["id"]
          },
        ]
      }
      trip_staff_assignments: {
        Row: {
          assigned_by: string
          created_at: string
          id: string
          role: string
          trip_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_by: string
          created_at?: string
          id?: string
          role: string
          trip_id: string
          user_id: string
        }
        Update: {
          assigned_by?: string
          created_at?: string
          id?: string
          role?: string
          trip_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trip_staff_assignments_trip_id_fkey"
            columns: ["trip_id"]
            isOneToOne: false
            referencedRelation: "trips"
            referencedColumns: ["id"]
          },
        ]
      }
      trips: {
        Row: {
          created_at: string
          created_by: string
          departure_date: string
          id: string
          name: string
          package_id: string | null
          return_date: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          departure_date: string
          id?: string
          name: string
          package_id?: string | null
          return_date?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          departure_date?: string
          id?: string
          name?: string
          package_id?: string | null
          return_date?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "trips_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
        ]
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
      agent_booking_summary: {
        Args: Record<PropertyKey, never>
        Returns: {
          bookings: number
          commission_idr: number
          month: string
          pax: number
          status: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_team: { Args: { _user_id: string }; Returns: boolean }
    }
    Enums: {
      app_role:
        | "admin"
        | "staff"
        | "agent"
        | "tour_leader"
        | "muthowif"
        | "jamaah"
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
      app_role: [
        "admin",
        "staff",
        "agent",
        "tour_leader",
        "muthowif",
        "jamaah",
      ],
    },
  },
} as const
