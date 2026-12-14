
import { useEffect } from "react";
import {
  X,
  Users,
  Settings2,
} from "lucide-react";

import { OccurrenceAssignmentsPanel } from "./OccurrenceAssignmentsPanel";

import type {
  ServiceOccurrence,
  OccurrenceFunctionRequirement,
} from "../types";

import type { OccurrenceMinistryConfiguration } from "../hooks/useOccurrenceConfiguration";

interface Props {
  open: boolean;
  occurrence: ServiceOccurrence;
  configuration: OccurrenceMinistryConfiguration;
  ministryName: string;
  saving: boolean;
  publicationStatus: "draft" | "published";
  onClose: () => void;
  onAssignmentsUpdated: () => void | Promise<void>;
}

export const OccurrenceMinistryModal = ({
  open,
  occurrence,
  configuration,
  ministryName,
  saving,
  publicationStatus,
  onClose,
  onAssignmentsUpdated,
}: Props) => {
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !saving) onClose();
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, saving, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-3 sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="occurrence-ministry-modal-title"
        className="my-auto flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-border bg-background shadow-xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-border p-5 sm:p-6">
          <div className="flex min-w-0 items-start gap-3">
            <div className="rounded-xl bg-primary/10 p-3 text-primary">
              <Users size={22} />
            </div>

            <div className="min-w-0">
              <p className="text-xs font-medium text-primary">
                Gerenciamento da equipe
              </p>

              <h2
                id="occurrence-ministry-modal-title"
                className="mt-1 text-xl font-bold text-foreground"
              >
                {ministryName}
              </h2>

              <p className="mt-1 text-sm text-muted">
                {occurrence.name} ·{" "}
                {new Date(
                  `${occurrence.date}T12:00:00`,
                ).toLocaleDateString("pt-BR")}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Fechar janela"
            className="rounded-lg border border-border p-2 text-muted transition hover:bg-surface hover:text-foreground disabled:opacity-50"
          >
            <X size={19} />
          </button>
        </header>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5 sm:p-6">
          <section>
            <div className="mb-4">
              <h3 className="text-base font-semibold text-foreground">
                Funções necessárias
              </h3>

              <p className="mt-1 text-sm text-muted">
                Confira as funções e quantidades já definidas para esta escala
                e preencha as vagas com os integrantes do ministério.
              </p>
            </div>

            {configuration.requirements.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-8 text-center">
                <Settings2
                  size={30}
                  className="mx-auto text-muted"
                />

                <p className="mt-3 text-sm font-medium text-foreground">
                  Nenhuma necessidade configurada
                </p>

                <p className="mt-1 text-xs text-muted">
                  Ainda não foram definidas funções necessárias para este
                  ministério nesta ocorrência. Configure as necessidades
                  antes de distribuir os integrantes.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {configuration.requirements.map((requirement) => {
                  const func = configuration.functions.find(
                    (item) => item.id === requirement.function,
                  );

                  return (
                    <RequirementCard
                      key={requirement.id}
                      requirement={requirement}
                      functionName={func?.name ?? "Função não encontrada"}
                      functionIsActive={func?.is_active ?? false}
                      publicationStatus={publicationStatus}
                      onAssignmentsUpdated={onAssignmentsUpdated}
                    />
                  );
                })}
              </div>
            )}
          </section>
        </div>

        <footer className="flex justify-end border-t border-border bg-surface p-4 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-xl border border-border px-5 py-2.5 text-sm font-medium text-foreground hover:bg-background disabled:opacity-50"
          >
            Fechar
          </button>
        </footer>
      </div>
    </div>
  );
};

interface RequirementCardProps {
  requirement: OccurrenceFunctionRequirement;
  functionName: string;
  functionIsActive: boolean;
  publicationStatus: "draft" | "published";
  onAssignmentsUpdated: () => void | Promise<void>;
}

const RequirementCard = ({
  requirement,
  functionName,
  functionIsActive,
  publicationStatus,
  onAssignmentsUpdated,
}: RequirementCardProps) => {
  return (
    <article className="overflow-hidden rounded-xl border border-border bg-surface">
      <div className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h4 className="font-semibold text-foreground">
            {functionName}
          </h4>

          {!functionIsActive && (
            <p className="mt-1 text-xs text-muted">
              Função desativada. A configuração e o histórico foram preservados.
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-muted">
            Quantidade necessária
          </span>

          <span className="rounded-lg bg-primary/10 px-3 py-2 text-sm font-semibold text-primary">
            {requirement.quantity}
          </span>
        </div>
      </div>

      <div className="border-t border-border p-4">
        <OccurrenceAssignmentsPanel
          publicationStatus={publicationStatus}
          requirementId={requirement.id}
          functionName={functionName}
          onUpdated={onAssignmentsUpdated}
        />
      </div>
    </article>
  );
};
