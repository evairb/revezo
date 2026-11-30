
import { useEffect, useState, type FormEvent } from "react";
import { X, Loader2 } from "lucide-react";

import type { Service, ServicePayload, ServiceType } from "../types";
import { WEEKDAYS } from "../types";

interface ServiceFormModalProps {
  service?: Service | null;
  isSaving: boolean;
  onClose: () => void;
  onSubmit: (data: Omit<ServicePayload, "church">) => Promise<boolean>;
}

const getToday = () => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

export const ServiceFormModal = ({
  service,
  isSaving,
  onClose,
  onSubmit,
}: ServiceFormModalProps) => {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [serviceType, setServiceType] = useState<ServiceType>("fixed");
  const [dayOfWeek, setDayOfWeek] = useState("6");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("19:00");

  useEffect(() => {
    if (service) {
      setName(service.name);
      setDescription(service.description ?? "");
      setServiceType(service.service_type);
      setDayOfWeek(String(service.day_of_week ?? 6));
      setDate(service.date ?? "");
      setTime(service.time.slice(0, 5));
    } else {
      setName("");
      setDescription("");
      setServiceType("fixed");
      setDayOfWeek("6");
      setDate("");
      setTime("19:00");
    }
  }, [service]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const payload: Omit<ServicePayload, "church"> = {
      name: name.trim(),
      description: description.trim(),
      service_type: serviceType,
      time,
      day_of_week: serviceType === "fixed" ? Number(dayOfWeek) : null,
      date: serviceType === "special" ? date : null,
    };

    const success = await onSubmit(payload);

    if (success) {
      onClose();
    }
  };

  const dateMin =
    service?.date === date ? undefined : getToday();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-border bg-background shadow-xl">
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              {service ? "Editar culto" : "Novo culto"}
            </h2>
            <p className="mt-1 text-sm text-muted">
              Preencha as informações do culto.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="rounded-lg p-2 text-muted transition hover:bg-surface hover:text-foreground"
            aria-label="Fechar"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">
              Nome do culto *
            </label>
            <input
              required
              maxLength={150}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Ex.: Culto de domingo"
              className="w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">
              Descrição
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Informações adicionais (opcional)"
              className="w-full resize-none rounded-xl border border-border bg-surface px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">
              Tipo de culto *
            </label>
            <select
              value={serviceType}
              disabled={Boolean(service)}
              onChange={(event) =>
                setServiceType(event.target.value as ServiceType)
              }
              className="w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm text-foreground outline-none focus:border-primary disabled:cursor-not-allowed disabled:opacity-60"
            >
              <option value="fixed">Fixo</option>
              <option value="special">Especial</option>
            </select>
            {service && (
              <p className="text-xs text-muted">
                O tipo não pode ser alterado após o cadastro.
              </p>
            )}
          </div>

          {serviceType === "fixed" ? (
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">
                Dia da semana *
              </label>
              <select
                required
                value={dayOfWeek}
                onChange={(event) => setDayOfWeek(event.target.value)}
                className="w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
              >
                {WEEKDAYS.map((weekday) => (
                  <option key={weekday.value} value={weekday.value}>
                    {weekday.label}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">
                Data do culto *
              </label>
              <input
                type="date"
                required
                min={dateMin}
                value={date}
                onChange={(event) => setDate(event.target.value)}
                className="w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
              />
              <p className="text-xs text-muted">
                Cultos especiais devem ser cadastrados para uma data futura.
              </p>
            </div>
          )}

          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">
              Horário *
            </label>
            <input
              type="time"
              required
              value={time}
              onChange={(event) => setTime(event.target.value)}
              className="w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
            />
          </div>

          <div className="flex justify-end gap-3 border-t border-border pt-5">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="rounded-xl border border-border px-4 py-2.5 text-sm font-medium text-foreground transition hover:bg-surface disabled:opacity-50"
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-60"
            >
              {isSaving && <Loader2 size={16} className="animate-spin" />}
              {service ? "Salvar alterações" : "Cadastrar culto"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
