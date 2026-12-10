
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
  ServiceMinistryConfiguration,
  ServiceMinistryConfigurationPayload,
  ServiceFunctionRequirement,
  ServiceFunctionRequirementPayload,
  ServiceFunctionRequirementUpdatePayload,
  OccurrenceAssignment,
  OccurrenceAssignmentSummary,
  OccurrenceAssignmentCandidate,
  PublishedOccurrenceSchedule,
  NotificationItem,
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
  const occurrences: ServiceOccurrence[] = [];
  let page = 1;
  let hasNextPage = true;

  while (hasNextPage) {
    const response = await api.get<PaginatedResponse<ServiceOccurrence>>(
      "/schedules/occurrences/",
      {
        params: { page },
      },
    );

    occurrences.push(...response.data.results);
    hasNextPage = Boolean(response.data.next);
    page += 1;
  }

  return occurrences;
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
  const requirements: OccurrenceFunctionRequirement[] = [];
  let page = 1;
  let hasNextPage = true;

  while (hasNextPage) {
    const response = await api.get<
      PaginatedResponse<OccurrenceFunctionRequirement>
    >(
      "/schedules/function-requirements/",
      {
        params: {
          occurrence: occurrenceId,
          ...(ministryId && { ministry: ministryId }),
          page,
        },
      },
    );

    requirements.push(...response.data.results);
    hasNextPage = Boolean(response.data.next);
    page += 1;
  }

  return requirements;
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

// CONFIGURAÇÃO PADRÃO DO CULTO

export const getServiceMinistryConfigurations = async (
  serviceId: number,
): Promise<ServiceMinistryConfiguration[]> => {
  const response = await api.get<
    PaginatedResponse<ServiceMinistryConfiguration>
  >(
    "/schedules/service-ministry-configurations/",
    {
      params: {
        service: serviceId,
      },
    },
  );

  return response.data.results;
};

export const createServiceMinistryConfiguration = async (
  data: ServiceMinistryConfigurationPayload,
): Promise<ServiceMinistryConfiguration> => {
  const response = await api.post<ServiceMinistryConfiguration>(
    "/schedules/service-ministry-configurations/",
    data,
  );

  return response.data;
};

// NECESSIDADES PADRÃO DE FUNÇÕES

export const getServiceFunctionRequirements = async (
  serviceId: number,
  ministryId?: number,
): Promise<ServiceFunctionRequirement[]> => {
  const response = await api.get<
    PaginatedResponse<ServiceFunctionRequirement>
  >(
    "/schedules/service-function-requirements/",
    {
      params: {
        service: serviceId,
        ...(ministryId && { ministry: ministryId }),
      },
    },
  );

  return response.data.results;
};

export const createServiceFunctionRequirement = async (
  data: ServiceFunctionRequirementPayload,
): Promise<ServiceFunctionRequirement> => {
  const response = await api.post<ServiceFunctionRequirement>(
    "/schedules/service-function-requirements/",
    data,
  );

  return response.data;
};

export const updateServiceFunctionRequirement = async (
  requirementId: number,
  data: ServiceFunctionRequirementUpdatePayload,
): Promise<ServiceFunctionRequirement> => {
  const response = await api.patch<ServiceFunctionRequirement>(
    `/schedules/service-function-requirements/${requirementId}/`,
    data,
  );

  return response.data;
};

// ATRIBUIÇÕES DE INTEGRANTES NAS OCORRÊNCIAS

export const getOccurrenceAssignments = async (
  requirementId: number,
): Promise<OccurrenceAssignmentSummary> => {
  const response = await api.get<OccurrenceAssignmentSummary>(
    "/schedules/assignments/",
    {
      params: {
        requirement: requirementId,
      },
    },
  );

  return response.data;
};

export const getOccurrenceAssignmentCandidates = async (
  requirementId: number,
): Promise<OccurrenceAssignmentCandidate[]> => {
  const response = await api.get<OccurrenceAssignmentCandidate[]>(
    "/schedules/assignment-candidates/",
    {
      params: {
        requirement: requirementId,
      },
    },
  );

  return response.data;
};

export const createOccurrenceAssignment = async (
  requirementId: number,
  membershipId: number,
): Promise<OccurrenceAssignment> => {
  const response = await api.post<OccurrenceAssignment>(
    "/schedules/assignments/",
    {
      requirement: requirementId,
      membership: membershipId,
    },
  );

  return response.data;
};

export const replaceOccurrenceAssignment = async (
  assignmentId: number,
  membershipId: number,
): Promise<void> => {
  await api.post(
    `/schedules/assignments/${assignmentId}/replace/`,
    {
      membership: membershipId,
    },
  );
};

export const cancelOccurrenceAssignment = async (
  assignmentId: number,
): Promise<OccurrenceAssignment> => {
  const response = await api.post<OccurrenceAssignment>(
    `/schedules/assignments/${assignmentId}/cancel/`,
  );

  return response.data;
};

// PUBLICAÇÃO DE ESCALAS

export const publishOccurrenceMinistry = async (
  participationId: number,
): Promise<void> => {
  await api.post(
    `/schedules/occurrence-ministries/${participationId}/publish/`,
  );
};

export const getPublishedOccurrenceSchedule = async (
  occurrenceId: number,
): Promise<PublishedOccurrenceSchedule> => {
  const response = await api.get<PublishedOccurrenceSchedule>(
    `/schedules/occurrences/${occurrenceId}/published-schedule/`,
  );

  return response.data;
};

export const respondToOccurrenceAssignment = async (
  assignmentId: number,
  confirmationStatus: "confirmed" | "declined",
): Promise<void> => {
  await api.post(
    `/schedules/assignments/${assignmentId}/confirmation/`,
    {
      confirmation_status: confirmationStatus,
    },
  );
};

// NOTIFICAÇÕES

export const getNotifications = async (): Promise<NotificationItem[]> => {
  const response = await api.get<
    PaginatedResponse<NotificationItem>
  >("/notifications/");

  return response.data.results;
};

export const markNotificationAsRead = async (
  notificationId: number,
): Promise<void> => {
  await api.post(
    `/notifications/${notificationId}/mark-read/`,
  );
};

export const markAllNotificationsAsRead = async (): Promise<void> => {
  await api.post("/notifications/mark-all-read/");
};
