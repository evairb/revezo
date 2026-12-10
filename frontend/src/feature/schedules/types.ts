
export interface MonthlyOccurrence {
  service_id: number;
  name: string;
  service_type: "fixed" | "special";
  description: string;
  date: string;
  time: string;
  day_of_week: number | null;
  already_generated: boolean;
}

export interface MonthlyOccurrencePreview {
  church: number;
  church_name: string;
  year: number;
  month: number;
  total: number;
  occurrences: MonthlyOccurrence[];
}

export interface MonthlyOccurrenceSelection {
  service_id: number;
  date: string;
}

export interface MonthlyOccurrenceGeneratePayload {
  church: number;
  year: number;
  month: number;
  occurrences: MonthlyOccurrenceSelection[];
}

export interface GeneratedOccurrence {
  id: number;
  service_id: number;
  name: string;
  date: string;
  time: string;
}

export interface AlreadyGeneratedOccurrence {
  occurrence_id: number;
  service_id: number;
  date: string;
}

export interface MonthlyOccurrenceGenerateResponse {
  message: string;
  created_count: number;
  already_generated_count: number;
  created: GeneratedOccurrence[];
  already_generated: AlreadyGeneratedOccurrence[];
}

export interface ServiceOccurrence {
  id: number;
  service: number;
  church: number;
  name: string;
  service_type: "fixed" | "special";
  description: string;
  date: string;
  time: string;
  day_of_week: number | null;
  created_at: string;
}

// PARTICIPAÇÃO DE MINISTÉRIOS NA OCORRÊNCIA

export interface OccurrenceMinistry {
  id: number;
  occurrence: number;
  ministry: number;
  created_at: string;
  publication_status: "draft" | "published";
  published_at: string | null;
  published_by: number | null;
}

export interface OccurrenceMinistryPayload {
  occurrence: number;
  ministry: number;
}

// NECESSIDADES DE FUNÇÕES NA OCORRÊNCIA

export interface OccurrenceFunctionRequirement {
  id: number;
  occurrence_ministry: number;
  function: number;
  quantity: number;
}

export interface OccurrenceFunctionRequirementPayload {
  occurrence_ministry: number;
  function: number;
  quantity: number;
}

export interface OccurrenceFunctionRequirementUpdatePayload {
  quantity: number;
}

// CONFIGURAÇÃO PADRÃO DO CULTO

export interface ServiceMinistryConfiguration {
  id: number;
  service: number;
  ministry: number;
  created_at: string;
}

export interface ServiceMinistryConfigurationPayload {
  service: number;
  ministry: number;
}

export interface ServiceFunctionRequirement {
  id: number;
  service_ministry: number;
  function: number;
  quantity: number;
}

export interface ServiceFunctionRequirementPayload {
  service_ministry: number;
  function: number;
  quantity: number;
}

export interface ServiceFunctionRequirementUpdatePayload {
  quantity: number;
}

// ATRIBUIÇÕES DE INTEGRANTES NAS OCORRÊNCIAS

export type OccurrenceAssignmentStatus =
  | "active"
  | "replaced"
  | "cancelled";

export interface OccurrenceAssignment {
  id: number;
  requirement: number;
  membership_id: number;
  member_name: string;
  member_email: string;
  status: OccurrenceAssignmentStatus;
  created_by_name: string;
  created_at: string;
  closed_by_name: string | null;
  closed_at: string | null;
  replaced_by: number | null;
  confirmation_status: "pending" | "confirmed" | "declined";
  confirmation_responded_at: string | null;
}

export interface OccurrenceAssignmentSummary {
  requirement: number;
  quantity: number;
  filled_count: number;
  open_slots: number;
  assignments: OccurrenceAssignment[];
}

export interface OccurrenceAssignmentCandidate {
  membership: number;
  name: string;
  email: string;
}

export interface PublishedScheduleAssignment {
  assignment_id: number;
  member_name: string;
  is_me: boolean;
  confirmation_status: "pending" | "confirmed" | "declined" | null;
}

export interface PublishedScheduleRequirement {
  requirement_id: number;
  function_id: number;
  function_name: string;
  quantity: number;
  filled_count: number;
  open_slots: number;
  assignments: PublishedScheduleAssignment[];
}

export interface PublishedScheduleMinistry {
  participation_id: number;
  ministry_id: number;
  ministry_name: string;
  published_at: string;
  total_required: number;
  total_filled: number;
  open_slots: number;
  requirements: PublishedScheduleRequirement[];
}

export interface PublishedOccurrenceSchedule {
  occurrence: {
    id: number;
    name: string;
    date: string;
    time: string;
    description: string;
    church_name: string;
  };
  ministries: PublishedScheduleMinistry[];
}

export interface NotificationItem {
  id: number;
  church: number;
  occurrence: number;
  assignment: number | null;
  notification_type: string;
  title: string;
  message: string;
  created_at: string;
  read_at: string | null;
  is_read: boolean;
}
