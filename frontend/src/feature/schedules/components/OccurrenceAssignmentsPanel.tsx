
import { useCallback, useEffect, useState } from "react";
import {
  UserPlus,
  UserRound,
  RefreshCw,
  X,
  Loader2,
  Users,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";

import {
  getOccurrenceAssignments,
  getOccurrenceAssignmentCandidates,
  createOccurrenceAssignment,
  replaceOccurrenceAssignment,
  cancelOccurrenceAssignment,
} from "../service";

import type {
  OccurrenceAssignment,
  OccurrenceAssignmentCandidate,
  OccurrenceAssignmentSummary,
} from "../types";

interface Props {
  requirementId: number;
  functionName: string;
  publicationStatus: "draft" | "published";
  onUpdated?: () => void | Promise<void>;
}

export const OccurrenceAssignmentsPanel = ({
  requirementId,
  functionName,
  publicationStatus,
  onUpdated,
}: Props) => {
  const [summary, setSummary] =
    useState<OccurrenceAssignmentSummary | null>(null);

  const [candidates, setCandidates] =
    useState<OccurrenceAssignmentCandidate[]>([]);

  const [selectedMembership, setSelectedMembership] = useState("");
  const [replacementTarget, setReplacementTarget] =
    useState<number | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const [assignmentsResponse, candidatesResponse] =
        await Promise.all([
          getOccurrenceAssignments(requirementId),
          getOccurrenceAssignmentCandidates(requirementId),
        ]);

      setSummary(assignmentsResponse);
      setCandidates(candidatesResponse);
    } catch {
      setError(
        "Não foi possível carregar as atribuições desta função.",
      );
    } finally {
      setLoading(false);
    }
  }, [requirementId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const refreshAfterChange = async () => {
    await loadData();
    await onUpdated?.();
  };

  const handleAdd = async () => {
    if (!selectedMembership) return;

    setSaving(true);
    setError(null);

    try {
      await createOccurrenceAssignment(
        requirementId,
        Number(selectedMembership),
      );

      setSelectedMembership("");
      await refreshAfterChange();
    } catch {
      setError(
        "Não foi possível adicionar este integrante à escala. Atualize os dados e tente novamente.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleReplace = async () => {
    if (
      replacementTarget === null ||
      !selectedMembership
    ) {
      return;
    }

    setSaving(true);
    setError(null);

    try {
      await replaceOccurrenceAssignment(
        replacementTarget,
        Number(selectedMembership),
      );

      setReplacementTarget(null);
      setSelectedMembership("");

      await refreshAfterChange();
    } catch {
      setError(
        "Não foi possível realizar a substituição. Verifique se o integrante continua elegível.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = async (assignmentId: number) => {
    const confirmed = window.confirm(
      "Deseja realmente cancelar esta atribuição? O histórico será preservado e a vaga ficará disponível.",
    );

    if (!confirmed) return;

    setSaving(true);
    setError(null);

    try {
      await cancelOccurrenceAssignment(assignmentId);

      if (replacementTarget === assignmentId) {
        setReplacementTarget(null);
      }

      await refreshAfterChange();
    } catch {
      setError(
        "Não foi possível cancelar esta atribuição. Atualize os dados e tente novamente.",
      );
    } finally {
      setSaving(false);
    }
  };

  const activeAssignments =
    summary?.assignments.filter(
      (item) => item.status === "active",
    ) ?? [];

  const historicalAssignments =
    summary?.assignments.filter(
      (item) => item.status !== "active",
    ) ?? [];

  const selectedCandidate = candidates.find(
    (item) =>
      item.membership === Number(selectedMembership),
  );

  const isReplacing = replacementTarget !== null;

  const replacementName = activeAssignments.find(
    (item) => item.id === replacementTarget,
  )?.member_name;

  const hasOpenSlots = (summary?.open_slots ?? 0) > 0;
  const canChooseCandidate = candidates.length > 0;

  const missingMember =
    hasOpenSlots && !canChooseCandidate;

  if (loading) {
    return (
      <div className="mt-3 flex items-center gap-2 py-3 text-xs text-muted">
        <Loader2 size={15} className="animate-spin" />
        Carregando integrantes...
      </div>
    );
  }

  return (
    <div className="mt-4 rounded-xl border border-border bg-surface p-4">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Users size={17} className="text-primary" />
          <h6 className="text-sm font-semibold text-foreground">
            Integrantes escalados — {functionName}
          </h6>
        </div>

        {summary && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-lg bg-background px-2.5 py-1.5 text-foreground">
              {summary.filled_count} de {summary.quantity} preenchidas
            </span>

            <span
              className={`rounded-lg px-2.5 py-1.5 ${summary.open_slots > 0
                ? "bg-amber-50 text-amber-700"
                : "bg-emerald-50 text-emerald-700"
                }`}
            >
              {summary.open_slots} vagas abertas
            </span>
          </div>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="mb-3 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700"
        >
          {error}
        </div>
      )}

      {missingMember && (
        <div
          role="status"
          className="mb-4 flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4"
        >
          <AlertTriangle
            size={19}
            className="mt-0.5 shrink-0 text-amber-700"
          />

          <div>
            <p className="text-sm font-semibold text-amber-800">
              Falta integrante para esta função
            </p>

            <p className="mt-1 text-xs leading-relaxed text-amber-800">
              Não há outros integrantes elegíveis disponíveis
              para preencher as vagas desta função.
              Verifique se existem integrantes ativos no
              ministério com esta função associada ao cadastro.
            </p>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {activeAssignments.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted">
            Nenhum integrante escalado para esta função.
          </p>
        ) : (
          activeAssignments.map((assignment) => (
            <AssignmentRow
              publicationStatus={publicationStatus}
              key={assignment.id}
              assignment={assignment}
              saving={saving}
              onReplace={() => {
                setReplacementTarget(assignment.id);
                setSelectedMembership("");
              }}
              onCancel={() =>
                void handleCancel(assignment.id)
              }
            />
          ))
        )}
      </div>

      {(hasOpenSlots && !isReplacing) || isReplacing ? (
        <div className="mt-4 border-t border-border pt-4">
          <p className="mb-2 text-xs font-medium text-foreground">
            {isReplacing
              ? `Substituir ${replacementName ?? "integrante"} por:`
              : "Adicionar integrante:"}
          </p>

          {canChooseCandidate ? (
            <div className="flex flex-col gap-2 sm:flex-row">
              <select
                value={selectedMembership}
                onChange={(event) =>
                  setSelectedMembership(event.target.value)
                }
                disabled={saving}
                className="min-w-0 flex-1 rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary"
              >
                <option value="">
                  Selecione um integrante
                </option>

                {candidates.map((candidate) => (
                  <option
                    key={candidate.membership}
                    value={candidate.membership}
                  >
                    {candidate.name} — {candidate.email}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={
                  isReplacing ? handleReplace : handleAdd
                }
                disabled={!selectedMembership || saving}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : isReplacing ? (
                  <RefreshCw size={16} />
                ) : (
                  <UserPlus size={16} />
                )}

                {isReplacing
                  ? "Confirmar troca"
                  : "Adicionar"}
              </button>

              {isReplacing && (
                <button
                  type="button"
                  onClick={() => {
                    setReplacementTarget(null);
                    setSelectedMembership("");
                  }}
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-border px-3 py-2.5 text-sm text-foreground hover:bg-background disabled:opacity-50"
                >
                  <X size={16} />
                  Voltar
                </button>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-muted">
                Não há outros integrantes elegíveis para esta função no momento.
              </p>

              {isReplacing && (
                <button
                  type="button"
                  onClick={() => {
                    setReplacementTarget(null);
                    setSelectedMembership("");
                  }}
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs text-foreground hover:bg-background disabled:opacity-50"
                >
                  <X size={14} />
                  Sair da substituição
                </button>
              )}
            </div>
          )}

          {selectedCandidate && (
            <p className="mt-2 text-xs text-muted">
              Selecionado: {selectedCandidate.name}
            </p>
          )}
        </div>
      ) : (
        <div className="mt-4 flex items-center gap-2 border-t border-border pt-4 text-xs text-emerald-700">
          <CheckCircle2 size={15} />
          {summary?.open_slots === 0
            ? "Todas as vagas desta função estão preenchidas."
            : "Não há outros integrantes elegíveis para esta função."}
        </div>
      )}

      {historicalAssignments.length > 0 && (
        <div className="mt-4 border-t border-border pt-4">
          <p className="mb-3 text-xs font-semibold text-muted">
            Histórico de alterações
          </p>

          <div className="space-y-2">
            {historicalAssignments.map((assignment) => (
              <HistoricalAssignmentRow
                key={assignment.id}
                assignment={assignment}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

interface AssignmentRowProps {
  assignment: OccurrenceAssignment;
  saving: boolean;
  publicationStatus: "draft" | "published";
  onReplace: () => void;
  onCancel: () => void;
}

const AssignmentRow = ({
  assignment,
  saving,
  publicationStatus,
  onReplace,
  onCancel,
}: AssignmentRowProps) => (
  <div className="flex flex-col gap-3 rounded-lg border border-border bg-background p-3 sm:flex-row sm:items-center sm:justify-between">
    <div className="flex min-w-0 items-center gap-2">
      <UserRound
        size={17}
        className="shrink-0 text-primary"
      />

      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-foreground">
          {assignment.member_name}
        </p>

        <p className="truncate text-xs text-muted">
          {assignment.member_email}
        </p>
        {publicationStatus === "published" && (
          <p
            className={`mt-1 text-xs font-medium ${assignment.confirmation_status === "confirmed"
                ? "text-green-700"
                : assignment.confirmation_status === "declined"
                  ? "text-red-600"
                  : "text-amber-700"
              }`}
          >
            {assignment.confirmation_status === "confirmed"
              ? "Participação confirmada"
              : assignment.confirmation_status === "declined"
                ? "Participação recusada"
                : "Aguardando confirmação"}
          </p>
        )}
      </div>
    </div>

    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={onReplace}
        disabled={saving}
        className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-2 text-xs font-medium text-foreground hover:bg-surface disabled:opacity-50"
      >
        <RefreshCw size={14} />
        Substituir
      </button>

      <button
        type="button"
        onClick={onCancel}
        disabled={saving}
        className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-2 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
      >
        <X size={14} />
        Cancelar
      </button>
    </div>
  </div>
);

interface HistoricalAssignmentRowProps {
  assignment: OccurrenceAssignment;
}

const HistoricalAssignmentRow = ({
  assignment,
}: HistoricalAssignmentRowProps) => {
  const wasReplaced = assignment.status === "replaced";

  return (
    <div className="rounded-lg border border-border bg-background px-3 py-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-medium text-foreground">
          {assignment.member_name}
        </p>

        <span
          className={`rounded-md px-2 py-1 text-[11px] ${wasReplaced
            ? "bg-amber-50 text-amber-700"
            : "bg-red-50 text-red-700"
            }`}
        >
          {wasReplaced ? "Substituído" : "Cancelado"}
        </span>
      </div>

      <p className="mt-1 text-[11px] text-muted">
        {assignment.closed_at
          ? `Encerrado em ${new Date(
            assignment.closed_at,
          ).toLocaleString("pt-BR")}`
          : "Data não informada"}

        {assignment.closed_by_name
          ? ` por ${assignment.closed_by_name}`
          : ""}
      </p>
    </div>
  );
};
