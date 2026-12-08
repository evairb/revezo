
import { useEffect, useState } from "react";
import {
  X,
  Plus,
  Save,
  Loader2,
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
  onClose: () => void;
  onAddRequirement: (
    occurrenceId: number,
    occurrenceMinistryId: number,
    functionId: number,
    quantity: number,
  ) => Promise<boolean>;
  onUpdateRequirement: (
    occurrenceId: number,
    requirementId: number,
    quantity: number,
  ) => Promise<boolean>;
  onAssignmentsUpdated: () => void | Promise<void>;
}

export const OccurrenceMinistryModal = ({
  open,
  occurrence,
  configuration,
  ministryName,
  saving,
  onClose,
  onAddRequirement,
  onUpdateRequirement,
  onAssignmentsUpdated,
}: Props) => {
  const [selectedFunction, setSelectedFunction] = useState("");
  const [quantity, setQuantity] = useState("1");

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !saving) onClose();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, saving, onClose]);

  if (!open) return null;

  const configuredFunctionIds = configuration.requirements.map(
    (requirement) => requirement.function,
  );

  const availableFunctions = configuration.functions.filter(
    (func) =>
      func.is_active && !configuredFunctionIds.includes(func.id),
  );

  const handleAddRequirement = async () => {
    const functionId = Number(selectedFunction);
    const amount = Number(quantity);

    if (
      !functionId ||
      !Number.isInteger(amount) ||
      amount < 1
    ) {
      return;
    }

    const success = await onAddRequirement(
      occurrence.id,
      configuration.participation.id,
      functionId,
      amount,
    );

    if (success) {
      setSelectedFunction("");
      setQuantity("1");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-3 sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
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
                Gerenciamento do ministério
              </p>
              <h2
                id="occurrence-ministry-modal-title"
                className="mt-1 text-xl font-bold text-foreground"
              >
                {ministryName}
              </h2>
              <p className="mt-1 text-sm text-muted">
                {occurrence.name} ·{" "}
                {new Date(`${occurrence.date}T12:00:00`).toLocaleDateString("pt-BR")}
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
          <section className="rounded-xl border border-border bg-surface p-4">
            <div className="mb-3 flex items-center gap-2">
              <Plus size={17} className="text-primary" />
              <h3 className="text-sm font-semibold text-foreground">
                Adicionar função à escala
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_110px_auto]">
              <select
                value={selectedFunction}
                onChange={(event) => setSelectedFunction(event.target.value)}
                disabled={saving || availableFunctions.length === 0}
                className="min-w-0 rounded-xl border border-border bg-background px-3 py-3 text-sm text-foreground outline-none focus:border-primary"
              >
                <option value="">Selecione uma função</option>
                {availableFunctions.map((func) => (
                  <option key={func.id} value={func.id}>
                    {func.name}
                  </option>
                ))}
              </select>

              <input
                type="number"
                min="1"
                step="1"
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
                disabled={saving}
                aria-label="Quantidade necessária"
                className="rounded-xl border border-border bg-background px-3 py-3 text-sm text-foreground outline-none focus:border-primary"
              />

              <button
                type="button"
                onClick={handleAddRequirement}
                disabled={
                  !selectedFunction ||
                  !Number.isInteger(Number(quantity)) ||
                  Number(quantity) < 1 ||
                  saving
                }
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-medium text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Plus size={16} />
                )}
                Adicionar
              </button>
            </div>

            {availableFunctions.length === 0 && (
              <p className="mt-2 text-xs text-muted">
                Todas as funções ativas deste ministério já foram adicionadas à ocorrência.
              </p>
            )}
          </section>

          <section className="space-y-4">
            <div>
              <h3 className="text-base font-semibold text-foreground">
                Funções e integrantes
              </h3>
              <p className="mt-1 text-sm text-muted">
                Defina a quantidade necessária e selecione os integrantes de cada função.
              </p>
            </div>

            {configuration.requirements.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-8 text-center">
                <Settings2 size={30} className="mx-auto text-muted" />
                <p className="mt-3 text-sm font-medium text-foreground">
                  Nenhuma função configurada
                </p>
                <p className="mt-1 text-xs text-muted">
                  Adicione uma função para começar a montar a equipe.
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
                      saving={saving}
                      onSave={(amount) =>
                        onUpdateRequirement(
                          occurrence.id,
                          requirement.id,
                          amount,
                        )
                      }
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
  saving: boolean;
  onSave: (quantity: number) => Promise<boolean>;
  onAssignmentsUpdated: () => void | Promise<void>;
}

const RequirementCard = ({
  requirement,
  functionName,
  functionIsActive,
  saving,
  onSave,
  onAssignmentsUpdated,
}: RequirementCardProps) => {
  const [quantity, setQuantity] = useState(String(requirement.quantity));

  useEffect(() => {
    setQuantity(String(requirement.quantity));
  }, [requirement.quantity]);

  const amount = Number(quantity);
  const isValid = Number.isInteger(amount) && amount >= 1;
  const hasChanged = amount !== requirement.quantity;

  const handleSave = async () => {
    if (!isValid || !hasChanged) return;
    await onSave(amount);
  };

  return (
    <article className="overflow-hidden rounded-xl border border-border bg-surface">
      <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h4 className="font-semibold text-foreground">{functionName}</h4>
          {!functionIsActive && (
            <p className="mt-1 text-xs text-muted">
              Função desativada. A configuração e o histórico foram preservados.
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <label
            className="text-xs text-muted"
            htmlFor={`requirement-quantity-${requirement.id}`}
          >
            Vagas
          </label>
          <input
            id={`requirement-quantity-${requirement.id}`}
            type="number"
            min="1"
            step="1"
            value={quantity}
            onChange={(event) => setQuantity(event.target.value)}
            className="w-20 rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
          />
          <button
            type="button"
            onClick={handleSave}
            disabled={!isValid || !hasChanged || saving}
            className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground hover:bg-background disabled:cursor-not-allowed disabled:opacity-40"
          >
            {saving ? (
              <Loader2 size={15} className="animate-spin" />
            ) : (
              <Save size={15} />
            )}
            Salvar
          </button>
        </div>
      </div>

      <div className="border-t border-border p-4">
        <OccurrenceAssignmentsPanel
          requirementId={requirement.id}
          functionName={functionName}
          onUpdated={onAssignmentsUpdated}
        />
      </div>
    </article>
  );
};
