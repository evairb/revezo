
import { useEffect, useState } from "react";
import {
  Plus,
  Save,
  Loader2,
  Settings2,
} from "lucide-react";

import { useOccurrenceConfiguration } from "../hooks/useOccurrenceConfiguration";
import { OccurrenceAssignmentsPanel } from "./OccurrenceAssignmentsPanel";

import type { ServiceOccurrence } from "../types";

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
    addRequirement,
    updateRequirement,
  } = useOccurrenceConfiguration();

  const [selectedMinistry, setSelectedMinistry] = useState("");

  useEffect(() => {
    void loadConfiguration(occurrence.id);
  }, [occurrence.id, loadConfiguration]);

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

    if (success) {
      setSelectedMinistry("");
    }
  };

  return (
    <div className="mt-4 rounded-xl border border-border bg-background p-5">
      <div className="mb-5 flex items-center gap-2">
        <Settings2 size={19} className="text-primary" />

        <h4 className="font-semibold text-foreground">
          Configuração de ministérios
        </h4>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted">
          <Loader2 size={18} className="animate-spin" />
          Carregando configurações...
        </div>
      ) : (
        <>
          <div className="mb-5 rounded-xl border border-border bg-surface p-4">
            <h5 className="mb-3 text-sm font-semibold text-foreground">
              Adicionar ministério
            </h5>

            <div className="flex flex-col gap-3 sm:flex-row">
              <select
                value={selectedMinistry}
                onChange={(event) =>
                  setSelectedMinistry(event.target.value)
                }
                disabled={saving || availableOptions.length === 0}
                className="min-w-0 flex-1 rounded-xl border border-border bg-background px-3 py-3 text-sm text-foreground outline-none focus:border-primary"
              >
                <option value="">
                  Selecione um ministério
                </option>

                {availableOptions.map((ministry) => (
                  <option
                    key={ministry.id}
                    value={ministry.id}
                  >
                    {ministry.name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={handleAddMinistry}
                disabled={!selectedMinistry || saving}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-medium text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? (
                  <Loader2 size={17} className="animate-spin" />
                ) : (
                  <Plus size={17} />
                )}

                Adicionar
              </button>
            </div>

            {availableOptions.length === 0 && (
              <p className="mt-2 text-xs text-muted">
                Todos os ministérios disponíveis já foram adicionados.
              </p>
            )}
          </div>

          {configurations.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-6 text-center">
              <p className="text-sm text-muted">
                Nenhum ministério configurado nesta ocorrência.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {configurations.map((configuration) => {
                const ministryName =
                  availableMinistries.find(
                    (item) =>
                      item.id === configuration.participation.ministry,
                  )?.name ??
                  `Ministério ${configuration.participation.ministry}`;

                const availableFunctions =
                  configuration.functions.filter(
                    (func) =>
                      func.is_active &&
                      !configuration.requirements.some(
                        (item) => item.function === func.id,
                      ),
                  );

                return (
                  <MinistryConfigurationCard
                    key={configuration.participation.id}
                    occurrenceId={occurrence.id}
                    ministryName={ministryName}
                    occurrenceMinistryId={
                      configuration.participation.id
                    }
                    requirements={configuration.requirements}
                    functions={configuration.functions}
                    availableFunctions={availableFunctions}
                    saving={saving}
                    onAddRequirement={addRequirement}
                    onUpdateRequirement={updateRequirement}
                  />
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
};

interface MinistryCardProps {
  occurrenceId: number;
  ministryName: string;
  occurrenceMinistryId: number;
  requirements: {
    id: number;
    function: number;
    quantity: number;
  }[];
  functions: {
    id: number;
    name: string;
    is_active: boolean;
  }[];
  availableFunctions: {
    id: number;
    name: string;
    is_active: boolean;
  }[];
  saving: boolean;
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
}

const MinistryConfigurationCard = ({
  occurrenceId,
  ministryName,
  occurrenceMinistryId,
  requirements,
  functions,
  availableFunctions,
  saving,
  onAddRequirement,
  onUpdateRequirement,
}: MinistryCardProps) => {
  const [selectedFunction, setSelectedFunction] = useState("");
  const [quantity, setQuantity] = useState("1");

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
      occurrenceId,
      occurrenceMinistryId,
      functionId,
      amount,
    );

    if (success) {
      setSelectedFunction("");
      setQuantity("1");
    }
  };

  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <h5 className="font-semibold text-foreground">
        {ministryName}
      </h5>

      <div className="mt-4 space-y-3">
        {requirements.length === 0 ? (
          <p className="text-sm text-muted">
            Nenhuma função configurada para este ministério.
          </p>
        ) : (
          requirements.map((requirement) => (
            <RequirementRow
              key={requirement.id}
              occurrenceId={occurrenceId}
              functionId={requirement.function}
              requirement={requirement}
              functionName={
                functions.find(
                  (item) => item.id === requirement.function,
                )?.name ?? "Função não encontrada"
              }
              functionIsActive={
                functions.find(
                  (item) => item.id === requirement.function,
                )?.is_active ?? false
              }
              saving={saving}
              onSave={(amount) =>
                onUpdateRequirement(
                  occurrenceId,
                  requirement.id,
                  amount,
                )
              }
            />
          ))
        )}
      </div>

      <div className="mt-5 border-t border-border pt-4">
        <h6 className="mb-3 text-sm font-medium text-foreground">
          Adicionar função
        </h6>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_100px_auto]">
          <select
            value={selectedFunction}
            onChange={(event) =>
              setSelectedFunction(event.target.value)
            }
            disabled={saving || availableFunctions.length === 0}
            className="min-w-0 rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary"
          >
            <option value="">
              Selecione uma função
            </option>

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
            className="rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary"
            aria-label="Quantidade necessária"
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
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus size={16} />
            Adicionar
          </button>
        </div>

        {availableFunctions.length === 0 && (
          <p className="mt-2 text-xs text-muted">
            Não existem outras funções ativas disponíveis para adicionar.
          </p>
        )}
      </div>
    </div>
  );
};

interface RequirementRowProps {
  requirement: {
    id: number;
    quantity: number;
  };
  functionName: string;
  functionIsActive: boolean;
  saving: boolean;
  onSave: (quantity: number) => Promise<boolean>;
}

const RequirementRow = ({
  occurrenceId,
  functionId,
  requirement,
  functionName,
  functionIsActive,
  saving,
  onSave,
}: RequirementRowProps) => {
  const [quantity, setQuantity] = useState(
    String(requirement.quantity),
  );

  useEffect(() => {
    setQuantity(String(requirement.quantity));
  }, [requirement.quantity]);

  const amount = Number(quantity);

  const isValid =
    Number.isInteger(amount) && amount >= 1;

  const hasChanged = amount !== requirement.quantity;

  const handleSave = async () => {
    if (!isValid || !hasChanged) return;

    await onSave(amount);
  };

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-background p-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="text-sm font-medium text-foreground">
          {functionName}
        </p>

        {!functionIsActive && (
          <p className="mt-1 text-xs text-muted">
            Função desativada — configuração histórica preservada.
          </p>
        )}
      </div>

      <div className="flex items-center gap-2">
        <input
          type="number"
          min="1"
          step="1"
          value={quantity}
          onChange={(event) => setQuantity(event.target.value)}
          className="w-20 rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
          aria-label={`Quantidade necessária para ${functionName}`}
        />

        <button
          type="button"
          onClick={handleSave}
          disabled={!isValid || !hasChanged || saving}
          className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground transition hover:bg-background disabled:cursor-not-allowed disabled:opacity-40"
        >
          {saving ? (
            <Loader2 size={15} className="animate-spin" />
          ) : (
            <Save size={15} />
          )}

          Salvar
        </button>
      </div>

      <OccurrenceAssignmentsPanel
        requirementId={requirement.id}
        functionName={functionName}
      />
    </div>
  );
};
