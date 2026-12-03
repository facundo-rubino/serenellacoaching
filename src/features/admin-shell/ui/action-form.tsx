"use client";

import { useRouter } from "next/navigation";
import {
  createContext,
  type ComponentPropsWithoutRef,
  type FormEvent,
  type ReactNode,
  useContext,
  useRef,
  useState,
  useTransition,
} from "react";
import { toast } from "sonner";
import { ConfirmDialog, type Confirmation } from "./confirm-dialog";

type ServerFormAction = (formData: FormData) => Promise<unknown>;

type ActionFormProps = Omit<ComponentPropsWithoutRef<"form">, "action" | "onSubmit"> & {
  action: ServerFormAction;
  children: ReactNode;
  successMessage: string;
  pendingMessage?: string;
  confirmation?: Confirmation;
  resetOnSuccess?: boolean;
};

const PendingContext = createContext(false);

function errorDescription(error: unknown) {
  if (
    error instanceof Error &&
    error.message &&
    !error.message.includes("Server Components render")
  ) {
    return error.message;
  }

  return "Revisá los datos e intentá nuevamente.";
}

/**
 * Form for admin server actions: shows a toast while saving and when done, optionally asks
 * for confirmation first, and refreshes the screen afterwards.
 */
export function AdminActionForm({
  action,
  children,
  successMessage,
  pendingMessage = "Guardando cambios...",
  confirmation,
  resetOnSuccess = false,
  ...formProps
}: ActionFormProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [confirmationOpen, setConfirmationOpen] = useState(false);
  const queued = useRef<{ form: HTMLFormElement; data: FormData } | null>(null);
  const submitter = useRef<HTMLElement | null>(null);

  const closeConfirmation = () => {
    if (pending) return;
    setConfirmationOpen(false);
    submitter.current?.focus();
  };

  const runAction = (form: HTMLFormElement, formData: FormData) => {
    const status = formData.get("status");
    const publishing = status === "published";
    const savingDraft = status === "draft";
    const toastId = toast.loading(
      publishing ? "Publicando cambios..." : savingDraft ? "Guardando borrador..." : pendingMessage,
    );

    startTransition(async () => {
      try {
        await action(formData);
        toast.success(successMessage, {
          id: toastId,
          description: publishing
            ? "Los cambios ya están visibles en el sitio."
            : savingDraft
              ? "Se guardó como borrador y no está visible públicamente."
              : "La operación se completó correctamente.",
        });
        if (resetOnSuccess) form.reset();
        router.refresh();
      } catch (error) {
        toast.error("No se pudo completar la acción", {
          id: toastId,
          description: errorDescription(error),
        });
      } finally {
        queued.current = null;
        setConfirmationOpen(false);
      }
    });
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;

    const form = event.currentTarget;
    const formData = new FormData(form);
    submitter.current = (event.nativeEvent as SubmitEvent).submitter as HTMLElement | null;

    if (confirmation) {
      queued.current = { form, data: formData };
      setConfirmationOpen(true);
      return;
    }

    runAction(form, formData);
  };

  return (
    <PendingContext.Provider value={pending}>
      <form
        {...formProps}
        onSubmit={handleSubmit}
        aria-busy={pending}
        data-pending={pending || undefined}
      >
        {children}
      </form>

      {confirmationOpen && confirmation ? (
        <ConfirmDialog
          confirmation={confirmation}
          pending={pending}
          onCancel={closeConfirmation}
          onConfirm={() => {
            if (queued.current) runAction(queued.current.form, queued.current.data);
          }}
        />
      ) : null}
    </PendingContext.Provider>
  );
}

type SubmitButtonProps = ComponentPropsWithoutRef<"button"> & {
  pendingLabel?: string;
};

export function AdminSubmitButton({
  children,
  pendingLabel = "Guardando...",
  disabled,
  ...props
}: SubmitButtonProps) {
  const pending = useContext(PendingContext);

  return (
    <button {...props} type={props.type ?? "submit"} disabled={disabled || pending}>
      {pending ? pendingLabel : children}
    </button>
  );
}
