
import { api } from "../../shared/services/api/api";

import type {
  MonthlyOccurrencePreview,
  MonthlyOccurrenceGeneratePayload,
  MonthlyOccurrenceGenerateResponse,
  ServiceOccurrence,
} from "./types";

export const getMonthlyOccurrencePreview = async (
  churchId: number,
  year: number,
  month: number,
): Promise<MonthlyOccurrencePreview> => {
  const response = await api.get<MonthlyOccurrencePreview>(
    "/schedules/occurrences/monthly-preview/",
    {
      params: {
        church: churchId,
        year,
        month,
      },
    },
  );

  return response.data;
};

export const generateMonthlyOccurrences = async (
  data: MonthlyOccurrenceGeneratePayload,
): Promise<MonthlyOccurrenceGenerateResponse> => {
  const response = await api.post<MonthlyOccurrenceGenerateResponse>(
    "/schedules/occurrences/monthly-generate/",
    data,
  );

  return response.data;
};


export const getServiceOccurrences = async (): Promise<
  ServiceOccurrence[]
> => {
  const response = await api.get<ServiceOccurrence[]>(
    "/schedules/occurrences/",
  );

  return response.data;
};