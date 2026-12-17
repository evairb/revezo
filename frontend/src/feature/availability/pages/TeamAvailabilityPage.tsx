
import { useEffect, useState } from "react";
import {
  CalendarDays,
  Clock,
  Filter,
  Loader2,
  Users,
} from "lucide-react";

import { useChurchContext } from "../../../app/providers/ChurchProvider";

import { getMinistries } from "../../ministries/service";
import type { Ministry } from "../../ministries/types";

import { getMinistryUnavailabilities } from "../service";
import type { MinistryUnavailability } from "../types";

interface MinistryOption {
  id: number;
  name: string;
}

const formatDate = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString("pt-BR");

const formatTime = (time: string | null) =>
  time ? time.slice(0, 5) : "";

export const TeamAvailabilityPage = () => {
  const { activeChurch } = useChurchContext();

  const isChurchAdmin =
    activeChurch?.role === "master" ||
    activeChurch?.role === "admin";

  const [ministries, setMinistries] = useState<MinistryOption[]>([]);
  const [selectedMinistryId, setSelectedMinistryId] = useState("");

  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const [items, setItems] = useState<MinistryUnavailability[]>([]);

  const [loadingMinistries, setLoadingMinistries] = useState(true);
  const [loadingItems, setLoadingItems] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [ministriesError, setMinistriesError] = useState<string | null>(null);

  useEffect(() => {
    const loadMinistries = async () => {
      if (!activeChurch) {
        setMinistries([]);
        setSelectedMinistryId("");
        setLoadingMinistries(false);
        return;
      }

      setLoadingMinistries(true);
      setMinistriesError(null);
      setSelectedMinistryId("");
      setItems([]);

      try {
        let options: MinistryOption[] = [];

        if (isChurchAdmin) {
          const allMinistries: Ministry[] = [];
          let page = 1;
          let hasNextPage = true;

          while (hasNextPage) {
            const response = await getMinistries(activeChurch.id);

            allMinistries.push(...response.results);

            hasNextPage = Boolean(response.next);
            page += 1;

            // Busca as páginas seguintes quando houver mais de 20.
            if (hasNextPage) {
              const nextResponse = await getMinistriesPage(
                activeChurch.id,
                page,
              );

              allMinistries.push(...nextResponse.results);
              hasNextPage = Boolean(nextResponse.next);
              page += 1;

              while (hasNextPage) {
                const nextPage = await getMinistriesPage(
                  activeChurch.id,
                  page,
                );

                allMinistries.push(...nextPage.results);
                hasNextPage = Boolean(nextPage.next);
                page += 1;
              }
            }
          }

          options = allMinistries
            .filter((ministry) => ministry.is_active)
            .map((ministry) => ({
              id: ministry.id,
              name: ministry.name,
            }));
        } else {
          options = (activeChurch.administered_ministries ?? []).map(
            (ministry) => ({
              id: ministry.id,
              name: ministry.name,
            }),
          );
        }

        setMinistries(options);

        if (options.length === 1) {
          setSelectedMinistryId(String(options[0].id));
        }
      } catch {
        setMinistriesError(
          "Não foi possível carregar os ministérios disponíveis.",
        );
      } finally {
        setLoadingMinistries(false);
      }
    };

    void loadMinistries();
  }, [activeChurch?.id, activeChurch?.role]);

  const loadItems = async () => {
    if (!selectedMinistryId) {
      setItems([]);
      return;
    }

    if (dateFrom && dateTo && dateFrom > dateTo) {
      setError("A data inicial não pode ser posterior à data final.");
      return;
    }

    setLoadingItems(true);
    setError(null);

    try {
      const data = await getMinistryUnavailabilities(
        Number(selectedMinistryId),
        dateFrom || undefined,
        dateTo || undefined,
      );

      setItems(data);
    } catch {
      setError("Não foi possível carregar as indisponibilidades da equipe.");
      setItems([]);
    } finally {
      setLoadingItems(false);
    }
  };

  useEffect(() => {
    if (selectedMinistryId) {
      void loadItems();
    } else {
      setItems([]);
    }
  }, [selectedMinistryId]);

  const uniqueMembers = new Set(items.map((item) => item.user_email));

  if (!activeChurch) {
    return (
      <div className="rounded-xl border border-border bg-surface p-6 text-center">
        <p className="text-muted">
          Selecione uma igreja para consultar a disponibilidade da equipe.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-7">
      <div>
        <h1 className="text-3xl font-bold text-foreground">
          Disponibilidade da equipe
        </h1>

        <p className="mt-2 text-sm text-muted">
          Consulte os dias e horários em que os integrantes não poderão
          participar das escalas.
        </p>
      </div>

      <section className="space-y-5 rounded-xl border border-border bg-surface p-5">
        <div className="flex items-center gap-2">
          <Filter size={19} className="text-muted" />

          <h2 className="font-semibold text-foreground">
            Filtros da consulta
          </h2>
        </div>

        {loadingMinistries ? (
          <div className="flex items-center gap-2 py-3 text-sm text-muted">
            <Loader2 size={18} className="animate-spin" />
            Carregando ministérios...
          </div>
        ) : ministriesError ? (
          <p className="text-sm text-red-600">{ministriesError}</p>
        ) : ministries.length === 0 ? (
          <p className="text-sm text-muted">
            Você não possui ministérios disponíveis para consulta.
          </p>
        ) : (
          <>
            <div>
              <label className="mb-2 block text-sm font-medium text-foreground">
                Ministério
              </label>

              <select
                value={selectedMinistryId}
                onChange={(event) =>
                  setSelectedMinistryId(event.target.value)
                }
                className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
              >
                <option value="">Selecione um ministério</option>

                {ministries.map((ministry) => (
                  <option key={ministry.id} value={ministry.id}>
                    {ministry.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-foreground">
                  Data inicial
                </label>

                <input
                  type="date"
                  value={dateFrom}
                  onChange={(event) => setDateFrom(event.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-foreground">
                  Data final
                </label>

                <input
                  type="date"
                  value={dateTo}
                  onChange={(event) => setDateTo(event.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => void loadItems()}
                disabled={!selectedMinistryId || loadingItems}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
              >
                {loadingItems ? (
                  <Loader2 size={17} className="animate-spin" />
                ) : (
                  <Filter size={17} />
                )}

                Aplicar filtros
              </button>

              <button
                type="button"
                onClick={() => {
                  setDateFrom("");
                  setDateTo("");
                }}
                className="rounded-xl border border-border px-5 py-3 text-sm font-medium text-foreground hover:bg-background"
              >
                Limpar datas
              </button>
            </div>
          </>
        )}
      </section>

      {selectedMinistryId && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-border bg-surface p-5">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-primary/10 p-3 text-primary">
                  <CalendarDays size={21} />
                </div>

                <div>
                  <p className="text-sm text-muted">
                    Indisponibilidades encontradas
                  </p>

                  <p className="text-2xl font-bold text-foreground">
                    {loadingItems ? "—" : items.length}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-surface p-5">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-primary/10 p-3 text-primary">
                  <Users size={21} />
                </div>

                <div>
                  <p className="text-sm text-muted">
                    Integrantes com indisponibilidade
                  </p>

                  <p className="text-2xl font-bold text-foreground">
                    {loadingItems ? "—" : uniqueMembers.size}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-foreground">
              Indisponibilidades dos integrantes
            </h2>

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {error}
              </div>
            )}

            {loadingItems ? (
              <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted">
                <Loader2 size={20} className="animate-spin" />
                Carregando indisponibilidades...
              </div>
            ) : items.length === 0 ? (
              <div className="rounded-xl border border-border bg-surface p-8 text-center">
                <CalendarDays size={32} className="mx-auto text-muted" />

                <p className="mt-3 font-medium text-foreground">
                  Nenhuma indisponibilidade encontrada
                </p>

                <p className="mt-1 text-sm text-muted">
                  Não existem registros para o ministério e período
                  selecionados.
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
                      <p className="font-semibold text-foreground">
                        {item.user_name}
                      </p>

                      <p className="text-sm text-muted">
                        {item.user_email}
                      </p>
                    </div>

                    <div className="space-y-2 sm:text-right">
                      <p className="flex items-center gap-2 font-medium text-foreground sm:justify-end">
                        <CalendarDays size={17} />
                        {formatDate(item.date)}
                      </p>

                      <p className="flex items-center gap-2 text-sm text-muted sm:justify-end">
                        <Clock size={16} />

                        {item.is_all_day
                          ? "Dia inteiro"
                          : `${formatTime(item.start_time)} às ${formatTime(item.end_time)}`}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
};

// Consulta paginada de ministérios para administradores de igreja.
const getMinistriesPage = async (churchId: number, page: number) => {
  const { api } = await import("../../../shared/services/api/api");

  const response = await api.get<{
    count: number;
    next: string | null;
    previous: string | null;
    results: Ministry[];
  }>("/ministries/", {
    params: {
      church: churchId,
      page,
    },
  });

  return response.data;
};
