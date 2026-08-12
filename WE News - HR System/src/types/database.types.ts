// Hand-written to match supabase/migrations/*.sql. Once the project is
// linked, regenerate with `npm run db:types` and this file becomes
// authoritative from Supabase's schema introspection instead.

export type UserRole = "admin" | "employee";
export type AttendanceMethod = "auto" | "manual";
export type AttendanceStatus = "present" | "incomplete" | "late" | "absent" | "on_leave";
export type LeaveType = "paid" | "unpaid" | "sick" | "casual";
export type RequestStatus = "pending" | "approved" | "rejected";

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string;
          photo_url: string | null;
          role: UserRole;
          designation: string | null;
          department: string | null;
          office_location_id: string | null;
          active_device_id: string | null;
          device_info: Record<string, unknown> | null;
          device_approved: boolean;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["profiles"]["Row"]> & { id: string; email: string };
        Update: Partial<Database["public"]["Tables"]["profiles"]["Row"]>;
      };
      office_locations: {
        Row: {
          id: string;
          name: string;
          address: string | null;
          latitude: number;
          longitude: number;
          radius_meters: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["office_locations"]["Row"]> & {
          name: string;
          latitude: number;
          longitude: number;
        };
        Update: Partial<Database["public"]["Tables"]["office_locations"]["Row"]>;
      };
      shifts: {
        Row: {
          id: string;
          user_id: string | null;
          department: string | null;
          name: string;
          start_time: string;
          end_time: string;
          work_days: number[];
          required_hours: number;
          grace_minutes: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["shifts"]["Row"]>;
        Update: Partial<Database["public"]["Tables"]["shifts"]["Row"]>;
      };
      attendance_logs: {
        Row: {
          id: string;
          user_id: string;
          shift_id: string | null;
          office_location_id: string | null;
          check_in_time: string | null;
          check_in_lat: number | null;
          check_in_lng: number | null;
          check_in_distance_m: number | null;
          check_out_time: string | null;
          check_out_lat: number | null;
          check_out_lng: number | null;
          check_out_distance_m: number | null;
          method: AttendanceMethod;
          status: AttendanceStatus;
          total_hours: number | null;
          overtime_hours: number;
          under_hours: number;
          work_date: string;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["attendance_logs"]["Row"]> & { user_id: string };
        Update: Partial<Database["public"]["Tables"]["attendance_logs"]["Row"]>;
      };
      leave_requests: {
        Row: {
          id: string;
          user_id: string;
          leave_type: LeaveType;
          start_date: string;
          end_date: string;
          reason: string;
          status: RequestStatus;
          reviewed_by: string | null;
          reviewed_at: string | null;
          review_note: string | null;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["leave_requests"]["Row"]> & {
          user_id: string;
          leave_type: LeaveType;
          start_date: string;
          end_date: string;
          reason: string;
        };
        Update: Partial<Database["public"]["Tables"]["leave_requests"]["Row"]>;
      };
      manual_check_requests: {
        Row: {
          id: string;
          user_id: string;
          attendance_log_id: string | null;
          work_date: string;
          requested_in: string | null;
          requested_out: string | null;
          reason: string;
          status: RequestStatus;
          reviewed_by: string | null;
          reviewed_at: string | null;
          review_note: string | null;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["manual_check_requests"]["Row"]> & {
          user_id: string;
          work_date: string;
          reason: string;
        };
        Update: Partial<Database["public"]["Tables"]["manual_check_requests"]["Row"]>;
      };
      device_bind_requests: {
        Row: {
          id: string;
          user_id: string;
          new_device_id: string;
          previous_device_id: string | null;
          device_info: Record<string, unknown> | null;
          status: RequestStatus;
          reviewed_by: string | null;
          reviewed_at: string | null;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["device_bind_requests"]["Row"]> & {
          user_id: string;
          new_device_id: string;
        };
        Update: Partial<Database["public"]["Tables"]["device_bind_requests"]["Row"]>;
      };
      live_locations: {
        Row: {
          user_id: string;
          latitude: number;
          longitude: number;
          accuracy_m: number | null;
          is_within_geofence: boolean;
          distance_m: number | null;
          recorded_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["live_locations"]["Row"]> & {
          user_id: string;
          latitude: number;
          longitude: number;
        };
        Update: Partial<Database["public"]["Tables"]["live_locations"]["Row"]>;
      };
    };
    Functions: {
      rpc_check_in: {
        Args: { p_latitude: number; p_longitude: number; p_method?: AttendanceMethod };
        Returns: Database["public"]["Tables"]["attendance_logs"]["Row"];
      };
      rpc_check_out: {
        Args: { p_latitude: number; p_longitude: number; p_method?: AttendanceMethod };
        Returns: Database["public"]["Tables"]["attendance_logs"]["Row"];
      };
      rpc_verify_device: {
        Args: { p_device_id: string; p_device_info?: Record<string, unknown> };
        Returns: { status: "approved" | "pending_approval"; first_bind?: boolean; request_id?: string };
      };
      rpc_review_device_bind: {
        Args: { p_request_id: string; p_approve: boolean };
        Returns: Database["public"]["Tables"]["device_bind_requests"]["Row"];
      };
      rpc_review_manual_check: {
        Args: { p_request_id: string; p_approve: boolean; p_note?: string };
        Returns: Database["public"]["Tables"]["manual_check_requests"]["Row"];
      };
      rpc_review_leave: {
        Args: { p_request_id: string; p_approve: boolean; p_note?: string };
        Returns: Database["public"]["Tables"]["leave_requests"]["Row"];
      };
      rpc_update_live_location: {
        Args: { p_latitude: number; p_longitude: number; p_accuracy_m?: number };
        Returns: Database["public"]["Tables"]["live_locations"]["Row"];
      };
      distance_to_office: {
        Args: { p_latitude: number; p_longitude: number; p_office_id: string };
        Returns: number;
      };
    };
  };
}
