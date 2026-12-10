
import { useCallback, useEffect, useState } from "react";
import {
  Plus,
  Users,
  Loader2,
  Settings2,
  CheckCircle2,
} from "lucide-react";

import { useOccurrenceConfiguration } from "../hooks/useOccurrenceConfiguration";
import { getOccurrenceAssignments } from "../service";
import { OccurrenceMinistryModal } from "./OccurrenceMinistryModal";

import type {
  ServiceOccurrence,
  OccurrenceAssignmentSummary,
} from "../types";

import { publishOccurrenceMinistry } from "../service";
import type { OccurrenceMinistryConfiguration } from "../hooks/useOccurrenceConfiguration";

interface MinistryOption {
  id: number;
  name: string;
}

interface Props {
  occurrence: ServiceOccurrence;
  availableMinistries: MinistryOption[];
}

export const OccurrenceConfigurationPanel = ({
  occurrence,
  availableMinistries,
}: Props) => {
  const {
    configurations,
    loading,
    saving,
    error,
    loadConfiguration,
    addMinistry,
  } = useOccurrenceConfiguration();

  const [selectedMinistry, setSelectedMinistry] = useState("");
  const [selectedMinistryId, setSelectedMinistryId] = useState<number | null>(null);
  const [summaries, setSummaries] = useState<
    Record<number, OccurrenceAssignmentSummary>
  >({});
  const [publishingMinistryId, setPublishingMinistryId] =
    useState<number | null>(null);

  const [publicationError, setPublicationError] =
    useState<string | null>(null);

  useEffect(() => {
    void loadConfiguration(occurrence.id);
  }, [occurrence.id, loadConfiguration]);

  const refreshSummaries = useCallback(async () => {
    const requirements = configurations.flatMap(
      (configuration) => configuration.requirements,
    );

    if (requirements.length === 0) {
      setSummaries({});
      return;
    }

    const results = await Promise.all(
      requirements.map(async (requirement) => {
        try {
          const summary = await getOccurrenceAssignments(requirement.id);
          return [requirement.id, summary] as const;
        } catch {
          return null;
        }
      }),
    );

    const next: Record<number, OccurrenceAssignmentSummary> = {};

    results.forEach((result) => {
      if (result) next[result[0]] = result[1];
    });

    setSummaries(next);
  }, [configurations]);

  useEffect(() => {
    void refreshSummaries();
  }, [refreshSummaries]);

  const configuredMinistryIds = configurations.map(
    (item) => item.participation.ministry,
  );

  const availableOptions = availableMinistries.filter(
    (ministry) => !configuredMinistryIds.includes(ministry.id),
  );

  const handleAddMinistry = async () => {
    if (!selectedMinistry) return;

    const success = await addMinistry(
      occurrence.id,
      Number(selectedMinistry),
    );

    if (success) setSelectedMinistry("");
  };

  const selectedConfiguration: OccurrenceMinistryConfiguration | undefined =
    configurations.find(
      (item) => item.participation.ministry === selectedMinistryId,
    );

  const getMinistryName = (ministryId: number) =>
    availableMinistries.find((item) => item.id === ministryId)?.name ??
    `Ministério ${ministryId}`;

  const getMinistrySummary = (configuration: OccurrenceMinistryConfiguration) => {
    const requirements = configuration.requirements;

    const quantity = requirements.reduce(
      (total, item) => total + item.quantity,
      0,
    );

    const filled = requirements.reduce(
      (total, item) => total + (summaries[item.id]?.filled_count ?? 0),
      0,
    );

    return {
      functions: requirements.length,
      quantity,
      filled,
      open: Math.max(quantity - filled, 0),
    };
  };

  const handlePublish = async (participationId: number) => {
    const confirmed = window.confirm(
      "Deseja publicar a escala deste ministério? Os integrantes escalados serão notificados e poderão confirmar ou recusar.",
    );

    if (!confirmed) return;

    setPublishingMinistryId(participationId);
    setPublicationError(null);

    try {
      await publishOccurrenceMinistry(participationId);
      await loadConfiguration(occurrence.id);
      await refreshSummaries();
    } catch {
      setPublicationError(
        "Não foi possível publicar a escala deste ministério.",
      );
    } finally {
      setPublishingMinistryId(null);
    }
  };

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold text-foreground">
          Ministérios participantes
        </h2>
        <p className="mt-1 text-sm text-muted">
          Gerencie as equipes e as necessidades de cada ministério nesta ocorrência.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {publicationError && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {publicationError}
        </div>
      )}

      <div className="rounded-xl border border-border bg-surface p-4">
        <h3 className="mb-3 text-sm font-semibold text-foreground">
          Adicionar ministério à ocorrência
        </h3>

        <div className="flex flex-col gap-3 sm:flex-row">
          <select
            value={selectedMinistry}
            onChange={(event) => setSelectedMinistry(event.target.value)}
            disabled={saving || availableOptions.length === 0}
            className="min-w-0 flex-1 rounded-xl border border-border bg-background px-3 py-3 text-sm text-foreground outline-none focus:border-primary"
          >
            <option value="">Selecione um ministério</option>
            {availableOptions.map((ministry) => (
              <option key={ministry.id} value={ministry.id}>
                {ministry.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleAddMinistry}
            disabled={!selectedMinistry || saving}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-medium text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? (
              <Loader2 size={17} className="animate-spin" />
            ) : (
              <Plus size={17} />
            )}
            Adicionar ministério
          </button>
        </div>

        {availableOptions.length === 0 && (
          <p className="mt-2 text-xs text-muted">
            Todos os ministérios disponíveis já participam desta ocorrência.
          </p>
        )}
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted">
          <Loader2 size={19} className="animate-spin" />
          Carregando ministérios...
        </div>
      ) : configurations.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-surface p-8 text-center">
          <Users size={34} className="mx-auto text-muted" />
          <h3 className="mt-3 font-semibold text-foreground">
            Nenhum ministério participante
          </h3>
          <p className="mt-1 text-sm text-muted">
            Adicione os ministérios que participarão deste culto.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {configurations.map((configuration) => {
            const summary = getMinistrySummary(configuration);

            return (
              <article
                key={configuration.participation.id}
                className="rounded-xl border border-border bg-surface p-5 transition hover:border-primary/40"
              >
                <div className="flex items-start gap-3">
                  <div className="rounded-xl bg-primary/10 p-3 text-primary">
                    <Users size={21} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold text-foreground">
                      {getMinistryName(configuration.participation.ministry)}
                    </h3>
                    <p className="mt-1 text-xs text-muted">
                      {summary.functions} função(ões) configurada(s)
                    </p>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-2">
                  <div className="rounded-lg bg-background p-3">
                    <p className="text-xs text-muted">Preenchidas</p>
                    <p className="mt-1 text-xl font-semibold tabular-nums text-foreground">
                      {summary.filled}
                      <span className="text-sm font-normal text-muted">
                        {" "}/ {summary.quantity}
                      </span>
                    </p>
                  </div>

                  <div className="rounded-lg bg-background p-3">
                    <p className="text-xs text-muted">Vagas abertas</p>
                    <p className="mt-1 text-xl font-semibold tabular-nums text-foreground">
                      {summary.open}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setSelectedMinistryId(configuration.participation.ministry)
                  }
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-white transition hover:opacity-90"
                >
                  <Settings2 size={17} />
                  Gerenciar equipe
                </button>

                {configuration.participation.publication_status ===
                  "published" ? (
                  <div className="mt-3 flex items-center justify-center gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-2.5 text-sm font-medium text-green-700">
                    <CheckCircle2 size={17} />
                    Escala publicada
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      void handlePublish(configuration.participation.id)
                    }
                    disabled={publishingMinistryId !== null}
                    className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-primary px-4 py-2.5 text-sm font-medium text-primary transition hover:bg-primary/5 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {publishingMinistryId === configuration.participation.id ? (
                      <Loader2 size={17} className="animate-spin" />
                    ) : (
                      <CheckCircle2 size={17} />
                    )}
                    Publicar escala
                  </button>
                )}
              </article>
            );
          })}
        </div>
      )}

      {selectedConfiguration && (
        <OccurrenceMinistryModal
          open={Boolean(selectedConfiguration)}
          occurrence={occurrence}
          configuration={selectedConfiguration}
          ministryName={getMinistryName(
            selectedConfiguration.participation.ministry,
          )}
          publicationStatus={
            selectedConfiguration.participation.publication_status
          }
          saving={saving}
          onClose={() => setSelectedMinistryId(null)}
          onAssignmentsUpdated={refreshSummaries}
        />
      )}

    </section>
  );
};
