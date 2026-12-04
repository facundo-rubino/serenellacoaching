import { AuthCard } from "./auth-card";
import { MfaChallengeForm } from "./mfa-challenge-form";
import { MfaEnrollForm } from "./mfa-enroll-form";

export function MfaChallengePage() {
  return (
    <AuthCard
      title="Código de seguridad"
      intro="Abrí la app de autenticación del celular y escribí el código que te muestra."
    >
      <MfaChallengeForm />
    </AuthCard>
  );
}

export function MfaEnrollPage() {
  return (
    <AuthCard
      title="Protegé tu panel"
      intro="Además de Google, vas a entrar con un código que te da una app del celular (por ejemplo, Google Authenticator). Se configura una sola vez."
    >
      <MfaEnrollForm />
    </AuthCard>
  );
}
