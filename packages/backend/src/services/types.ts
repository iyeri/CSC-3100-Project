export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18";
  };
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: {
          extensions?: Json;
          operationName?: string;
          query?: string;
          variables?: Json;
        };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      book_genres: {
        Row: {
          book_id: string;
          genre_id: string;
        };
        ComputedFields: never;
        Insert: {
          book_id: string;
          genre_id: string;
        };
        Update: {
          book_id?: string;
          genre_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "book_genres_book_id_fkey";
            columns: ["book_id"];
            isOneToOne: false;
            referencedRelation: "books";
            referencedColumns: ["book_id"];
          },
          {
            foreignKeyName: "book_genres_genre_id_fkey";
            columns: ["genre_id"];
            isOneToOne: false;
            referencedRelation: "genres";
            referencedColumns: ["genre_id"];
          },
        ];
      };
      books: {
        Row: {
          author: string | null;
          book_id: string;
          description: string | null;
          title: string | null;
        };
        ComputedFields: never;
        Insert: {
          author?: string | null;
          book_id?: string;
          description?: string | null;
          title?: string | null;
        };
        Update: {
          author?: string | null;
          book_id?: string;
          description?: string | null;
          title?: string | null;
        };
        Relationships: [];
      };
      genres: {
        Row: {
          genre_id: string;
          index_id: number;
          name: string;
        };
        ComputedFields: never;
        Insert: {
          genre_id?: string;
          index_id: number;
          name: string;
        };
        Update: {
          genre_id?: string;
          index_id?: number;
          name?: string;
        };
        Relationships: [];
      };
      isbns: {
        Row: {
          book_id: string;
          description: string | null;
          isbn: string;
        };
        ComputedFields: never;
        Insert: {
          book_id: string;
          description?: string | null;
          isbn: string;
        };
        Update: {
          book_id?: string;
          description?: string | null;
          isbn?: string;
        };
        Relationships: [
          {
            foreignKeyName: "isbns_book_id_fkey";
            columns: ["book_id"];
            isOneToOne: true;
            referencedRelation: "books";
            referencedColumns: ["book_id"];
          },
        ];
      };
      listings: {
        Row: {
          availability: string;
          book_id: string;
          condition: string | null;
          date_posted: string | null;
          lender_id: string;
          listing_id: string;
        };
        ComputedFields: never;
        Insert: {
          availability: string;
          book_id: string;
          condition?: string | null;
          date_posted?: string | null;
          lender_id: string;
          listing_id?: string;
        };
        Update: {
          availability?: string;
          book_id?: string;
          condition?: string | null;
          date_posted?: string | null;
          lender_id?: string;
          listing_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "Book Listing_lender_fkey";
            columns: ["lender_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["uid"];
          },
          {
            foreignKeyName: "listings_book_id_fkey";
            columns: ["book_id"];
            isOneToOne: true;
            referencedRelation: "books";
            referencedColumns: ["book_id"];
          },
        ];
      };
      loans: {
        Row: {
          borrower_id: string;
          date_lended: string | null;
          due_date: string | null;
          is_overdue: boolean | null;
          lender_id: string;
          listing_id: string;
          loan_id: string;
          status: string | null;
        };
        ComputedFields: never;
        Insert: {
          borrower_id: string;
          date_lended?: string | null;
          due_date?: string | null;
          is_overdue?: boolean | null;
          lender_id: string;
          listing_id: string;
          loan_id?: string;
          status?: string | null;
        };
        Update: {
          borrower_id?: string;
          date_lended?: string | null;
          due_date?: string | null;
          is_overdue?: boolean | null;
          lender_id?: string;
          listing_id?: string;
          loan_id?: string;
          status?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "Book Loan_borrower_fkey";
            columns: ["borrower_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["uid"];
          },
          {
            foreignKeyName: "Book Loan_lender_fkey";
            columns: ["lender_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["uid"];
          },
          {
            foreignKeyName: "Book Loan_listing_id_fkey";
            columns: ["listing_id"];
            isOneToOne: false;
            referencedRelation: "listings";
            referencedColumns: ["listing_id"];
          },
        ];
      };
      reviews: {
        Row: {
          loan_id: string;
          message: string;
          rating: number;
          review_id: string;
          reviewee_id: string;
          reviewer_id: string;
          time: string;
        };
        ComputedFields: never;
        Insert: {
          loan_id: string;
          message: string;
          rating: number;
          review_id?: string;
          reviewee_id: string;
          reviewer_id: string;
          time?: string;
        };
        Update: {
          loan_id?: string;
          message?: string;
          rating?: number;
          review_id?: string;
          reviewee_id?: string;
          reviewer_id?: string;
          time?: string;
        };
        Relationships: [
          {
            foreignKeyName: "reviews_loan_id_fkey";
            columns: ["loan_id"];
            isOneToOne: true;
            referencedRelation: "loans";
            referencedColumns: ["loan_id"];
          },
        ];
      };
      user_preferences: {
        Row: {
          genre_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          genre_id: string;
          user_id?: string;
        };
        Update: {
          genre_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_interests_genre_id_fkey";
            columns: ["genre_id"];
            isOneToOne: false;
            referencedRelation: "genres";
            referencedColumns: ["genre_id"];
          },
        ];
      };
      user_reads: {
        Row: {
          book_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          book_id?: string;
          user_id?: string;
        };
        Update: {
          book_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_reads_book_id_fkey";
            columns: ["book_id"];
            isOneToOne: false;
            referencedRelation: "books";
            referencedColumns: ["book_id"];
          },
          {
            foreignKeyName: "user_reads_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["uid"];
          },
        ];
      };
      users: {
        Row: {
          account_status: string | null;
          bio: string | null;
          calpoly_email: string;
          credit_balance: number;
          date_joined: string | null;
          name: string | null;
          on_campus: boolean | null;
          pfp_url: string | null;
          uid: string;
          username: string;
        };
        ComputedFields: never;
        Insert: {
          account_status?: string | null;
          bio?: string | null;
          calpoly_email: string;
          credit_balance?: number;
          date_joined?: string | null;
          name?: string | null;
          on_campus?: boolean | null;
          pfp_url?: string | null;
          uid?: string;
          username?: string;
        };
        Update: {
          account_status?: string | null;
          bio?: string | null;
          calpoly_email?: string;
          credit_balance?: number;
          date_joined?: string | null;
          name?: string | null;
          on_campus?: boolean | null;
          pfp_url?: string | null;
          uid?: string;
          username?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const;
