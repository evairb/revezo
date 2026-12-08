
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarDays,
  Clock,
  Loader2,
  RefreshCw,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";

import { useChurchContext } from "../../../app/providers/ChurchProvider";
import { useMonthlyOccurrences } from "../hooks/useMonthlyOccurrences";
import { useServiceOccurrences } from "../hooks/useServiceOccurrences";
import { WEEKDAYS } from "../../services/types";

const formatDate = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString("pt-BR");

const formatTime = (time: string) => time.slice(0, 5);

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
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });

  const canGenerate =
    activeChurch?.role === "master" ||
    activeChurch?.role === "admin";

  const [year, month] = selectedMonth.split("-").map(Number);

  const isCurrentPreview =
    preview?.year === year && preview?.month === month;

  const getWeekday = (day: number | null) => {
    if (day === null) return null;
    return WEEKDAYS.find((item) => item.value === day)?.label ?? null;
  };

  const handleLoadPreview = async () => {
    if (!activeChurch) return;
    await loadPreview(activeChurch.id, year, month);
  };

  const handleGenerate = async () => {
    if (!activeChurch || !isCurrentPreview || selectedOccurrences.length === 0) {
      return;
    }

    const confirmed = window.confirm(
      `Deseja gerar ${selectedOccurrences.length} ocorrência(s) selecionada(s)?`,
    );

    if (!confirmed) return;

    const result = await generate(activeChurch.id, year, month);

    if (result) {
      await loadOccurrences();
    }
  };

  if (!activeChurch) {
    return (
      <div className="rounded-xl border border-border bg-surface p-8 text-center">
        <CalendarDays size={36} className="mx-auto text-muted" />
        <h2 className="mt-3 text-lg font-semibold">
          Nenhuma igreja selecionada
        </h2>
        <p className="mt-2 text-sm text-muted">
          Selecione uma igreja para visualizar as escalas.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Escalas</h1>
        <p className="mt-2 text-sm text-muted">
          Consulte as ocorrências e gerencie as equipes de cada culto.
        </p>
        <p className="mt-1 text-sm font-medium text-primary">
          {activeChurch.name}
        </p>
      </div>

      <section className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-semibold text-foreground">
              Ocorrências dos cultos
            </h2>
            <p className="mt-1 text-sm text-muted">
              Selecione um culto para administrar sua escala.
            </p>
          </div>

          <button
            type="button"
            onClick={loadOccurrences}
            disabled={loadingOccurrences}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-medium text-foreground hover:bg-background disabled:opacity-50"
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
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {occurrencesError}
          </div>
        )}

        {loadingOccurrences ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted">
            <Loader2 size={20} className="animate-spin" />
            Carregando ocorrências...
          </div>
        ) : occurrences.length === 0 ? (
          <div className="rounded-xl border border-border bg-surface p-10 text-center">
            <CalendarDays size={38} className="mx-auto text-muted" />
            <h3 className="mt-3 font-semibold text-foreground">
              Nenhuma ocorrência gerada
            </h3>
            <p className="mt-1 text-sm text-muted">
              Gere as ocorrências mensais para começar a montar as escalas.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {occurrences.map((occurrence) => {
              const weekday = getWeekday(occurrence.day_of_week);

              return (
                <article
                  key={occurrence.id}
                  className="rounded-xl border border-border bg-surface p-5 transition hover:border-primary/40"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-semibold text-foreground">
                        {occurrence.name}
                      </h3>
                      <p className="mt-1 text-xs text-muted">
                        {occurrence.service_type === "fixed" ? "Culto fixo" : "Culto especial"}
                      </p>
                    </div>

                    <span className="shrink-0 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                      {occurrence.service_type === "fixed" ? "Fixo" : "Especial"}
                    </span>
                  </div>

                  {occurrence.description && (
                    <p className="mt-3 line-clamp-2 text-sm text-muted">
                      {occurrence.description}
                    </p>
                  )}

                  <div className="mt-5 space-y-2 border-t border-border pt-4 text-sm text-muted">
                    <p className="flex items-center gap-2">
                      <CalendarDays size={16} />
                      {formatDate(occurrence.date)}
                      {weekday ? ` · ${weekday}` : ""}
                    </p>
                    <p className="flex items-center gap-2">
                      <Clock size={16} />
                      {formatTime(occurrence.time)}
                    </p>
                  </div>

                  <Link
                    to={`/escalas/${occurrence.id}`}
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-white transition hover:opacity-90"
                  >
                    Abrir escala
                    <ArrowRight size={17} />
                  </Link>
                </article>
              );
            })}
          </div>
        )}

        {!loadingOccurrences && occurrences.length > 0 && (
          <p className="text-sm text-muted">
            {occurrences.length} ocorrência(s) encontrada(s).
          </p>
        )}
      </section>

      {canGenerate && (
        <section className="space-y-4 border-t border-border pt-7">
          <div>
            <h2 className="text-xl font-semibold text-foreground">
              Geração mensal
            </h2>
            <p className="mt-1 text-sm text-muted">
              Selecione os cultos previstos para gerar as ocorrências do mês.
            </p>
          </div>

          <div className="rounded-xl border border-border bg-surface p-5">
            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                type="month"
                value={selectedMonth}
                onChange={(event) => setSelectedMonth(event.target.value)}
                className="rounded-xl border border-border bg-background px-3 py-3 text-sm text-foreground outline-none focus:border-primary"
              />

              <button
                type="button"
                onClick={handleLoadPreview}
                disabled={loadingPreview || generating || !selectedMonth}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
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
                  {generationResult.already_generated_count} ocorrência(s) já existiam e não foram duplicadas.
                </p>
              )}
            </div>
          )}

          {isCurrentPreview && preview && (
            <div className="overflow-hidden rounded-xl border border-border bg-surface">
              <div className="flex flex-col justify-between gap-2 border-b border-border px-5 py-4 sm:flex-row sm:items-center">
                <div>
                  <h3 className="font-semibold text-foreground">
                    Prévia das ocorrências
                  </h3>
                  <p className="mt-1 text-sm text-muted">
                    {preview.total} ocorrência(s) encontrada(s).
                  </p>
                </div>
                <span className="text-sm text-muted">
                  {selectedOccurrences.length} selecionada(s)
                </span>
              </div>

              {preview.occurrences.length === 0 ? (
                <div className="p-8 text-center text-sm text-muted">
                  Nenhum culto previsto para este mês.
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {preview.occurrences.map((occurrence) => {
                    const selected = selectedOccurrences.some(
                      (item) =>
                        item.service_id === occurrence.service_id &&
                        item.date === occurrence.date,
                    );

                    return (
                      <label
                        key={`${occurrence.service_id}-${occurrence.date}`}
                        className={`flex gap-4 p-5 ${
                          occurrence.already_generated
                            ? "cursor-not-allowed opacity-60"
                            : "cursor-pointer hover:bg-background"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={selected}
                          disabled={occurrence.already_generated || generating}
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
                            <span className="font-medium text-foreground">
                              {occurrence.name}
                            </span>
                            <span className="rounded-full bg-primary/10 px-2 py-1 text-xs text-primary">
                              {occurrence.service_type === "fixed" ? "Fixo" : "Especial"}
                            </span>
                            {occurrence.already_generated && (
                              <span className="rounded-full bg-green-500/10 px-2 py-1 text-xs text-green-700">
                                Já gerado
                              </span>
                            )}
                          </div>
                          {occurrence.description && (
                            <p className="mt-1 text-sm text-muted">
                              {occurrence.description}
                            </p>
                          )}
                          <div className="mt-2 flex flex-wrap gap-4 text-sm text-muted">
                            <span className="flex items-center gap-2">
                              <CalendarDays size={15} />
                              {formatDate(occurrence.date)}
                            </span>
                            <span className="flex items-center gap-2">
                              <Clock size={15} />
                              {formatTime(occurrence.time)}
                            </span>
                            {getWeekday(occurrence.day_of_week)}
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
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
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
        </section>
      )}
    </div>
  );
};
