
import { useState } from "react";
import {
  CalendarDays,
  Clock,
  Loader2,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

import { useChurchContext } from "../../../app/providers/ChurchProvider";
import { useMonthlyOccurrences } from "../hooks/useMonthlyOccurrences";
import { useServiceOccurrences } from "../hooks/useServiceOccurrences";

import { WEEKDAYS } from "../../services/types";

const formatDate = (date: string) => {
  return new Date(`${date}T12:00:00`).toLocaleDateString("pt-BR");
};

const formatTime = (time: string) => {
  return time.slice(0, 5);
};

export const SchedulesPage = () => {
  const { activeChurch } = useChurchContext();

  const {
    preview,
    selectedOccurrences,
    loadingPreview,
    generating,
    error,
    generationResult,
    loadPreview,
    toggleOccurrence,
    generate,
  } = useMonthlyOccurrences();

  const {
    occurrences,
    loading: loadingOccurrences,
    error: occurrencesError,
    loadOccurrences,
  } = useServiceOccurrences(activeChurch?.id);

  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();

    return `${now.getFullYear()}-${String(
      now.getMonth() + 1,
    ).padStart(2, "0")}`;
  });

  const canGenerate =
    activeChurch?.role === "master" ||
    activeChurch?.role === "admin";

  const [year, month] = selectedMonth.split("-").map(Number);

  const isCurrentPreview =
    preview?.year === year && preview?.month === month;

  const handleLoadPreview = async () => {
    if (!activeChurch) return;

    await loadPreview(activeChurch.id, year, month);
  };

  const handleGenerate = async () => {
    if (!activeChurch || !isCurrentPreview) return;

    if (selectedOccurrences.length === 0) return;

    const confirmed = window.confirm(
      `Deseja gerar ${selectedOccurrences.length} ocorrência(s) selecionada(s)?`,
    );

    if (!confirmed) return;

    const result = await generate(activeChurch.id, year, month);

    if (result) {
      await loadOccurrences();
    }
  };

  const getWeekday = (day: number | null) => {
    if (day === null) return null;

    return WEEKDAYS.find((item) => item.value === day)?.label ?? null;
  };

  if (!activeChurch) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-8 text-center">
        <CalendarDays size={36} className="mx-auto text-muted" />

        <h2 className="mt-3 text-lg font-semibold text-foreground">
          Nenhuma igreja selecionada
        </h2>

        <p className="mt-2 text-sm text-muted">
          Selecione uma igreja para visualizar as ocorrências.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">
          Escalas
        </h1>

        <p className="mt-1 text-sm text-muted">
          Visualize os cultos programados e gerencie as ocorrências.
        </p>

        <p className="mt-1 text-sm font-medium text-primary">
          {activeChurch.name}
        </p>
      </div>

      {/* Ocorrências geradas */}

      <div className="overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="flex flex-col justify-between gap-3 border-b border-border px-5 py-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-semibold text-foreground">
              Ocorrências dos cultos
            </h2>

            <p className="mt-1 text-sm text-muted">
              Cultos que já foram gerados para esta igreja.
            </p>
          </div>

          <button
            type="button"
            onClick={loadOccurrences}
            disabled={loadingOccurrences}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-border px-4 py-2 text-sm font-medium text-foreground transition hover:bg-background disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loadingOccurrences ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <RefreshCw size={16} />
            )}

            Atualizar
          </button>
        </div>

        {occurrencesError && (
          <div className="m-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {occurrencesError}
          </div>
        )}

        {loadingOccurrences ? (
          <div className="flex items-center justify-center gap-2 p-10 text-sm text-muted">
            <Loader2 size={20} className="animate-spin" />
            Carregando ocorrências...
          </div>
        ) : occurrences.length === 0 ? (
          <div className="p-10 text-center">
            <CalendarDays size={36} className="mx-auto text-muted" />

            <h3 className="mt-3 font-semibold text-foreground">
              Nenhuma ocorrência gerada
            </h3>

            <p className="mt-1 text-sm text-muted">
              Ainda não existem ocorrências de cultos geradas para esta igreja.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {occurrences.map((occurrence) => {
              const weekday = getWeekday(occurrence.day_of_week);

              return (
                <div
                  key={occurrence.id}
                  className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-foreground">
                        {occurrence.name}
                      </h3>

                      <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                        {occurrence.service_type === "fixed"
                          ? "Fixo"
                          : "Especial"}
                      </span>
                    </div>

                    {occurrence.description && (
                      <p className="mt-1 text-sm text-muted">
                        {occurrence.description}
                      </p>
                    )}

                    <div className="mt-3 flex flex-wrap gap-4 text-sm text-muted">
                      <span className="inline-flex items-center gap-2">
                        <CalendarDays size={16} />
                        {formatDate(occurrence.date)}
                      </span>

                      <span className="inline-flex items-center gap-2">
                        <Clock size={16} />
                        {formatTime(occurrence.time)}
                      </span>

                      {weekday && <span>{weekday}</span>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {!loadingOccurrences && occurrences.length > 0 && (
          <div className="border-t border-border px-5 py-3">
            <p className="text-sm text-muted">
              {occurrences.length} ocorrência(s) encontrada(s).
            </p>
          </div>
        )}
      </div>

      {/* Geração mensal: somente administradores da igreja */}

      {canGenerate && (
        <>
          <div className="border-t border-border pt-6">
            <h2 className="text-xl font-bold text-foreground">
              Geração mensal
            </h2>

            <p className="mt-1 text-sm text-muted">
              Selecione os cultos previstos para gerar as ocorrências do mês.
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-5">
            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                type="month"
                value={selectedMonth}
                onChange={(event) =>
                  setSelectedMonth(event.target.value)
                }
                className="rounded-xl border border-border bg-background px-3 py-3 text-sm text-foreground outline-none focus:border-primary"
              />

              <button
                type="button"
                onClick={handleLoadPreview}
                disabled={loadingPreview || generating || !selectedMonth}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-medium text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loadingPreview ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <RefreshCw size={18} />
                )}

                Consultar prévia
              </button>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          {generationResult && (
            <div className="rounded-xl border border-green-500/20 bg-green-500/5 p-4">
              <div className="flex items-center gap-2 font-semibold text-green-700">
                <CheckCircle2 size={19} />
                Geração concluída
              </div>

              <p className="mt-2 text-sm text-green-700">
                {generationResult.created_count} ocorrência(s) criada(s).
              </p>

              {generationResult.already_generated_count > 0 && (
                <p className="mt-1 text-sm text-green-700">
                  {generationResult.already_generated_count} ocorrência(s)
                  já existiam e não foram duplicadas.
                </p>
              )}
            </div>
          )}

          {isCurrentPreview && (
            <div className="overflow-hidden rounded-2xl border border-border bg-surface">
              <div className="flex flex-col justify-between gap-3 border-b border-border px-5 py-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="font-semibold text-foreground">
                    Prévia das ocorrências
                  </h2>

                  <p className="mt-1 text-sm text-muted">
                    {preview.total} ocorrência(s) encontrada(s).
                  </p>
                </div>

                <span className="text-sm text-muted">
                  {selectedOccurrences.length} selecionada(s)
                </span>
              </div>

              {preview.occurrences.length === 0 ? (
                <div className="p-10 text-center">
                  <CalendarDays size={36} className="mx-auto text-muted" />

                  <h3 className="mt-3 font-semibold text-foreground">
                    Nenhum culto previsto
                  </h3>

                  <p className="mt-1 text-sm text-muted">
                    Não existem cultos ativos previstos para este mês.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {preview.occurrences.map((occurrence) => {
                    const isSelected = selectedOccurrences.some(
                      (item) =>
                        item.service_id === occurrence.service_id &&
                        item.date === occurrence.date,
                    );

                    const weekday = getWeekday(occurrence.day_of_week);

                    return (
                      <label
                        key={`${occurrence.service_id}-${occurrence.date}`}
                        className={`flex gap-4 p-5 transition ${
                          occurrence.already_generated
                            ? "cursor-not-allowed opacity-60"
                            : "cursor-pointer hover:bg-background"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          disabled={
                            occurrence.already_generated || generating
                          }
                          onChange={(event) =>
                            toggleOccurrence(
                              occurrence.service_id,
                              occurrence.date,
                              event.target.checked,
                            )
                          }
                          className="mt-1 h-4 w-4 accent-primary"
                        />

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-semibold text-foreground">
                              {occurrence.name}
                            </h3>

                            <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                              {occurrence.service_type === "fixed"
                                ? "Fixo"
                                : "Especial"}
                            </span>

                            {occurrence.already_generated && (
                              <span className="rounded-full bg-green-500/10 px-2.5 py-1 text-xs font-medium text-green-700">
                                Já gerado
                              </span>
                            )}
                          </div>

                          {occurrence.description && (
                            <p className="mt-1 text-sm text-muted">
                              {occurrence.description}
                            </p>
                          )}

                          <div className="mt-3 flex flex-wrap gap-4 text-sm text-muted">
                            <span className="inline-flex items-center gap-2">
                              <CalendarDays size={16} />
                              {formatDate(occurrence.date)}
                            </span>

                            <span className="inline-flex items-center gap-2">
                              <Clock size={16} />
                              {formatTime(occurrence.time)}
                            </span>

                            {weekday && <span>{weekday}</span>}
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              )}

              {preview.occurrences.length > 0 && (
                <div className="flex flex-col justify-between gap-3 border-t border-border p-5 sm:flex-row sm:items-center">
                  <p className="text-sm text-muted">
                    Somente as ocorrências selecionadas serão geradas.
                  </p>

                  <button
                    type="button"
                    onClick={handleGenerate}
                    disabled={
                      selectedOccurrences.length === 0 ||
                      generating ||
                      loadingPreview
                    }
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-medium text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {generating ? (
                      <Loader2 size={18} className="animate-spin" />
                    ) : (
                      <CalendarDays size={18} />
                    )}

                    Gerar ocorrências selecionadas
                  </button>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {!canGenerate && (
        <div className="flex items-start gap-3 rounded-xl border border-border bg-surface p-4">
          <AlertCircle size={20} className="mt-0.5 shrink-0 text-muted" />

          <p className="text-sm text-muted">
            A geração mensal de ocorrências está disponível apenas
            para administradores da igreja.
          </p>
        </div>
      )}
    </div>
  );
};
