export interface Unavailability {
  id: number;
  date: string;
  is_all_day: boolean;
  start_time: string | null;
  end_time: string | null;
  created_at: string;
  updated_at: string;
}

export interface UnavailabilityPayload {
  date: string;
  is_all_day: boolean;
  start_time: string | null;
  end_time: string | null;
}

export interface MinistryUnavailability extends Unavailability {
  user_name: string;
  user_email: string;
}