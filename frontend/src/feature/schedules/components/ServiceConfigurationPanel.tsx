import { useEffect, useState } from "react";
import {
  Plus,
  Save,
  Loader2,
  Settings2,
} from "lucide-react";

import { useServiceConfiguration } from "../hooks/useServiceConfiguration";

interface MinistryOption {
  id: number;
  name: string;
}

interface Props {
  serviceId: number;
  serviceName: string;
  availableMinistries: MinistryOption[];
}

export const ServiceConfigurationPanel = ({
  serviceId,
  serviceName,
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
  } = useServiceConfiguration();

  const [selectedMinistry, setSelectedMinistry] = useState("");

  useEffect(() => {
    void loadConfiguration(serviceId);
  }, [serviceId, loadConfiguration]);

  const configuredMinistryIds = configurations.map(
    (item) => item.configuration.ministry,
  );

  const availableOptions = availableMinistries.filter(
    (ministry) => !configuredMinistryIds.includes(ministry.id),
  );

  const handleAddMinistry = async () => {
    if (!selectedMinistry) return;

    const success = await addMinistry(
      serviceId,
      Number(selectedMinistry),
    );

    if (success) {
      setSelectedMinistry("");
    }
  };

  return (
    <div className="mt-5 rounded-xl border border-border bg-background p-5">
      <div className="mb-2 flex items-center gap-2">
        <Settings2 size={19} className="text-primary" />

        <h3 className="font-semibold text-foreground">
          Configuração padrão
        </h3>
      </div>

      <p className="mb-5 text-sm text-muted">
        Defina os ministérios, funções e quantidades que serão
        utilizados automaticamente nas novas ocorrências de{" "}
        <strong>{serviceName}</strong>.
      </p>

      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted">
          <Loader2 size={18} className="animate-spin" />
          Carregando configuração...
        </div>
      ) : (
        <>
          <div className="mb-5 rounded-xl border border-border bg-surface p-4">
            <h4 className="mb-3 text-sm font-semibold text-foreground">
              Adicionar ministério
            </h4>

            <div className="flex flex-col gap-3 sm:flex-row">
              <select
                value={selectedMinistry}
                onChange={(event) =>
                  setSelectedMinistry(event.target.value)
                }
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
                Nenhum ministério configurado como padrão para este culto.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {configurations.map((item) => {
                const ministryName =
                  availableMinistries.find(
                    (ministry) =>
                      ministry.id === item.configuration.ministry,
                  )?.name ??
                  `Ministério ${item.configuration.ministry}`;

                const availableFunctions = item.functions.filter(
                  (func) =>
                    func.is_active &&
                    !item.requirements.some(
                      (requirement) =>
                        requirement.function === func.id,
                    ),
                );

                return (
                  <MinistryConfigurationCard
                    key={item.configuration.id}
                    serviceId={serviceId}
                    ministryName={ministryName}
                    configurationId={item.configuration.id}
                    requirements={item.requirements}
                    functions={item.functions}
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

interface MinistryConfigurationCardProps {
  serviceId: number;
  ministryName: string;
  configurationId: number;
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
    serviceId: number,
    configurationId: number,
    functionId: number,
    quantity: number,
  ) => Promise<boolean>;
  onUpdateRequirement: (
    serviceId: number,
    requirementId: number,
    quantity: number,
  ) => Promise<boolean>;
}

const MinistryConfigurationCard = ({
  serviceId,
  ministryName,
  configurationId,
  requirements,
  functions,
  availableFunctions,
  saving,
  onAddRequirement,
  onUpdateRequirement,
}: MinistryConfigurationCardProps) => {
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
      serviceId,
      configurationId,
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
      <h4 className="font-semibold text-foreground">
        {ministryName}
      </h4>

      <div className="mt-4 space-y-3">
        {requirements.length === 0 ? (
          <p className="text-sm text-muted">
            Nenhuma função configurada para este ministério.
          </p>
        ) : (
          requirements.map((requirement) => {
            const func = functions.find(
              (item) => item.id === requirement.function,
            );

            return (
              <RequirementRow
                key={requirement.id}
                requirement={requirement}
                functionName={func?.name ?? "Função não encontrada"}
                functionIsActive={func?.is_active ?? false}
                saving={saving}
                onSave={(amount) =>
                  onUpdateRequirement(
                    serviceId,
                    requirement.id,
                    amount,
                  )
                }
              />
            );
          })
        )}
      </div>

      <div className="mt-5 border-t border-border pt-4">
        <h5 className="mb-3 text-sm font-medium text-foreground">
          Adicionar função
        </h5>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_100px_auto]">
          <select
            value={selectedFunction}
            onChange={(event) =>
              setSelectedFunction(event.target.value)
            }
            disabled={saving || availableFunctions.length === 0}
            className="min-w-0 rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary"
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
  const isValid = Number.isInteger(amount) && amount >= 1;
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
            Função desativada — configuração padrão preservada.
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
          className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground transition hover:bg-surface disabled:cursor-not-allowed disabled:opacity-40"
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
  );
};