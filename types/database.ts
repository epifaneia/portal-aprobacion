// Tipos de la base de datos, escritos a mano a partir de
// supabase/migrations/0001_init.sql con el formato de `supabase gen types`.
// En cuanto exista el proyecto de Supabase, regenéralos con:
//   npx supabase gen types typescript --project-id <id> > types/database.ts

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      projects: {
        Row: {
          id: string;
          name: string;
          owner_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          owner_id?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          owner_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      project_clients: {
        Row: {
          project_id: string;
          email: string;
          invited_at: string;
        };
        Insert: {
          project_id: string;
          email: string;
          invited_at?: string;
        };
        Update: {
          project_id?: string;
          email?: string;
          invited_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "project_clients_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["id"];
          },
        ];
      };
      pieces: {
        Row: {
          id: string;
          project_id: string;
          title: string;
          storage_path: string;
          status: Database["public"]["Enums"]["piece_status"];
          decided_by: string | null;
          decided_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          project_id: string;
          title: string;
          storage_path: string;
          status?: Database["public"]["Enums"]["piece_status"];
          decided_by?: string | null;
          decided_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          project_id?: string;
          title?: string;
          storage_path?: string;
          status?: Database["public"]["Enums"]["piece_status"];
          decided_by?: string | null;
          decided_at?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "pieces_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["id"];
          },
        ];
      };
      comments: {
        Row: {
          id: string;
          piece_id: string;
          author_id: string;
          author_email: string;
          body: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          piece_id: string;
          author_id?: string;
          author_email?: string;
          body: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          piece_id?: string;
          author_id?: string;
          author_email?: string;
          body?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "comments_piece_id_fkey";
            columns: ["piece_id"];
            isOneToOne: false;
            referencedRelation: "pieces";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      set_piece_status: {
        Args: {
          p_piece_id: string;
          p_status: Database["public"]["Enums"]["piece_status"];
        };
        Returns: Database["public"]["Tables"]["pieces"]["Row"];
      };
      can_access_project: { Args: { pid: string }; Returns: boolean };
      can_access_piece: { Args: { piece: string }; Returns: boolean };
      is_project_owner: { Args: { pid: string }; Returns: boolean };
      is_project_client: { Args: { pid: string }; Returns: boolean };
    };
    Enums: {
      piece_status: "pending" | "approved" | "changes_requested";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type PublicSchema = Database["public"];

export type Tables<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Row"];
export type TablesInsert<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Insert"];
export type Enums<T extends keyof PublicSchema["Enums"]> =
  PublicSchema["Enums"][T];
