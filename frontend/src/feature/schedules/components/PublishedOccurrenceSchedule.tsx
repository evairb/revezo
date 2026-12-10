import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  XCircle,
  Clock,
  Loader2,
  Users,
  AlertCircle,
} from "lucide-react";

import {
  getPublishedOccurrenceSchedule,
  respondToOccurrenceAssignment,
} from "../service";

import type { PublishedOccurrenceSchedule as PublishedScheduleData } from "../types";

interface Props {
  occurrenceId: number;
}

const formatDate = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString("pt-BR");

const formatTime = (time: string) => time.slice(0, 5);

export const PublishedOccurrenceSchedule = ({
  occurrenceId,
}: Props) => {
  const [schedule, setSchedule] = useState<PublishedScheduleData | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingAssignment, setSavingAssignment] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadSchedule = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await getPublishedOccurrenceSchedule(occurrenceId);
      setSchedule(response);
    } catch {
      setError("Não foi possível carregar a escala publicada.");
    } finally {
      setLoading(false);
    }
  }, [occurrenceId]);

  useEffect(() => {
    void loadSchedule();
  }, [loadSchedule]);

  const handleResponse = async (
    assignmentId: number,
    confirmation: "confirmed" | "declined",
  ) => {
    setSavingAssignment(assignmentId);
    setError(null);

    try {
      await respondToOccurrenceAssignment(assignmentId, confirmation);
      await loadSchedule();
    } catch {
      setError(
        "Não foi possível registrar sua resposta. Atualize a escala e tente novamente.",
      );
    } finally {
      setSavingAssignment(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted">
        <Loader2 size={19} className="animate-spin" />
        Carregando escala publicada...
      </div>
    );
  }

  if (error && !schedule) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
        <AlertCircle size={19} className="mb-2" />
        {error}
      </div>
    );
  }

  if (!schedule || schedule.ministries.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-surface p-6 text-center">
        <Users size={30} className="mx-auto text-muted" />
        <h2 className="mt-3 font-semibold text-foreground">
          Nenhuma escala publicada
        </h2>
        <p className="mt-1 text-sm text-muted">
          Ainda não há ministérios com escala publicada para esta ocorrência.
        </p>
      </div>
    );
  }

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold text-foreground">
          Escala publicada
        </h2>
        <p className="mt-1 text-sm text-muted">
          Confira as equipes e responda às suas solicitações de confirmação.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {schedule.ministries.map((ministry) => (
        <article
          key={ministry.participation_id}
          className="overflow-hidden rounded-xl border border-border bg-surface"
        >
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4">
            <div>
              <h3 className="font-semibold text-foreground">
                {ministry.ministry_name}
              </h3>
              <p className="mt-1 text-xs text-muted">
                Publicada em{" "}
                {new Date(ministry.published_at).toLocaleString("pt-BR")}
              </p>
            </div>

            <div className="rounded-lg bg-background px-3 py-2 text-xs text-muted">
              {ministry.total_filled} / {ministry.total_required} preenchidas
              {ministry.open_slots > 0 &&
                ` · ${ministry.open_slots} vaga(s) aberta(s)`}
            </div>
          </header>

          <div className="space-y-4 p-4">
            {ministry.requirements.map((requirement) => (
              <section
                key={requirement.requirement_id}
                className="space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-semibold text-foreground">
                    {requirement.function_name}
                  </h4>
                  <span className="text-xs text-muted">
                    {requirement.filled_count} / {requirement.quantity}
                  </span>
                </div>

                {requirement.assignments.length > 0 ? (
                  <div className="space-y-2">
                    {requirement.assignments.map((assignment) => (
                      <div
                        key={assignment.assignment_id}
                        className="flex flex-col gap-3 rounded-lg border border-border bg-background p-3 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div>
                          <p className="text-sm font-medium text-foreground">
                            {assignment.member_name}
                            {assignment.is_me && (
                              <span className="ml-2 text-xs text-primary">
                                Você
                              </span>
                            )}
                          </p>

                          {assignment.is_me && (
                            <ConfirmationStatus
                              status={assignment.confirmation_status}
                            />
                          )}
                        </div>

                        {assignment.is_me &&
                          assignment.confirmation_status === "pending" && (
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  void handleResponse(
                                    assignment.assignment_id,
                                    "confirmed",
                                  )
                                }
                                disabled={
                                  savingAssignment === assignment.assignment_id
                                }
                                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-medium text-white hover:opacity-90 disabled:opacity-50"
                              >
                                {savingAssignment === assignment.assignment_id ? (
                                  <Loader2 size={14} className="animate-spin" />
                                ) : (
                                  <CheckCircle2 size={14} />
                                )}
                                Confirmar
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  void handleResponse(
                                    assignment.assignment_id,
                                    "declined",
                                  )
                                }
                                disabled={
                                  savingAssignment === assignment.assignment_id
                                }
                                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-medium text-foreground hover:bg-surface disabled:opacity-50"
                              >
                                <XCircle size={14} />
                                Recusar
                              </button>
                            </div>
                          )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="rounded-lg bg-background p-3 text-xs text-muted">
                    Nenhum integrante atribuído a esta função.
                  </p>
                )}

                {requirement.open_slots > 0 && (
                  <p className="text-xs text-amber-700">
                    {requirement.open_slots} vaga(s) ainda não preenchida(s).
                  </p>
                )}
              </section>
            ))}
          </div>
        </article>
      ))}
    </section>
  );
};

const ConfirmationStatus = ({
  status,
}: {
  status: "pending" | "confirmed" | "declined" | null;
}) => {
  if (status === "confirmed") {
    return (
      <p className="mt-1 inline-flex items-center gap-1 text-xs text-green-700">
        <CheckCircle2 size={13} />
        Você confirmou sua participação
      </p>
    );
  }

  if (status === "declined") {
    return (
      <p className="mt-1 inline-flex items-center gap-1 text-xs text-red-600">
        <XCircle size={13} />
        Você recusou esta solicitação
      </p>
    );
  }

  return (
    <p className="mt-1 inline-flex items-center gap-1 text-xs text-amber-700">
      <Clock size={13} />
      Aguardando sua resposta
    </p>
  );
};