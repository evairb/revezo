
import { useCallback, useEffect, useState } from "react";

import { useChurchContext } from "../../../app/providers/ChurchProvider";

import {
  getServices,
  createService,
  updateService,
  duplicateService
} from "../service";

import type {
  Service,
  ServicePayload,
  ServiceFilters,
} from "../types";

export const useServices = () => {
  const { activeChurch } = useChurchContext();

  const [services, setServices] = useState<Service[]>([]);
  const [filters, setFilters] = useState<ServiceFilters>({
    search: "",
    service_type: "all",
    status: "active",
    ordering: "time",
  });

  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canManageServices =
    activeChurch?.role === "master" ||
    activeChurch?.role === "admin";

  const fetchServices = useCallback(async () => {
    if (!activeChurch) {
      setServices([]);
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await getServices(
        activeChurch.id,
        filters,
      );

      setServices(response.results);
    } catch (error) {
      console.error("Erro ao carregar cultos:", error);
      setError("Não foi possível carregar os cultos.");
      setServices([]);
    } finally {
      setIsLoading(false);
    }
  }, [activeChurch?.id, filters]);

  const addService = async (
    data: Omit<ServicePayload, "church">,
  ) => {
    if (!activeChurch || !canManageServices) return false;

    setIsSaving(true);
    setError(null);

    try {
      await createService({
        ...data,
        church: activeChurch.id,
      });

      await fetchServices();
      return true;
    } catch (error) {
      console.error("Erro ao cadastrar culto:", error);
      setError("Não foi possível cadastrar o culto.");
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const editService = async (
    serviceId: number,
    data: Partial<ServicePayload>,
  ) => {
    if (!canManageServices) return false;

    setIsSaving(true);
    setError(null);

    try {
      await updateService(serviceId, data);
      await fetchServices();
      return true;
    } catch (error) {
      console.error("Erro ao editar culto:", error);
      setError("Não foi possível editar o culto.");
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const duplicateExistingService = async (
    serviceId: number,
    date?: string,
  ) => {
    if (!canManageServices) return false;

    setIsSaving(true);
    setError(null);

    try {
      await duplicateService(serviceId, date);
      await fetchServices();
      return true;
    } catch (error) {
      console.error("Erro ao duplicar culto:", error);
      setError("Não foi possível duplicar o culto.");
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const changeServiceStatus = async (
    serviceId: number,
    isActive: boolean,
  ) => {
    if (!canManageServices) return false;

    setIsSaving(true);
    setError(null);

    try {
      await updateService(serviceId, {
        is_active: isActive,
      });

      await fetchServices();
      return true;
    } catch (error) {
      console.error("Erro ao alterar situação do culto:", error);
      setError("Não foi possível alterar a situação do culto.");
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const updateFilters = (newFilters: Partial<ServiceFilters>) => {
    setFilters((current) => ({
      ...current,
      ...newFilters,
    }));
  };

  useEffect(() => {
    void fetchServices();
  }, [fetchServices]);

  return {
    services,
    filters,
    isLoading,
    isSaving,
    error,
    canManageServices,
    addService,
    editService,
    changeServiceStatus,
    duplicateExistingService,
    updateFilters,
    refreshServices: fetchServices,
  };
};
