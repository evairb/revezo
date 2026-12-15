import { useEffect, useState } from "react";
import {
  CalendarDays,
  Clock,
  Loader2,
  Plus,
  Pencil,
  Trash2,
  X,
} from "lucide-react";

import {
  createUnavailability,
  deleteUnavailability,
  getMyUnavailabilities,
  updateUnavailability,
} from "../service";

import type {
  Unavailability,
  UnavailabilityPayload,
} from "../types";

const emptyForm = {
  date: "",
  is_all_day: true,
  start_time: "",
  end_time: "",
};

const formatDate = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString("pt-BR");

const formatTime = (time: string | null) =>
  time ? time.slice(0, 5) : "";

export const MyAvailabilityPage = () => {
  const [items, setItems] = useState<Unavailability[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadItems = async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await getMyUnavailabilities();
      setItems(data);
    } catch {
      setError("Não foi possível carregar suas indisponibilidades.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadItems();
  }, []);

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const handleEdit = (item: Unavailability) => {
    setEditingId(item.id);

    setForm({
      date: item.date,
      is_all_day: item.is_all_day,
      start_time: item.start_time ? formatTime(item.start_time) : "",
      end_time: item.end_time ? formatTime(item.end_time) : "",
    });
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setSaving(true);
    setError(null);

    const payload: UnavailabilityPayload = {
      date: form.date,
      is_all_day: form.is_all_day,
      start_time: form.is_all_day ? null : form.start_time,
      end_time: form.is_all_day ? null : form.end_time,
    };

    try {
      if (editingId) {
        await updateUnavailability(editingId, payload);
      } else {
        await createUnavailability(payload);
      }

      resetForm();
      await loadItems();
    } catch {
      setError("Não foi possível salvar a indisponibilidade. Confira os dados.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: Unavailability) => {
    const confirmed = window.confirm(
      `Deseja remover a indisponibilidade de ${formatDate(item.date)}?`,
    );

    if (!confirmed) return;

    try {
      await deleteUnavailability(item.id);
      await loadItems();
    } catch {
      setError("Não foi possível remover a indisponibilidade.");
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-7">
      <div>
        <h1 className="text-3xl font-bold text-foreground">
          Minha disponibilidade
        </h1>

        <p className="mt-2 text-sm text-muted">
          Informe os dias e horários em que você não poderá participar das
          escalas.
        </p>

        <p className="mt-2 text-sm font-medium text-primary">
          Suas indisponibilidades são globais e valem para todas as igrejas
          e ministérios dos quais você participa.
        </p>
      </div>

      <section className="rounded-xl border border-border bg-surface p-5">
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-foreground">
            {editingId ? "Editar indisponibilidade" : "Nova indisponibilidade"}
          </h2>

          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg p-2 text-muted hover:bg-background"
              title="Cancelar edição"
            >
              <X size={18} />
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-medium text-foreground">
              Data
            </label>

            <input
              type="date"
              required
              value={form.date}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  date: event.target.value,
                }))
              }
              className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              checked={form.is_all_day}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  is_all_day: event.target.checked,
                  start_time: "",
                  end_time: "",
                }))
              }
              className="h-4 w-4 accent-primary"
            />

            <span className="text-sm font-medium text-foreground">
              Indisponível durante todo o dia
            </span>
          </label>

          {!form.is_all_day && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-foreground">
                  Horário inicial
                </label>

                <input
                  type="time"
                  required
                  value={form.start_time}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      start_time: event.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-foreground">
                  Horário final
                </label>

                <input
                  type="time"
                  required
                  value={form.end_time}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      end_time: event.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
                />
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
          >
            {saving ? (
              <Loader2 size={17} className="animate-spin" />
            ) : (
              <Plus size={17} />
            )}

            {editingId ? "Salvar alterações" : "Adicionar indisponibilidade"}
          </button>
        </form>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-foreground">
          Indisponibilidades cadastradas
        </h2>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted">
            <Loader2 size={20} className="animate-spin" />
            Carregando...
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-xl border border-border bg-surface p-8 text-center">
            <CalendarDays size={32} className="mx-auto text-muted" />
            <p className="mt-3 font-medium text-foreground">
              Nenhuma indisponibilidade cadastrada
            </p>
            <p className="mt-1 text-sm text-muted">
              Quando necessário, informe aqui os dias e horários em que não
              poderá participar.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((item) => (
              <article
                key={item.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-surface p-5 sm:flex-row sm:items-center"
              >
                <div className="space-y-2">
                  <p className="flex items-center gap-2 font-semibold text-foreground">
                    <CalendarDays size={17} />
                    {formatDate(item.date)}
                  </p>

                  <p className="flex items-center gap-2 text-sm text-muted">
                    <Clock size={16} />

                    {item.is_all_day
                      ? "Dia inteiro"
                      : `${formatTime(item.start_time)} às ${formatTime(item.end_time)}`}
                  </p>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleEdit(item)}
                    className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm text-foreground hover:bg-background"
                  >
                    <Pencil size={15} />
                    Editar
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(item)}
                    className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                  >
                    <Trash2 size={15} />
                    Remover
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};