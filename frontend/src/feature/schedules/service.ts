
import { api, type PaginatedResponse } from "../../shared/services/api/api";

import type {
  MonthlyOccurrencePreview,
  MonthlyOccurrenceGeneratePayload,
  MonthlyOccurrenceGenerateResponse,
  ServiceOccurrence,
  OccurrenceMinistry,
  OccurrenceMinistryPayload,
  OccurrenceFunctionRequirement,
  OccurrenceFunctionRequirementPayload,
  OccurrenceFunctionRequirementUpdatePayload,
} from "./types";

// PRÉVIA E GERAÇÃO MENSAL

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

// OCORRÊNCIAS GERADAS

export const getServiceOccurrences = async (): Promise<
  ServiceOccurrence[]
> => {
  const response = await api.get<PaginatedResponse<ServiceOccurrence>>(
    "/schedules/occurrences/",
  );

  return response.data.results;
};

// MINISTÉRIOS PARTICIPANTES DA OCORRÊNCIA

export const getOccurrenceMinistries = async (
  occurrenceId: number,
): Promise<OccurrenceMinistry[]> => {
  const response = await api.get<PaginatedResponse<OccurrenceMinistry>>(
    "/schedules/occurrence-ministries/",
    {
      params: {
        occurrence: occurrenceId,
      },
    },
  );

  return response.data.results;
};

export const createOccurrenceMinistry = async (
  data: OccurrenceMinistryPayload,
): Promise<OccurrenceMinistry> => {
  const response = await api.post<OccurrenceMinistry>(
    "/schedules/occurrence-ministries/",
    data,
  );

  return response.data;
};

// NECESSIDADES DE FUNÇÕES DA OCORRÊNCIA

export const getOccurrenceFunctionRequirements = async (
  occurrenceId: number,
  ministryId?: number,
): Promise<OccurrenceFunctionRequirement[]> => {
  const response = await api.get<
    PaginatedResponse<OccurrenceFunctionRequirement>
  >(
    "/schedules/function-requirements/",
    {
      params: {
        occurrence: occurrenceId,
        ...(ministryId && { ministry: ministryId }),
      },
    },
  );

  return response.data.results;
};

export const createOccurrenceFunctionRequirement = async (
  data: OccurrenceFunctionRequirementPayload,
): Promise<OccurrenceFunctionRequirement> => {
  const response = await api.post<OccurrenceFunctionRequirement>(
    "/schedules/function-requirements/",
    data,
  );

  return response.data;
};

export const updateOccurrenceFunctionRequirement = async (
  requirementId: number,
  data: OccurrenceFunctionRequirementUpdatePayload,
): Promise<OccurrenceFunctionRequirement> => {
  const response = await api.patch<OccurrenceFunctionRequirement>(
    `/schedules/function-requirements/${requirementId}/`,
    data,
  );

  return response.data;
};
