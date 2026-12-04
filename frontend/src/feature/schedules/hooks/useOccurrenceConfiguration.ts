
import { useCallback, useState } from "react";

import {
  getOccurrenceMinistries,
  createOccurrenceMinistry,
  getOccurrenceFunctionRequirements,
  createOccurrenceFunctionRequirement,
  updateOccurrenceFunctionRequirement,
} from "../service";

import { getMinistryFunctions } from "../../ministries/service";

import type {
  OccurrenceMinistry,
  OccurrenceFunctionRequirement,
} from "../types";

import type { MinistryFunction } from "../../ministries/types";

export interface OccurrenceMinistryConfiguration {
  participation: OccurrenceMinistry;
  requirements: OccurrenceFunctionRequirement[];
  functions: MinistryFunction[];
}

export const useOccurrenceConfiguration = () => {
  const [configurations, setConfigurations] = useState<
    OccurrenceMinistryConfiguration[]
  >([]);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadConfiguration = useCallback(
    async (occurrenceId: number): Promise<boolean> => {
      setLoading(true);
      setError(null);

      try {
        const participations = await getOccurrenceMinistries(
          occurrenceId,
        );

        const data = await Promise.all(
          participations.map(async (participation) => {
            const [requirements, functionsResponse] =
              await Promise.all([
                getOccurrenceFunctionRequirements(
                  occurrenceId,
                  participation.ministry,
                ),
                getMinistryFunctions(participation.ministry),
              ]);

            return {
              participation,
              requirements,
              functions: functionsResponse.results,
            };
          }),
        );

        setConfigurations(data);

        return true;
      } catch {
        setError(
          "Não foi possível carregar as configurações desta ocorrência.",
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
    occurrenceId: number,
    ministryId: number,
  ): Promise<boolean> => {
    setSaving(true);
    setError(null);

    try {
      await createOccurrenceMinistry({
        occurrence: occurrenceId,
        ministry: ministryId,
      });

      await loadConfiguration(occurrenceId);

      return true;
    } catch {
      setError(
        "Não foi possível adicionar o ministério à ocorrência.",
      );

      return false;
    } finally {
      setSaving(false);
    }
  };

  const addRequirement = async (
    occurrenceId: number,
    occurrenceMinistryId: number,
    functionId: number,
    quantity: number,
  ): Promise<boolean> => {
    setSaving(true);
    setError(null);

    try {
      await createOccurrenceFunctionRequirement({
        occurrence_ministry: occurrenceMinistryId,
        function: functionId,
        quantity,
      });

      await loadConfiguration(occurrenceId);

      return true;
    } catch {
      setError(
        "Não foi possível cadastrar a necessidade desta função.",
      );

      return false;
    } finally {
      setSaving(false);
    }
  };

  const updateRequirement = async (
    occurrenceId: number,
    requirementId: number,
    quantity: number,
  ): Promise<boolean> => {
    setSaving(true);
    setError(null);

    try {
      await updateOccurrenceFunctionRequirement(
        requirementId,
        { quantity },
      );

      await loadConfiguration(occurrenceId);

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
