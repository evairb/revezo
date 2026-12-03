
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
