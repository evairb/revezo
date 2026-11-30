export type ServiceType = "fixed" | "special";

export type ServiceStatus = "active" | "inactive";

export interface Service {
  id: number;
  church: number;
  church_name: string;
  name: string;
  description: string;
  service_type: ServiceType;
  day_of_week: number | null;
  date: string | null;
  time: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ServicePayload {
  church: number;
  name: string;
  description?: string;
  service_type: ServiceType;
  day_of_week?: number | null;
  date?: string | null;
  time: string;
  is_active?: boolean;
}

export interface ServiceFilters {
  search?: string;
  service_type?: ServiceType | "all";
  status?: ServiceStatus | "all";
  ordering?: string;
}

export const WEEKDAYS = [
  { value: 0, label: "Segunda-feira" },
  { value: 1, label: "Terça-feira" },
  { value: 2, label: "Quarta-feira" },
  { value: 3, label: "Quinta-feira" },
  { value: 4, label: "Sexta-feira" },
  { value: 5, label: "Sábado" },
  { value: 6, label: "Domingo" },
];
