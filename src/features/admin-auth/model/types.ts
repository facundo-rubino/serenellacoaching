export type AdminProfile = {
  id: string;
  email: string | null;
  display_name: string | null;
  role: "owner" | "admin" | "editor" | "user";
};

/** What the sign-in forms' server actions return to `useActionState`. */
export type AuthFormState = {
  error?: string;
  message?: string;
};

export type MfaEnrollState = AuthFormState & {
  factorId?: string;
  qrCode?: string;
  secret?: string;
};

/** Why the login screen was opened with `?error=`. */
export const loginErrors = {
  unauthorized: "La cuenta quedó registrada, pero todavía no tiene permiso para entrar al panel.",
  oauth: "No se pudo completar el acceso con Google. Probá de nuevo.",
  google_required: "Al panel solo se entra con una cuenta de Google.",
  config: "El acceso no está configurado todavía. Avisale a Facundo.",
} as const;

export function loginErrorMessage(code: string | undefined) {
  return code && Object.hasOwn(loginErrors, code)
    ? loginErrors[code as keyof typeof loginErrors]
    : null;
}
