// Generated types — replace with: npx supabase gen types typescript --project-id <ID>
// Until then this hand-written shape mirrors database/schema.sql.

export type UserRole = 'admin' | 'employee';
export type ProjectSource = 'maharera_auto' | 'manual_prelaunch' | 'manual_other';
export type ProjectStatus = 'pre_launch' | 'under_construction' | 'rtm' | 'oc_received';
export type DocType =
  | 'registration_cert' | 'sanctioned_plan' | 'completion_cert'
  | 'sale_agreement' | 'approval' | 'other';
export type LeadSource =
  | 'meta_ads' | 'whatsapp_group' | 'website'
  | 'google_ads' | 'phone' | 'manual' | 'backlog_import';
export type LeadQuality = 'unverified' | 'good' | 'bad';
export type CallStatus =
  | 'not_called' | 'call_done' | 'call_not_received'
  | 'callback_scheduled' | 'visit_booked' | 'closed_won' | 'closed_lost';
export type SubStatus = 'hot' | 'warm' | 'cold' | 'fake';
export type ResourceType =
  | 'brochure' | 'video' | 'floor_plan' | 'price_sheet'
  | 'virtual_tour' | 'image' | 'other';

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  phone: string | null;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Project {
  id: string;
  source: ProjectSource;
  maharera_id: string | null;
  name: string;
  builder_name: string;
  locality: string | null;
  city: string | null;
  pin_code: string | null;
  state: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
  project_type: string | null;
  status: ProjectStatus;
  registration_status: string | null;
  registration_date: string | null;
  possession_date: string | null;
  completion_date: string | null;
  total_units: number | null;
  total_buildings: number | null;
  bhk_config: Record<string, { area: [number, number]; price: [number, number] }> | null;
  price_min: number | null;
  price_max: number | null;
  carpet_area_min: number | null;
  carpet_area_max: number | null;
  amenities: string[] | null;
  description: string | null;
  cover_image_url: string | null;
  raw_payload: Record<string, unknown> | null;
  last_scraped_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectDocument {
  id: string;
  project_id: string;
  doc_type: DocType;
  file_name: string;
  drive_file_id: string;
  drive_url: string;
  file_size_kb: number | null;
  mime_type: string | null;
  uploaded_by: string | null;
  uploaded_at: string;
}

export interface Lead {
  id: string;
  source: LeadSource;
  source_detail: string | null;
  name: string | null;
  phone: string | null;
  email: string | null;
  whatsapp_number: string | null;
  location_interest: string | null;
  pin_code_interest: string | null;
  budget_min: number | null;
  budget_max: number | null;
  bhk_interest: string | null;
  project_interest_id: string | null;
  assigned_to: string | null;
  assigned_by: string | null;
  assigned_at: string | null;
  lead_quality: LeadQuality;
  call_status: CallStatus;
  sub_status: SubStatus | null;
  remarks: string | null;
  next_action_date: string | null;
  raw_payload: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

export interface Resource {
  id: string;
  project_id: string | null;
  builder_name: string | null;
  resource_type: ResourceType;
  title: string;
  description: string | null;
  drive_file_id: string;
  drive_url: string;
  thumbnail_url: string | null;
  file_size_kb: number | null;
  view_count: number;
  uploaded_by: string | null;
  created_at: string;
  updated_at: string;
}

// Minimal Database shape for Supabase clients
export interface Database {
  public: {
    Tables: {
      profiles: { Row: Profile; Insert: Partial<Profile>; Update: Partial<Profile> };
      projects: { Row: Project; Insert: Partial<Project>; Update: Partial<Project> };
      project_documents: { Row: ProjectDocument; Insert: Partial<ProjectDocument>; Update: Partial<ProjectDocument> };
      leads: { Row: Lead; Insert: Partial<Lead>; Update: Partial<Lead> };
      resources: { Row: Resource; Insert: Partial<Resource>; Update: Partial<Resource> };
    };
  };
}
