
import {
  api,
  type PaginatedResponse,
} from "../../shared/services/api/api";

import type {
  Service,
  ServicePayload,
  ServiceFilters,
} from "./types";

export const getServices = async (
  churchId: number,
  filters?: ServiceFilters,
) => {
  const response = await api.get<PaginatedResponse<Service>>(
    "/services/",
    {
      params: {
        church: churchId,
        ...(filters?.search && { search: filters.search }),
        ...(filters?.service_type &&
          filters.service_type !== "all" && {
            service_type: filters.service_type,
          }),
        ...(filters?.status &&
          filters.status !== "all" && {
            status: filters.status,
          }),
        ...(filters?.ordering && {
          ordering: filters.ordering,
        }),
      },
    },
  );

  return response.data;
};

export const createService = async (
  data: ServicePayload,
) => {
  const response = await api.post<Service>(
    "/services/",
    data,
  );

  return response.data;
};

export const updateService = async (
  serviceId: number,
  data: Partial<ServicePayload>,
) => {
  const response = await api.patch<Service>(
    `/services/${serviceId}/`,
    data,
  );

  return response.data;
};

export const deleteService = async (
  serviceId: number,
) => {
  const response = await api.delete(
    `/services/${serviceId}/`,
  );

  return response.data;
};

export const duplicateService = async (
  serviceId: number,
  date?: string,
) => {
  const response = await api.post<Service>(
    `/services/${serviceId}/duplicate/`,
    date ? { date } : {},
  );

  return response.data;
};
