import { useCallback, useState } from "react";

import {
  getServiceMinistryConfigurations,
  createServiceMinistryConfiguration,
  getServiceFunctionRequirements,
  createServiceFunctionRequirement,
  updateServiceFunctionRequirement,
} from "../service";

import { getMinistryFunctions } from "../../ministries/service";

import type {
  ServiceMinistryConfiguration,
  ServiceFunctionRequirement,
} from "../types";

import type { MinistryFunction } from "../../ministries/types";

export interface ServiceMinistryConfigurationData {
  configuration: ServiceMinistryConfiguration;
  requirements: ServiceFunctionRequirement[];
  functions: MinistryFunction[];
}

export const useServiceConfiguration = () => {
  const [configurations, setConfigurations] = useState<
    ServiceMinistryConfigurationData[]
  >([]);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadConfiguration = useCallback(
    async (serviceId: number): Promise<boolean> => {
      setLoading(true);
      setError(null);

      try {
        const serviceConfigurations =
          await getServiceMinistryConfigurations(serviceId);

        const data = await Promise.all(
          serviceConfigurations.map(async (configuration) => {
            const [requirements, functionsResponse] =
              await Promise.all([
                getServiceFunctionRequirements(
                  serviceId,
                  configuration.ministry,
                ),
                getMinistryFunctions(configuration.ministry),
              ]);

            return {
              configuration,
              requirements,
              functions: functionsResponse.results,
            };
          }),
        );

        setConfigurations(data);

        return true;
      } catch {
        setError(
          "Não foi possível carregar a configuração padrão deste culto.",
        );

        setConfigurations([]);

        return false;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  const addMinistry = async (
    serviceId: number,
    ministryId: number,
  ): Promise<boolean> => {
    setSaving(true);
    setError(null);

    try {
      await createServiceMinistryConfiguration({
        service: serviceId,
        ministry: ministryId,
      });

      await loadConfiguration(serviceId);

      return true;
    } catch {
      setError(
        "Não foi possível adicionar o ministério à configuração padrão.",
      );

      return false;
    } finally {
      setSaving(false);
    }
  };

  const addRequirement = async (
    serviceId: number,
    configurationId: number,
    functionId: number,
    quantity: number,
  ): Promise<boolean> => {
    setSaving(true);
    setError(null);

    try {
      await createServiceFunctionRequirement({
        service_ministry: configurationId,
        function: functionId,
        quantity,
      });

      await loadConfiguration(serviceId);

      return true;
    } catch {
      setError(
        "Não foi possível cadastrar a necessidade padrão desta função.",
      );

      return false;
    } finally {
      setSaving(false);
    }
  };

  const updateRequirement = async (
    serviceId: number,
    requirementId: number,
    quantity: number,
  ): Promise<boolean> => {
    setSaving(true);
    setError(null);

    try {
      await updateServiceFunctionRequirement(
        requirementId,
        { quantity },
      );

      await loadConfiguration(serviceId);

      return true;
    } catch {
      setError(
        "Não foi possível atualizar a quantidade desta função.",
      );

      return false;
    } finally {
      setSaving(false);
    }
  };

  return {
    configurations,
    loading,
    saving,
    error,
    loadConfiguration,
    addMinistry,
    addRequirement,
    updateRequirement,
  };
};