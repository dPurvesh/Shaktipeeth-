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
      advocate_doctor_recommendations: {
        Row: {
          advocate_email: string
          created_at: string
          doctor_code: string
          doctor_name: string | null
          id: string
          message: string | null
          patient_email: string
          status: string
        }
        ComputedFields: never
        Insert: {
          advocate_email: string
          created_at?: string
          doctor_code: string
          doctor_name?: string | null
          id?: string
          message?: string | null
          patient_email: string
          status?: string
        }
        Update: {
          advocate_email?: string
          created_at?: string
          doctor_code?: string
          doctor_name?: string | null
          id?: string
          message?: string | null
          patient_email?: string
          status?: string
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          actor_email: string
          created_at: string
          details: Json | null
          event_type: string
          id: string
          target_email: string
        }
        ComputedFields: never
        Insert: {
          actor_email: string
          created_at?: string
          details?: Json | null
          event_type: string
          id?: string
          target_email: string
        }
        Update: {
          actor_email?: string
          created_at?: string
          details?: Json | null
          event_type?: string
          id?: string
          target_email?: string
        }
        Relationships: []
      }
      consortium_events: {
        Row: {
          created_at: string
          description: string
          event_date: string
          id: string
          image_url: string
          status: string
          tagline: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description: string
          event_date: string
          id?: string
          image_url: string
          status?: string
          tagline: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          event_date?: string
          id?: string
          image_url?: string
          status?: string
          tagline?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      contact_messages: {
        Row: {
          consent: boolean
          created_at: string
          email: string
          id: string
          message: string
          name: string
          organization: string
          query_type: string
        }
        ComputedFields: never
        Insert: {
          consent: boolean
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
          organization: string
          query_type: string
        }
        Update: {
          consent?: boolean
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
          organization?: string
          query_type?: string
        }
        Relationships: []
      }
      cro_doctor_invitations: {
        Row: {
          created_at: string
          cro_id: string
          doctor_id: string
          id: string
          message: string
          responded_at: string | null
          status: string
          trial_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          cro_id: string
          doctor_id: string
          id?: string
          message?: string
          responded_at?: string | null
          status?: string
          trial_id: string
        }
        Update: {
          created_at?: string
          cro_id?: string
          doctor_id?: string
          id?: string
          message?: string
          responded_at?: string | null
          status?: string
          trial_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cro_doctor_invitations_cro_id_fkey"
            columns: ["cro_id"]
            isOneToOne: false
            referencedRelation: "cro_verifications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cro_doctor_invitations_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_verifications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cro_doctor_invitations_trial_id_fkey"
            columns: ["trial_id"]
            isOneToOne: false
            referencedRelation: "trials"
            referencedColumns: ["id"]
          },
        ]
      }
      cro_pharma_collaborations: {
        Row: {
          assigned_doctors: string | null
          created_at: string
          cro_email: string
          drug_id: string
          id: string
          initiated_by: string
          message: string
          number_of_doctors: number | null
          pharma_email: string
          proposal_notes: string | null
          proposed_budget: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          assigned_doctors?: string | null
          created_at?: string
          cro_email: string
          drug_id: string
          id?: string
          initiated_by: string
          message: string
          number_of_doctors?: number | null
          pharma_email: string
          proposal_notes?: string | null
          proposed_budget?: string | null
          status?: string
        }
        Update: {
          assigned_doctors?: string | null
          created_at?: string
          cro_email?: string
          drug_id?: string
          id?: string
          initiated_by?: string
          message?: string
          number_of_doctors?: number | null
          pharma_email?: string
          proposal_notes?: string | null
          proposed_budget?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "cro_pharma_collaborations_drug_id_fkey"
            columns: ["drug_id"]
            isOneToOne: false
            referencedRelation: "pharma_drugs"
            referencedColumns: ["id"]
          },
        ]
      }
      cro_research_applications: {
        Row: {
          collaboration_id: string
          created_at: string
          doctor_email: string
          doctor_name: string
          hospital: string | null
          hospital_name: string | null
          id: string
          notes: string | null
          specialization: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          collaboration_id: string
          created_at?: string
          doctor_email: string
          doctor_name: string
          hospital?: string | null
          hospital_name?: string | null
          id?: string
          notes?: string | null
          specialization?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          collaboration_id?: string
          created_at?: string
          doctor_email?: string
          doctor_name?: string
          hospital?: string | null
          hospital_name?: string | null
          id?: string
          notes?: string | null
          specialization?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cro_research_applications_collaboration_id_fkey"
            columns: ["collaboration_id"]
            isOneToOne: false
            referencedRelation: "cro_pharma_collaboration_details"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cro_research_applications_collaboration_id_fkey"
            columns: ["collaboration_id"]
            isOneToOne: false
            referencedRelation: "cro_pharma_collaborations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cro_research_applications_collaboration_id_fkey"
            columns: ["collaboration_id"]
            isOneToOne: false
            referencedRelation: "doctor_research_opportunities"
            referencedColumns: ["collaboration_id"]
          },
        ]
      }
      cro_verifications: {
        Row: {
          city: string
          company_name: string
          consent: boolean
          contact_name: string
          contact_person: string | null
          created_at: string
          cro_registration_id: string
          email: string
          id: string
          message: string
          phone: string
          rejection_reason: string | null
          specialization: string
          state: string
          status: string
          verification_document: string | null
          verification_link: string | null
        }
        ComputedFields: never
        Insert: {
          city: string
          company_name: string
          consent: boolean
          contact_name: string
          contact_person?: string | null
          created_at?: string
          cro_registration_id: string
          email: string
          id?: string
          message: string
          phone: string
          rejection_reason?: string | null
          specialization: string
          state: string
          status?: string
          verification_document?: string | null
          verification_link?: string | null
        }
        Update: {
          city?: string
          company_name?: string
          consent?: boolean
          contact_name?: string
          contact_person?: string | null
          created_at?: string
          cro_registration_id?: string
          email?: string
          id?: string
          message?: string
          phone?: string
          rejection_reason?: string | null
          specialization?: string
          state?: string
          status?: string
          verification_document?: string | null
          verification_link?: string | null
        }
        Relationships: []
      }
      doctor_codes: {
        Row: {
          created_at: string
          doctor_code: string
          doctor_email: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          doctor_code: string
          doctor_email: string
        }
        Update: {
          created_at?: string
          doctor_code?: string
          doctor_email?: string
        }
        Relationships: []
      }
      doctor_verifications: {
        Row: {
          city: string
          consent: boolean
          created_at: string
          doctor_name: string
          email: string
          hospital_name: string
          id: string
          message: string
          nmr_number: string
          phone: string
          rejection_reason: string | null
          specialization: string
          state: string
          status: string
          verification_document: string | null
          verification_link: string | null
        }
        ComputedFields: never
        Insert: {
          city: string
          consent: boolean
          created_at?: string
          doctor_name: string
          email: string
          hospital_name: string
          id?: string
          message: string
          nmr_number: string
          phone: string
          rejection_reason?: string | null
          specialization: string
          state: string
          status?: string
          verification_document?: string | null
          verification_link?: string | null
        }
        Update: {
          city?: string
          consent?: boolean
          created_at?: string
          doctor_name?: string
          email?: string
          hospital_name?: string
          id?: string
          message?: string
          nmr_number?: string
          phone?: string
          rejection_reason?: string | null
          specialization?: string
          state?: string
          status?: string
          verification_document?: string | null
          verification_link?: string | null
        }
        Relationships: []
      }
      event_registrations: {
        Row: {
          consent: boolean
          created_at: string | null
          email: string
          event: string
          id: string
          name: string
          organization: string | null
        }
        ComputedFields: never
        Insert: {
          consent?: boolean
          created_at?: string | null
          email: string
          event: string
          id?: string
          name: string
          organization?: string | null
        }
        Update: {
          consent?: boolean
          created_at?: string | null
          email?: string
          event?: string
          id?: string
          name?: string
          organization?: string | null
        }
        Relationships: []
      }
      medical_documents: {
        Row: {
          document_type: string
          document_url: string
          extracted_info: string | null
          id: string
          patient_email: string
          uploaded_at: string | null
        }
        ComputedFields: never
        Insert: {
          document_type: string
          document_url: string
          extracted_info?: string | null
          id?: string
          patient_email: string
          uploaded_at?: string | null
        }
        Update: {
          document_type?: string
          document_url?: string
          extracted_info?: string | null
          id?: string
          patient_email?: string
          uploaded_at?: string | null
        }
        Relationships: []
      }
      membership_applications: {
        Row: {
          consent: boolean
          created_at: string
          email: string
          id: string
          membership_type: string
          message: string
          name: string
          organization: string
          status: string
        }
        ComputedFields: never
        Insert: {
          consent: boolean
          created_at?: string
          email: string
          id?: string
          membership_type: string
          message: string
          name: string
          organization: string
          status?: string
        }
        Update: {
          consent?: boolean
          created_at?: string
          email?: string
          id?: string
          membership_type?: string
          message?: string
          name?: string
          organization?: string
          status?: string
        }
        Relationships: []
      }
      news_items: {
        Row: {
          category: string
          created_at: string
          date: string
          description: string
          excerpt: string | null
          id: string
          image: string
          image_url: string
          read_time: string | null
          status: string
          summary: string
          tagline: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          date: string
          description: string
          excerpt?: string | null
          id: string
          image: string
          image_url: string
          read_time?: string | null
          status?: string
          summary: string
          tagline: string
          title: string
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          date?: string
          description?: string
          excerpt?: string | null
          id?: string
          image?: string
          image_url?: string
          read_time?: string | null
          status?: string
          summary?: string
          tagline?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          created_at: string | null
          id: string
          message: string
          read: boolean | null
          recipient_email: string
          related_collaboration_id: string | null
          title: string
          type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          message: string
          read?: boolean | null
          recipient_email: string
          related_collaboration_id?: string | null
          title: string
          type?: string
        }
        Update: {
          created_at?: string | null
          id?: string
          message?: string
          read?: boolean | null
          recipient_email?: string
          related_collaboration_id?: string | null
          title?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_related_collaboration_id_fkey"
            columns: ["related_collaboration_id"]
            isOneToOne: false
            referencedRelation: "cro_pharma_collaboration_details"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_related_collaboration_id_fkey"
            columns: ["related_collaboration_id"]
            isOneToOne: false
            referencedRelation: "cro_pharma_collaborations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_related_collaboration_id_fkey"
            columns: ["related_collaboration_id"]
            isOneToOne: false
            referencedRelation: "doctor_research_opportunities"
            referencedColumns: ["collaboration_id"]
          },
        ]
      }
      patient_advocate_codes: {
        Row: {
          advocate_code: string
          advocate_email: string
          created_at: string
        }
        ComputedFields: never
        Insert: {
          advocate_code: string
          advocate_email: string
          created_at?: string
        }
        Update: {
          advocate_code?: string
          advocate_email?: string
          created_at?: string
        }
        Relationships: []
      }
      patient_advocate_connections: {
        Row: {
          advocate_email: string
          consent_expires_at: string | null
          created_at: string
          id: string
          patient_email: string
          status: string
        }
        ComputedFields: never
        Insert: {
          advocate_email: string
          consent_expires_at?: string | null
          created_at?: string
          id?: string
          patient_email: string
          status?: string
        }
        Update: {
          advocate_email?: string
          consent_expires_at?: string | null
          created_at?: string
          id?: string
          patient_email?: string
          status?: string
        }
        Relationships: []
      }
      patient_advocate_verifications: {
        Row: {
          advocate_name: string
          certification_id: string
          city: string
          consent: boolean
          created_at: string
          email: string
          id: string
          message: string | null
          org_affiliation: string | null
          organization: string
          phone: string
          rejection_reason: string | null
          specialization: string
          state: string
          status: string
          verification_document: string | null
          verification_link: string | null
        }
        ComputedFields: never
        Insert: {
          advocate_name: string
          certification_id: string
          city: string
          consent?: boolean
          created_at?: string
          email: string
          id?: string
          message?: string | null
          org_affiliation?: string | null
          organization: string
          phone: string
          rejection_reason?: string | null
          specialization: string
          state: string
          status?: string
          verification_document?: string | null
          verification_link?: string | null
        }
        Update: {
          advocate_name?: string
          certification_id?: string
          city?: string
          consent?: boolean
          created_at?: string
          email?: string
          id?: string
          message?: string | null
          org_affiliation?: string | null
          organization?: string
          phone?: string
          rejection_reason?: string | null
          specialization?: string
          state?: string
          status?: string
          verification_document?: string | null
          verification_link?: string | null
        }
        Relationships: []
      }
      patient_bookmarks: {
        Row: {
          created_at: string
          id: string
          trial_id: string
          user_email: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          trial_id: string
          user_email?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          trial_id?: string
          user_email?: string | null
          user_id?: string
        }
        Relationships: []
      }
      patient_consents: {
        Row: {
          consent_given_at: string | null
          consent_requested_at: string | null
          consent_status: string
          doctor_email: string
          id: string
          patient_email: string
          sponsor_name: string | null
          trial_id: string
        }
        ComputedFields: never
        Insert: {
          consent_given_at?: string | null
          consent_requested_at?: string | null
          consent_status?: string
          doctor_email: string
          id?: string
          patient_email: string
          sponsor_name?: string | null
          trial_id: string
        }
        Update: {
          consent_given_at?: string | null
          consent_requested_at?: string | null
          consent_status?: string
          doctor_email?: string
          id?: string
          patient_email?: string
          sponsor_name?: string | null
          trial_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "patient_consents_trial_id_fkey"
            columns: ["trial_id"]
            isOneToOne: false
            referencedRelation: "trials"
            referencedColumns: ["id"]
          },
        ]
      }
      patient_doctor_connections: {
        Row: {
          consent_expires_at: string | null
          created_at: string
          doctor_email: string
          id: string
          patient_email: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          consent_expires_at?: string | null
          created_at?: string
          doctor_email: string
          id?: string
          patient_email: string
          status?: string
          updated_at?: string
        }
        Update: {
          consent_expires_at?: string | null
          created_at?: string
          doctor_email?: string
          id?: string
          patient_email?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      patient_profiles: {
        Row: {
          advocate_assisted: boolean
          advocate_connection_id: string | null
          allergies: string | null
          blood_group: string | null
          cancer_stage: string | null
          city: string | null
          contact_number: string | null
          current_medications: string | null
          date_diagnosed: string | null
          date_of_birth: string | null
          diagnosis: string | null
          document_path: string | null
          email: string | null
          emergency_contact_name: string | null
          emergency_contact_phone: string | null
          emergency_contact_relation: string | null
          extracted_info: string | null
          full_name: string | null
          gender: string | null
          state: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          advocate_assisted?: boolean
          advocate_connection_id?: string | null
          allergies?: string | null
          blood_group?: string | null
          cancer_stage?: string | null
          city?: string | null
          contact_number?: string | null
          current_medications?: string | null
          date_diagnosed?: string | null
          date_of_birth?: string | null
          diagnosis?: string | null
          document_path?: string | null
          email?: string | null
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          emergency_contact_relation?: string | null
          extracted_info?: string | null
          full_name?: string | null
          gender?: string | null
          state?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          advocate_assisted?: boolean
          advocate_connection_id?: string | null
          allergies?: string | null
          blood_group?: string | null
          cancer_stage?: string | null
          city?: string | null
          contact_number?: string | null
          current_medications?: string | null
          date_diagnosed?: string | null
          date_of_birth?: string | null
          diagnosis?: string | null
          document_path?: string | null
          email?: string | null
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          emergency_contact_relation?: string | null
          extracted_info?: string | null
          full_name?: string | null
          gender?: string | null
          state?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "patient_profiles_advocate_connection_id_fkey"
            columns: ["advocate_connection_id"]
            isOneToOne: false
            referencedRelation: "patient_advocate_connections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_profiles_advocate_connection_id_fkey"
            columns: ["advocate_connection_id"]
            isOneToOne: false
            referencedRelation: "patient_connected_advocates_view"
            referencedColumns: ["connection_id"]
          },
        ]
      }
      patient_registrations: {
        Row: {
          age: number | null
          blood_group: string | null
          cancer_stage: string | null
          city: string
          consent: boolean
          contact: string
          created_at: string
          date_of_birth: string
          diagnosis: string | null
          email: string
          gender: string
          id: string
          name: string
          state: string
          treating_doctor_email: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          age?: number | null
          blood_group?: string | null
          cancer_stage?: string | null
          city?: string
          consent: boolean
          contact: string
          created_at?: string
          date_of_birth?: string
          diagnosis?: string | null
          email: string
          gender: string
          id?: string
          name: string
          state?: string
          treating_doctor_email?: string | null
          user_id?: string | null
        }
        Update: {
          age?: number | null
          blood_group?: string | null
          cancer_stage?: string | null
          city?: string
          consent?: boolean
          contact?: string
          created_at?: string
          date_of_birth?: string
          diagnosis?: string | null
          email?: string
          gender?: string
          id?: string
          name?: string
          state?: string
          treating_doctor_email?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      pharma_drugs: {
        Row: {
          company_name: string
          created_at: string
          description: string
          drug_name: string
          id: string
          mechanism_of_action: string | null
          pharma_email: string
          phase: string
          proposed_for_research: boolean | null
          seeking_cro: boolean | null
          status: string
          target_indication: string | null
          therapeutic_area: string
        }
        ComputedFields: never
        Insert: {
          company_name: string
          created_at?: string
          description: string
          drug_name: string
          id?: string
          mechanism_of_action?: string | null
          pharma_email: string
          phase: string
          proposed_for_research?: boolean | null
          seeking_cro?: boolean | null
          status?: string
          target_indication?: string | null
          therapeutic_area: string
        }
        Update: {
          company_name?: string
          created_at?: string
          description?: string
          drug_name?: string
          id?: string
          mechanism_of_action?: string | null
          pharma_email?: string
          phase?: string
          proposed_for_research?: boolean | null
          seeking_cro?: boolean | null
          status?: string
          target_indication?: string | null
          therapeutic_area?: string
        }
        Relationships: []
      }
      pharma_verifications: {
        Row: {
          city: string
          company_name: string
          consent: boolean
          contact_name: string
          contact_person: string | null
          created_at: string
          email: string
          id: string
          manufacturing_license: string
          message: string
          phone: string
          rejection_reason: string | null
          specialization: string
          state: string
          status: string
          verification_document: string | null
          verification_link: string | null
        }
        ComputedFields: never
        Insert: {
          city: string
          company_name: string
          consent: boolean
          contact_name: string
          contact_person?: string | null
          created_at?: string
          email: string
          id?: string
          manufacturing_license: string
          message: string
          phone: string
          rejection_reason?: string | null
          specialization: string
          state: string
          status?: string
          verification_document?: string | null
          verification_link?: string | null
        }
        Update: {
          city?: string
          company_name?: string
          consent?: boolean
          contact_name?: string
          contact_person?: string | null
          created_at?: string
          email?: string
          id?: string
          manufacturing_license?: string
          message?: string
          phone?: string
          rejection_reason?: string | null
          specialization?: string
          state?: string
          status?: string
          verification_document?: string | null
          verification_link?: string | null
        }
        Relationships: []
      }
      resources: {
        Row: {
          category: string
          created_at: string
          description: string
          format: string
          id: string
          title: string
          url: string | null
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          description: string
          format: string
          id: string
          title: string
          url?: string | null
        }
        Update: {
          category?: string
          created_at?: string
          description?: string
          format?: string
          id?: string
          title?: string
          url?: string | null
        }
        Relationships: []
      }
      stakeholder_trial_proposals: {
        Row: {
          city: string
          consent: boolean
          contact_name: string
          created_at: string
          details: string | null
          email: string
          id: string
          message: string
          organization: string
          proposer_email: string | null
          recruitment_goal: number
          role_type: string | null
          stakeholder_type: string
          status: string
          therapeutic_area: string
          trial_title: string
        }
        ComputedFields: never
        Insert: {
          city: string
          consent: boolean
          contact_name: string
          created_at?: string
          details?: string | null
          email: string
          id?: string
          message: string
          organization: string
          proposer_email?: string | null
          recruitment_goal: number
          role_type?: string | null
          stakeholder_type: string
          status?: string
          therapeutic_area: string
          trial_title: string
        }
        Update: {
          city?: string
          consent?: boolean
          contact_name?: string
          created_at?: string
          details?: string | null
          email?: string
          id?: string
          message?: string
          organization?: string
          proposer_email?: string | null
          recruitment_goal?: number
          role_type?: string | null
          stakeholder_type?: string
          status?: string
          therapeutic_area?: string
          trial_title?: string
        }
        Relationships: []
      }
      stakeholder_verification_requests: {
        Row: {
          city: string
          consent: boolean
          created_at: string
          document_reference: string
          email: string
          full_name: string
          id: string
          message: string
          organization: string
          phone: string
          role_type: string
          specialization: string
          state: string
          status: string
          verification_id: string
        }
        ComputedFields: never
        Insert: {
          city: string
          consent: boolean
          created_at?: string
          document_reference: string
          email: string
          full_name: string
          id?: string
          message: string
          organization: string
          phone: string
          role_type: string
          specialization: string
          state: string
          status?: string
          verification_id: string
        }
        Update: {
          city?: string
          consent?: boolean
          created_at?: string
          document_reference?: string
          email?: string
          full_name?: string
          id?: string
          message?: string
          organization?: string
          phone?: string
          role_type?: string
          specialization?: string
          state?: string
          status?: string
          verification_id?: string
        }
        Relationships: []
      }
      treatment_logs: {
        Row: {
          adverse_events: string | null
          application_id: string | null
          created_at: string | null
          cycle_number: number | null
          doctor_email: string
          id: string
          log_date: string | null
          notes: string | null
          patient_email: string
          response_status: string | null
          trial_title: string
        }
        ComputedFields: never
        Insert: {
          adverse_events?: string | null
          application_id?: string | null
          created_at?: string | null
          cycle_number?: number | null
          doctor_email: string
          id?: string
          log_date?: string | null
          notes?: string | null
          patient_email: string
          response_status?: string | null
          trial_title: string
        }
        Update: {
          adverse_events?: string | null
          application_id?: string | null
          created_at?: string | null
          cycle_number?: number | null
          doctor_email?: string
          id?: string
          log_date?: string | null
          notes?: string | null
          patient_email?: string
          response_status?: string | null
          trial_title?: string
        }
        Relationships: [
          {
            foreignKeyName: "treatment_logs_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "pharma_trial_applications_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "treatment_logs_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "trial_applications"
            referencedColumns: ["id"]
          },
        ]
      }
      trial_applications: {
        Row: {
          admin_reviewed_at: string | null
          admin_reviewed_by: string | null
          age: string | null
          applicant_email: string | null
          applicant_type: string
          assigned_pharma_email: string | null
          biomarkers: string | null
          cancer_stage: string | null
          cancer_type: string | null
          clinical_summary: string | null
          consent_note: string
          created_at: string
          doctor_contact: string | null
          doctor_name: string | null
          gender: string | null
          hospital_name: string | null
          id: string
          medical_doc_url: string | null
          medical_history_doc: string | null
          medical_reg_no: string | null
          patient_email: string | null
          patient_name: string | null
          patient_phone: string | null
          performance_status: string | null
          pharma_email: string | null
          pharma_reviewed_at: string | null
          pharma_reviewed_by: string | null
          prior_treatment: string | null
          prior_treatments: string | null
          rejection_reason: string | null
          review_notes: string | null
          reviewed_at: string | null
          reviewed_by_admin: string | null
          status: string
          summary: string | null
          trial_id: string | null
          trial_title: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          admin_reviewed_at?: string | null
          admin_reviewed_by?: string | null
          age?: string | null
          applicant_email?: string | null
          applicant_type?: string
          assigned_pharma_email?: string | null
          biomarkers?: string | null
          cancer_stage?: string | null
          cancer_type?: string | null
          clinical_summary?: string | null
          consent_note: string
          created_at?: string
          doctor_contact?: string | null
          doctor_name?: string | null
          gender?: string | null
          hospital_name?: string | null
          id?: string
          medical_doc_url?: string | null
          medical_history_doc?: string | null
          medical_reg_no?: string | null
          patient_email?: string | null
          patient_name?: string | null
          patient_phone?: string | null
          performance_status?: string | null
          pharma_email?: string | null
          pharma_reviewed_at?: string | null
          pharma_reviewed_by?: string | null
          prior_treatment?: string | null
          prior_treatments?: string | null
          rejection_reason?: string | null
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by_admin?: string | null
          status?: string
          summary?: string | null
          trial_id?: string | null
          trial_title: string
          user_id?: string | null
        }
        Update: {
          admin_reviewed_at?: string | null
          admin_reviewed_by?: string | null
          age?: string | null
          applicant_email?: string | null
          applicant_type?: string
          assigned_pharma_email?: string | null
          biomarkers?: string | null
          cancer_stage?: string | null
          cancer_type?: string | null
          clinical_summary?: string | null
          consent_note?: string
          created_at?: string
          doctor_contact?: string | null
          doctor_name?: string | null
          gender?: string | null
          hospital_name?: string | null
          id?: string
          medical_doc_url?: string | null
          medical_history_doc?: string | null
          medical_reg_no?: string | null
          patient_email?: string | null
          patient_name?: string | null
          patient_phone?: string | null
          performance_status?: string | null
          pharma_email?: string | null
          pharma_reviewed_at?: string | null
          pharma_reviewed_by?: string | null
          prior_treatment?: string | null
          prior_treatments?: string | null
          rejection_reason?: string | null
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by_admin?: string | null
          status?: string
          summary?: string | null
          trial_id?: string | null
          trial_title?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "trial_applications_trial_id_fkey"
            columns: ["trial_id"]
            isOneToOne: false
            referencedRelation: "trials"
            referencedColumns: ["id"]
          },
        ]
      }
      trial_cro_assignments: {
        Row: {
          closed_at: string | null
          created_at: string
          cro_id: string
          id: string
          pharma_email: string
          status: string
          trial_id: string
        }
        ComputedFields: never
        Insert: {
          closed_at?: string | null
          created_at?: string
          cro_id: string
          id?: string
          pharma_email: string
          status?: string
          trial_id: string
        }
        Update: {
          closed_at?: string | null
          created_at?: string
          cro_id?: string
          id?: string
          pharma_email?: string
          status?: string
          trial_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trial_cro_assignments_cro_id_fkey"
            columns: ["cro_id"]
            isOneToOne: false
            referencedRelation: "cro_verifications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trial_cro_assignments_trial_id_fkey"
            columns: ["trial_id"]
            isOneToOne: false
            referencedRelation: "trials"
            referencedColumns: ["id"]
          },
        ]
      }
      trial_cro_requests: {
        Row: {
          created_at: string
          cro_id: string
          id: string
          message: string
          pharma_email: string
          status: string
          trial_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          cro_id: string
          id?: string
          message?: string
          pharma_email: string
          status?: string
          trial_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          cro_id?: string
          id?: string
          message?: string
          pharma_email?: string
          status?: string
          trial_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "trial_cro_requests_cro_id_fkey"
            columns: ["cro_id"]
            isOneToOne: false
            referencedRelation: "cro_verifications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trial_cro_requests_trial_id_fkey"
            columns: ["trial_id"]
            isOneToOne: false
            referencedRelation: "trials"
            referencedColumns: ["id"]
          },
        ]
      }
      trial_inquiries: {
        Row: {
          city: string | null
          consent: boolean
          created_at: string | null
          diagnosis: string | null
          email: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          city?: string | null
          consent?: boolean
          created_at?: string | null
          diagnosis?: string | null
          email: string
          id?: string
          name: string
        }
        Update: {
          city?: string | null
          consent?: boolean
          created_at?: string | null
          diagnosis?: string | null
          email?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      trial_investigators: {
        Row: {
          confirmed_at: string
          cro_id: string
          doctor_id: string
          id: string
          trial_id: string
        }
        ComputedFields: never
        Insert: {
          confirmed_at?: string
          cro_id: string
          doctor_id: string
          id?: string
          trial_id: string
        }
        Update: {
          confirmed_at?: string
          cro_id?: string
          doctor_id?: string
          id?: string
          trial_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trial_investigators_cro_id_fkey"
            columns: ["cro_id"]
            isOneToOne: false
            referencedRelation: "cro_verifications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trial_investigators_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_verifications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trial_investigators_trial_id_fkey"
            columns: ["trial_id"]
            isOneToOne: false
            referencedRelation: "trials"
            referencedColumns: ["id"]
          },
        ]
      }
      trials: {
        Row: {
          approval_status: string
          area: string
          created_at: string
          description: string
          drug_name: string | null
          eligibility: string
          exclusion: string[]
          full_description: string
          id: string
          inclusion: string[]
          is_published: boolean | null
          location: string
          needs_cro_recruitment: boolean
          phase: string
          principal_investigator: string
          proposer_email: string | null
          research_approved: boolean | null
          sites: string[]
          sponsor: string
          sponsor_type: string
          state: string
          status: string
          target_investigator_count: number | null
          target_investigator_specialty: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approval_status?: string
          area: string
          created_at?: string
          description: string
          drug_name?: string | null
          eligibility: string
          exclusion?: string[]
          full_description: string
          id: string
          inclusion?: string[]
          is_published?: boolean | null
          location: string
          needs_cro_recruitment?: boolean
          phase: string
          principal_investigator: string
          proposer_email?: string | null
          research_approved?: boolean | null
          sites?: string[]
          sponsor: string
          sponsor_type: string
          state: string
          status: string
          target_investigator_count?: number | null
          target_investigator_specialty?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          approval_status?: string
          area?: string
          created_at?: string
          description?: string
          drug_name?: string | null
          eligibility?: string
          exclusion?: string[]
          full_description?: string
          id?: string
          inclusion?: string[]
          is_published?: boolean | null
          location?: string
          needs_cro_recruitment?: boolean
          phase?: string
          principal_investigator?: string
          proposer_email?: string | null
          research_approved?: boolean | null
          sites?: string[]
          sponsor?: string
          sponsor_type?: string
          state?: string
          status?: string
          target_investigator_count?: number | null
          target_investigator_specialty?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      cro_pharma_collaboration_details: {
        Row: {
          company_name: string | null
          created_at: string | null
          cro_email: string | null
          drug_id: string | null
          drug_name: string | null
          id: string | null
          initiated_by: string | null
          message: string | null
          pharma_email: string | null
          phase: string | null
          proposal_notes: string | null
          status: string | null
          target_indication: string | null
          therapeutic_area: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "cro_pharma_collaborations_drug_id_fkey"
            columns: ["drug_id"]
            isOneToOne: false
            referencedRelation: "pharma_drugs"
            referencedColumns: ["id"]
          },
        ]
      }
      doctor_research_opportunities: {
        Row: {
          collaboration_id: string | null
          created_at: string | null
          cro_company_name: string | null
          cro_email: string | null
          drug_description: string | null
          drug_id: string | null
          drug_name: string | null
          mechanism_of_action: string | null
          number_of_doctors: number | null
          pharma_company_name: string | null
          pharma_email: string | null
          phase: string | null
          status: string | null
          target_indication: string | null
          therapeutic_area: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "cro_pharma_collaborations_drug_id_fkey"
            columns: ["drug_id"]
            isOneToOne: false
            referencedRelation: "pharma_drugs"
            referencedColumns: ["id"]
          },
        ]
      }
      patient_connected_advocates_view: {
        Row: {
          advocate_email: string | null
          advocate_name: string | null
          city: string | null
          connection_id: string | null
          connection_status: string | null
          organization: string | null
          patient_email: string | null
          state: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      patient_connected_doctors_view: {
        Row: {
          city: string | null
          connection_id: string | null
          connection_status: string | null
          doctor_email: string | null
          doctor_name: string | null
          hospital_name: string | null
          patient_email: string | null
          specialization: string | null
          state: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      pharma_trial_applications_view: {
        Row: {
          admin_reviewed_at: string | null
          admin_reviewed_by: string | null
          age: string | null
          applicant_email: string | null
          assigned_pharma_email: string | null
          biomarkers: string | null
          cancer_stage: string | null
          cancer_type: string | null
          created_at: string | null
          doctor_contact: string | null
          doctor_name: string | null
          gender: string | null
          id: string | null
          patient_email: string | null
          patient_name: string | null
          patient_phone: string | null
          performance_status: string | null
          pharma_email: string | null
          pharma_reviewed_at: string | null
          pharma_reviewed_by: string | null
          prior_treatments: string | null
          rejection_reason: string | null
          status: string | null
          summary: string | null
          trial_id: string | null
          trial_title: string | null
        }
        ComputedFields: never
        Insert: {
          admin_reviewed_at?: string | null
          admin_reviewed_by?: string | null
          age?: string | null
          applicant_email?: string | null
          assigned_pharma_email?: string | null
          biomarkers?: string | null
          cancer_stage?: string | null
          cancer_type?: string | null
          created_at?: string | null
          doctor_contact?: string | null
          doctor_name?: string | null
          gender?: string | null
          id?: string | null
          patient_email?: string | null
          patient_name?: never
          patient_phone?: never
          performance_status?: string | null
          pharma_email?: string | null
          pharma_reviewed_at?: string | null
          pharma_reviewed_by?: string | null
          prior_treatments?: string | null
          rejection_reason?: string | null
          status?: string | null
          summary?: string | null
          trial_id?: string | null
          trial_title?: string | null
        }
        Update: {
          admin_reviewed_at?: string | null
          admin_reviewed_by?: string | null
          age?: string | null
          applicant_email?: string | null
          assigned_pharma_email?: string | null
          biomarkers?: string | null
          cancer_stage?: string | null
          cancer_type?: string | null
          created_at?: string | null
          doctor_contact?: string | null
          doctor_name?: string | null
          gender?: string | null
          id?: string | null
          patient_email?: string | null
          patient_name?: never
          patient_phone?: never
          performance_status?: string | null
          pharma_email?: string | null
          pharma_reviewed_at?: string | null
          pharma_reviewed_by?: string | null
          prior_treatments?: string | null
          rejection_reason?: string | null
          status?: string | null
          summary?: string | null
          trial_id?: string | null
          trial_title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "trial_applications_trial_id_fkey"
            columns: ["trial_id"]
            isOneToOne: false
            referencedRelation: "trials"
            referencedColumns: ["id"]
          },
        ]
      }
      public_verified_directory_view: {
        Row: {
          city: string | null
          display_name: string | null
          id: string | null
          organization_name: string | null
          role_type: string | null
          specialization: string | null
          state: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      stakeholder_verifications: {
        Row: {
          created_at: string | null
          email: string | null
          full_name: string | null
          id: string | null
          organization: string | null
          role_type: string | null
          status: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      check_pharma_cro_request: { Args: { cro_uuid: string }; Returns: boolean }
      get_cro_policies: { Args: Record<PropertyKey, never>; Returns: Json }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      log_audit_event: {
        Args: {
          p_details?: Json
          p_event_type: string
          p_target_email?: string
        }
        Returns: string
      }
      lookup_advocate_code: {
        Args: { p_code: string }
        Returns: {
          advocate_email: string
          advocate_name: string
        }[]
      }
      lookup_doctor_code: {
        Args: { p_code: string }
        Returns: {
          doctor_email: string
          doctor_name: string
          hospital_name: string
        }[]
      }
      patient_has_advocate_connection: {
        Args: { p_advocate_email: string }
        Returns: boolean
      }
      patient_has_doctor_connection: {
        Args: { p_doctor_email: string }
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

