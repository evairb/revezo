
import { useState } from "react";

import {
  getMonthlyOccurrencePreview,
  generateMonthlyOccurrences,
} from "../service";

import type {
  MonthlyOccurrencePreview,
  MonthlyOccurrenceGeneratePayload,
  MonthlyOccurrenceGenerateResponse,
} from "../types";

export const useMonthlyOccurrences = () => {
  const [preview, setPreview] =
    useState<MonthlyOccurrencePreview | null>(null);

  const [selectedOccurrences, setSelectedOccurrences] =
    useState<{ service_id: number; date: string }[]>([]);

  const [loadingPreview, setLoadingPreview] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [generationResult, setGenerationResult] =
    useState<MonthlyOccurrenceGenerateResponse | null>(null);

  const loadPreview = async (
    churchId: number,
    year: number,
    month: number,
  ) => {
    setLoadingPreview(true);
    setError(null);
    setGenerationResult(null);
    setSelectedOccurrences([]);

    try {
      const data = await getMonthlyOccurrencePreview(
        churchId,
        year,
        month,
      );

      setPreview(data);
    } catch {
      setError("Não foi possível carregar a prévia das ocorrências.");
      setPreview(null);
    } finally {
      setLoadingPreview(false);
    }
  };

  const toggleOccurrence = (
    serviceId: number,
    date: string,
    checked: boolean,
  ) => {
    setSelectedOccurrences((current) => {
      if (checked) {
        const alreadySelected = current.some(
          (item) =>
            item.service_id === serviceId && item.date === date,
        );

        if (alreadySelected) return current;

        return [...current, { service_id: serviceId, date }];
      }

      return current.filter(
        (item) =>
          item.service_id !== serviceId || item.date !== date,
      );
    });
  };

  const generate = async (
    churchId: number,
    year: number,
    month: number,
  ) => {
    const payload: MonthlyOccurrenceGeneratePayload = {
      church: churchId,
      year,
      month,
      occurrences: selectedOccurrences,
    };

    setGenerating(true);
    setError(null);

    try {
      const result = await generateMonthlyOccurrences(payload);

      await loadPreview(churchId, year, month);

      setGenerationResult(result);

      return result;
    } catch {
      setError("Não foi possível gerar as ocorrências selecionadas.");
      return null;
    } finally {
      setGenerating(false);
    }
  };

  return {
    preview,
    selectedOccurrences,
    loadingPreview,
    generating,
    error,
    generationResult,
    loadPreview,
    toggleOccurrence,
    generate,
  };
};
