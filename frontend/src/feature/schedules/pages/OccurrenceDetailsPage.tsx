
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  Loader2,
  AlertCircle,
} from "lucide-react";

import { useChurchContext } from "../../../app/providers/ChurchProvider";
import { useServiceOccurrences } from "../hooks/useServiceOccurrences";
import { getMinistries } from "../../ministries/service";
import { OccurrenceConfigurationPanel } from "../components/OccurrenceConfigurationPanel";
import { WEEKDAYS } from "../../services/types";
import { PublishedOccurrenceSchedule } from "../components/PublishedOccurrenceSchedule";

interface MinistryOption {
  id: number;
  name: string;
}

const formatDate = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString("pt-BR");

const formatTime = (time: string) => time.slice(0, 5);

export const OccurrenceDetailsPage = () => {
  const { occurrenceId } = useParams();
  const { activeChurch } = useChurchContext();

  const {
    occurrences,
    loading: loadingOccurrences,
    error: occurrencesError,
  } = useServiceOccurrences(activeChurch?.id);

  const [availableMinistries, setAvailableMinistries] =
    useState<MinistryOption[]>([]);

  const [loadingMinistries, setLoadingMinistries] = useState(false);
  const [ministriesError, setMinistriesError] = useState<string | null>(null);

  const canManage =
    activeChurch?.role === "master" ||
    activeChurch?.role === "admin" ||
    Boolean(activeChurch?.is_ministry_admin);

  const occurrence = occurrences.find(
    (item) => item.id === Number(occurrenceId),
  );

  useEffect(() => {
    let cancelled = false;

    setAvailableMinistries([]);
    setMinistriesError(null);

    if (!activeChurch || !canManage) {
      setLoadingMinistries(false);
      return;
    }

    if (activeChurch.role === "master" || activeChurch.role === "admin") {
      setLoadingMinistries(true);

      getMinistries(activeChurch.id)
        .then((response) => {
          if (cancelled) return;

          setAvailableMinistries(
            response.results
              .filter((ministry) => ministry.is_active)
              .map((ministry) => ({
                id: ministry.id,
                name: ministry.name,
              })),
          );
        })
        .catch(() => {
          if (!cancelled) {
            setMinistriesError(
              "Não foi possível carregar os ministérios da igreja.",
            );
          }
        })
        .finally(() => {
          if (!cancelled) setLoadingMinistries(false);
        });
    } else {
      setAvailableMinistries(
        (activeChurch.administered_ministries ?? []).map((ministry) => ({
          id: ministry.id,
          name: ministry.name,
        })),
      );
      setLoadingMinistries(false);
    }

    return () => {
      cancelled = true;
    };
  }, [activeChurch, canManage]);

  if (!activeChurch) {
    return (
      <div className="rounded-xl border border-border bg-surface p-8 text-center">
        <AlertCircle size={34} className="mx-auto text-muted" />
        <h2 className="mt-3 font-semibold">Nenhuma igreja selecionada</h2>
      </div>
    );
  }

  if (loadingOccurrences) {
    return (
      <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted">
        <Loader2 size={20} className="animate-spin" />
        Carregando ocorrência...
      </div>
    );
  }

  if (occurrencesError || !occurrence) {
    return (
      <div className="space-y-4">
        <Link
          to="/escalas"
          className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
        >
          <ArrowLeft size={17} />
          Voltar para escalas
        </Link>

        <div className="rounded-xl border border-border bg-surface p-8 text-center">
          <AlertCircle size={34} className="mx-auto text-muted" />
          <h2 className="mt-3 font-semibold text-foreground">
            Ocorrência não encontrada
          </h2>
          <p className="mt-2 text-sm text-muted">
            Não foi possível localizar essa ocorrência nesta igreja.
          </p>
        </div>
      </div>
    );
  }

  const weekday =
    occurrence.day_of_week === null
      ? null
      : WEEKDAYS.find((item) => item.value === occurrence.day_of_week)?.label;

  return (
    <div className="space-y-6">
      <Link
        to="/escalas"
        className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
      >
        <ArrowLeft size={17} />
        Voltar para escalas
      </Link>

      <header className="rounded-xl border border-border bg-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-primary">
              {activeChurch.name}
            </p>
            <h1 className="mt-1 text-2xl font-bold text-foreground">
              {occurrence.name}
            </h1>
            <p className="mt-2 text-sm text-muted">
              Gerenciamento da escala desta ocorrência.
            </p>
          </div>

          <span className="rounded-full bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary">
            {occurrence.service_type === "fixed" ? "Culto fixo" : "Culto especial"}
          </span>
        </div>

        {occurrence.description && (
          <p className="mt-4 border-t border-border pt-4 text-sm text-muted">
            {occurrence.description}
          </p>
        )}

        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-3 border-t border-border pt-4 text-sm text-muted">
          <span className="inline-flex items-center gap-2">
            <CalendarDays size={17} />
            {formatDate(occurrence.date)}
            {weekday ? ` · ${weekday}` : ""}
          </span>
          <span className="inline-flex items-center gap-2">
            <Clock size={17} />
            {formatTime(occurrence.time)}
          </span>
        </div>
      </header>

      {canManage ? (
        loadingMinistries ? (
          <div className="flex items-center gap-2 py-8 text-sm text-muted">
            <Loader2 size={18} className="animate-spin" />
            Carregando ministérios...
          </div>
        ) : ministriesError ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {ministriesError}
          </div>
        ) : (
          <>
            <OccurrenceConfigurationPanel
              occurrence={occurrence}
              availableMinistries={availableMinistries}
            />

            <PublishedOccurrenceSchedule
              occurrenceId={occurrence.id}
            />
          </>
        )
      ) : (
        <PublishedOccurrenceSchedule
          occurrenceId={occurrence.id}
        />
      )}
    </div>
  );
};
