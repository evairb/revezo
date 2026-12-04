
import { useEffect, useState } from "react";
import {
  Plus,
  Search,
  CalendarDays,
  Clock,
  Pencil,
  Power,
  Loader2,
  Copy,
  Settings2,
} from "lucide-react";

import { useServices } from "../hooks/useServices";
import { ServiceFormModal } from "../components/ServiceFormModal";
import { WEEKDAYS, type Service } from "../types";
import { DuplicateServiceModal } from "../components/DuplicateServiceModal";
import { useChurchContext } from "../../../app/providers/ChurchProvider";
import { getMinistries } from "../../ministries/service";
import { ServiceConfigurationPanel } from "../../schedules/components/ServiceConfigurationPanel";

const formatTime = (time: string) => time.slice(0, 5);

const formatDate = (date: string | null) => {
  if (!date) return "-";

  return new Date(`${date}T12:00:00`).toLocaleDateString("pt-BR");
};

export const ServicesPage = () => {
  const {
    services,
    filters,
    isLoading,
    isSaving,
    error,
    canManageServices,
    addService,
    editService,
    changeServiceStatus,
    updateFilters,
    duplicateExistingService,
  } = useServices();

  const { activeChurch } = useChurchContext();

  const [selectedServiceConfiguration, setSelectedServiceConfiguration] =
    useState<Service | null>(null);

  const [availableMinistries, setAvailableMinistries] = useState<
    { id: number; name: string }[]
  >([]);

  const canManageConfigurations =
    activeChurch?.role === "master" ||
    activeChurch?.role === "admin" ||
    activeChurch?.is_ministry_admin === true;

  useEffect(() => {
    const loadAvailableMinistries = async () => {
      if (!activeChurch || !canManageConfigurations) {
        setAvailableMinistries([]);
        return;
      }

      if (activeChurch.role === "master" || activeChurch.role === "admin") {
        try {
          const response = await getMinistries(activeChurch.id);

          setAvailableMinistries(
            response.results
              .filter((ministry) => ministry.is_active)
              .map((ministry) => ({
                id: ministry.id,
                name: ministry.name,
              })),
          );
        } catch {
          setAvailableMinistries([]);
        }

        return;
      }

      setAvailableMinistries(
        activeChurch.administered_ministries,
      );
    };

    void loadAvailableMinistries();
  }, [activeChurch, canManageConfigurations]);

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [statusLoading, setStatusLoading] = useState<number | null>(null);
  const [serviceToDuplicate, setServiceToDuplicate] =
    useState<Service | null>(null);

  const openCreateModal = () => {
    setSelectedService(null);
    setModalOpen(true);
  };

  const openEditModal = (service: Service) => {
    setSelectedService(service);
    setModalOpen(true);
  };

  const closeModal = () => {
    if (isSaving) return;

    setModalOpen(false);
    setSelectedService(null);
  };

  const handleSubmit = async (
    data: Parameters<typeof addService>[0],
  ) => {
    if (selectedService) {
      return editService(selectedService.id, data);
    }

    return addService(data);
  };

  const handleDuplicate = async (date?: string) => {
    if (!serviceToDuplicate) return false;

    return duplicateExistingService(
      serviceToDuplicate.id,
      date,
    );
  };

  const handleStatusChange = async (service: Service) => {
    const confirmed = window.confirm(
      service.is_active
        ? `Deseja realmente desativar o culto "${service.name}"?`
        : `Deseja reativar o culto "${service.name}"?`,
    );

    if (!confirmed) return;

    setStatusLoading(service.id);

    await changeServiceStatus(
      service.id,
      !service.is_active,
    );

    setStatusLoading(null);
  };

  const getSchedule = (service: Service) => {
    if (service.service_type === "fixed") {
      return WEEKDAYS.find(
        (day) => day.value === service.day_of_week,
      )?.label ?? "-";
    }

    return formatDate(service.date);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            Cultos
          </h1>

          <p className="mt-1 text-sm text-muted">
            Gerencie os cultos da igreja e suas programações.
          </p>
        </div>

        {canManageServices && (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-medium text-white transition hover:opacity-90"
          >
            <Plus size={18} />
            Novo culto
          </button>
        )}
      </div>

      <div className="rounded-2xl border border-border bg-surface p-4">
        <div className="grid gap-3 md:grid-cols-3">
          <div className="relative">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
            />

            <input
              type="text"
              value={filters.search ?? ""}
              onChange={(event) =>
                updateFilters({ search: event.target.value })
              }
              placeholder="Buscar culto..."
              className="w-full rounded-xl border border-border bg-background py-3 pl-10 pr-3 text-sm text-foreground outline-none focus:border-primary"
            />
          </div>

          <select
            value={filters.service_type ?? "all"}
            onChange={(event) =>
              updateFilters({
                service_type: event.target.value as
                  | "fixed"
                  | "special"
                  | "all",
              })
            }
            className="rounded-xl border border-border bg-background px-3 py-3 text-sm text-foreground outline-none focus:border-primary"
          >
            <option value="all">Todos os tipos</option>
            <option value="fixed">Fixos</option>
            <option value="special">Especiais</option>
          </select>

          {canManageServices && (
            <select
              value={filters.status ?? "active"}
              onChange={(event) =>
                updateFilters({
                  status: event.target.value as
                    | "active"
                    | "inactive"
                    | "all",
                })
              }
              className="rounded-xl border border-border bg-background px-3 py-3 text-sm text-foreground outline-none focus:border-primary"
            >
              <option value="active">Ativos</option>
              <option value="inactive">Inativos</option>
              <option value="all">Todos</option>
            </select>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 className="font-semibold text-foreground">
            Lista de cultos
          </h2>

          <span className="text-sm text-muted">
            {services.length}{" "}
            {services.length === 1 ? "culto" : "cultos"}
          </span>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center gap-2 p-12 text-muted">
            <Loader2 size={20} className="animate-spin" />
            Carregando cultos...
          </div>
        ) : services.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center">
            <CalendarDays size={36} className="mb-3 text-muted" />

            <h3 className="font-semibold text-foreground">
              Nenhum culto encontrado
            </h3>

            <p className="mt-1 text-sm text-muted">
              Não existem cultos para os filtros selecionados.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {services.map((service) => (
              <div
                key={service.id}
                className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-foreground">
                      {service.name}
                    </h3>

                    <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                      {service.service_type === "fixed"
                        ? "Fixo"
                        : "Especial"}
                    </span>

                    {!service.is_active && (
                      <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600">
                        Inativo
                      </span>
                    )}
                  </div>

                  {service.description && (
                    <p className="text-sm text-muted">
                      {service.description}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-4 text-sm text-muted">
                    <span className="inline-flex items-center gap-2">
                      <CalendarDays size={16} />
                      {getSchedule(service)}
                    </span>

                    <span className="inline-flex items-center gap-2">
                      <Clock size={16} />
                      {formatTime(service.time)}
                    </span>
                  </div>
                </div>
                {canManageConfigurations && (
                  <div className="flex items-center">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedServiceConfiguration(
                          selectedServiceConfiguration?.id === service.id
                            ? null
                            : service,
                        )
                      }
                      className={`rounded-lg border border-border p-2 transition hover:bg-surface hover:text-foreground ${selectedServiceConfiguration?.id === service.id
                          ? "bg-primary/10 text-primary"
                          : "text-muted"
                        }`}
                      title="Configurar padrão do culto"
                    >
                      <Settings2 size={18} />
                    </button>
                  </div>
                )}

                {canManageServices && (
                  <div className="flex items-center gap-2">
                    {canManageConfigurations && (
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedServiceConfiguration(
                            selectedServiceConfiguration?.id === service.id
                              ? null
                              : service,
                          )
                        }
                        className={`rounded-lg border border-border p-2 transition hover:bg-surface hover:text-foreground ${selectedServiceConfiguration?.id === service.id
                          ? "bg-primary/10 text-primary"
                          : "text-muted"
                          }`}
                        title="Configurar padrão do culto"
                      >
                        <Settings2 size={18} />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openEditModal(service)}
                      className="rounded-lg border border-border p-2 text-muted transition hover:bg-surface hover:text-foreground"
                      title="Editar culto"
                    >
                      <Pencil size={18} />
                    </button>

                    <button
                      type="button"
                      onClick={() => setServiceToDuplicate(service)}
                      className="rounded-lg border border-border p-2 text-muted transition hover:bg-surface hover:text-foreground"
                      title="Duplicar culto"
                    >
                      <Copy size={18} />
                    </button>

                    <button
                      type="button"
                      disabled={
                        isSaving || statusLoading === service.id
                      }
                      onClick={() => handleStatusChange(service)}
                      title={
                        service.is_active
                          ? "Desativar culto"
                          : "Reativar culto"
                      }
                      className="rounded-lg border border-border p-2 text-muted transition hover:bg-surface hover:text-foreground disabled:opacity-50"
                    >
                      {statusLoading === service.id ? (
                        <Loader2 size={18} className="animate-spin" />
                      ) : (
                        <Power size={18} />
                      )}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
      {selectedServiceConfiguration && canManageConfigurations && (
        <ServiceConfigurationPanel
          serviceId={selectedServiceConfiguration.id}
          serviceName={selectedServiceConfiguration.name}
          availableMinistries={availableMinistries}
        />
      )}

      {modalOpen && (
        <ServiceFormModal
          service={selectedService}
          isSaving={isSaving}
          onClose={closeModal}
          onSubmit={handleSubmit}
        />
      )}

      {serviceToDuplicate && (
        <DuplicateServiceModal
          service={serviceToDuplicate}
          isSaving={isSaving}
          onClose={() => setServiceToDuplicate(null)}
          onSubmit={handleDuplicate}
        />
      )}
    </div>
  );
};
