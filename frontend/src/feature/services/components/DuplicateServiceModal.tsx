
import { useState, type FormEvent } from "react";
import { Copy, X, Loader2 } from "lucide-react";

import type { Service } from "../types";

interface DuplicateServiceModalProps {
  service: Service;
  isSaving: boolean;
  onClose: () => void;
  onSubmit: (date?: string) => Promise<boolean>;
}

const getTomorrow = () => {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);

  const year = tomorrow.getFullYear();
  const month = String(tomorrow.getMonth() + 1).padStart(2, "0");
  const day = String(tomorrow.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

export const DuplicateServiceModal = ({
  service,
  isSaving,
  onClose,
  onSubmit,
}: DuplicateServiceModalProps) => {
  const [date, setDate] = useState("");

  const isSpecial = service.service_type === "special";

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const success = await onSubmit(
      isSpecial ? date : undefined,
    );

    if (success) {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-border bg-background shadow-xl">
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Duplicar culto
            </h2>
            <p className="mt-1 text-sm text-muted">
              Criar uma cópia independente do culto.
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
          <div className="rounded-xl bg-surface p-4">
            <div className="flex items-center gap-2 font-medium text-foreground">
              <Copy size={18} />
              {service.name}
            </div>

            <p className="mt-1 text-sm text-muted">
              {isSpecial ? "Culto especial" : "Culto fixo"}
            </p>
          </div>

          {isSpecial ? (
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">
                Nova data do culto *
              </label>

              <input
                type="date"
                required
                min={getTomorrow()}
                value={date}
                onChange={(event) => setDate(event.target.value)}
                className="w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
              />

              <p className="text-xs text-muted">
                Escolha uma nova data futura para a cópia.
              </p>
            </div>
          ) : (
            <p className="text-sm text-muted">
              A cópia manterá o dia da semana, horário,
              nome e descrição do culto original.
            </p>
          )}

          <p className="text-sm text-muted">
            O novo culto será criado como ativo. O original
            permanecerá inalterado.
          </p>

          <div className="flex justify-end gap-3 border-t border-border pt-5">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="rounded-xl border border-border px-4 py-2.5 text-sm font-medium text-foreground hover:bg-surface disabled:opacity-50"
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={isSaving || (isSpecial && !date)}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
            >
              {isSaving ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Copy size={16} />
              )}
              Duplicar culto
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
