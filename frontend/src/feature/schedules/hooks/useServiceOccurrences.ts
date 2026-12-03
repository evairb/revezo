
import { useCallback, useEffect, useState } from "react";

import { getServiceOccurrences } from "../service";

import type { ServiceOccurrence } from "../types";

export const useServiceOccurrences = (churchId: number | undefined) => {
  const [occurrences, setOccurrences] = useState<ServiceOccurrence[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadOccurrences = useCallback(async () => {
    if (!churchId) {
      setOccurrences([]);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const data = await getServiceOccurrences();

      setOccurrences(
        data.filter((occurrence) => occurrence.church === churchId),
      );
    } catch {
      setError("Não foi possível carregar as ocorrências.");
      setOccurrences([]);
    } finally {
      setLoading(false);
    }
  }, [churchId]);

  useEffect(() => {
    loadOccurrences();
  }, [loadOccurrences]);

  return {
    occurrences,
    loading,
    error,
    loadOccurrences,
  };
};
