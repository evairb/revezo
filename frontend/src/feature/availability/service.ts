
import {
  api,
  type PaginatedResponse,
} from "../../shared/services/api/api";

import type {
  Unavailability,
  UnavailabilityPayload,
  MinistryUnavailability,
} from "./types";

export const getMyUnavailabilities = async (): Promise<Unavailability[]> => {
  const items: Unavailability[] = [];
  let page = 1;
  let hasNextPage = true;

  while (hasNextPage) {
    const response = await api.get<PaginatedResponse<Unavailability>>(
      "/availability/",
      { params: { page } },
    );

    items.push(...response.data.results);
    hasNextPage = Boolean(response.data.next);
    page += 1;
  }

  return items;
};

export const createUnavailability = async (
  data: UnavailabilityPayload,
): Promise<Unavailability> => {
  const response = await api.post<Unavailability>("/availability/", data);
  return response.data;
};

export const updateUnavailability = async (
  id: number,
  data: UnavailabilityPayload,
): Promise<Unavailability> => {
  const response = await api.patch<Unavailability>(
    `/availability/${id}/`,
    data,
  );

  return response.data;
};

export const deleteUnavailability = async (id: number): Promise<void> => {
  await api.delete(`/availability/${id}/`);
};

export const getMinistryUnavailabilities = async (
  ministryId: number,
  dateFrom?: string,
  dateTo?: string,
): Promise<MinistryUnavailability[]> => {
  const items: MinistryUnavailability[] = [];
  let page = 1;
  let hasNextPage = true;

  while (hasNextPage) {
    const response = await api.get<
      PaginatedResponse<MinistryUnavailability>
    >("/availability/", {
      params: {
        ministry: ministryId,
        ...(dateFrom && { date_from: dateFrom }),
        ...(dateTo && { date_to: dateTo }),
        page,
      },
    });

    items.push(...response.data.results);
    hasNextPage = Boolean(response.data.next);
    page += 1;
  }

  return items;
};
