import { getSiteUrl } from "@/lib/supabase/config";

// ponytail: fixed texts in her voice; make them editable in "Mi sitio" if she asks to change them often.

export const firstName = (fullName: string) => fullName.trim().split(/\s+/)[0] ?? "";

export const intakeUrl = (token: string) => `${getSiteUrl()}/ficha/${token}`;
export const surveyUrl = (token: string) => `${getSiteUrl()}/encuesta/${token}`;

export function intakeMessage(fullName: string, token: string) {
  return `Hola ${firstName(fullName)}! Te dejo este formulario cortito para conocerte antes de nuestro encuentro: ${intakeUrl(token)}\nGracias 🙏 Serenella`;
}

export function surveyMessage(fullName: string, token: string) {
  return `Hola ${firstName(fullName)}! Gracias por el encuentro de hoy 🌿 Si tenés un minuto, me ayuda mucho saber cómo te sentiste: ${surveyUrl(token)}\nSerenella`;
}

export function recontactMessage(fullName: string) {
  return `Hola ${firstName(fullName)}! ¿Cómo estás? Hace un tiempo que no nos vemos y me acordé de vos. Si querés coordinar un encuentro, escribime 🌿 Serenella`;
}

export function inquiryReply(fullName: string, courseLabel: string | null) {
  return courseLabel
    ? `Hola ${firstName(fullName)}! Gracias por tu interés en ${courseLabel}. Te cuento los detalles:`
    : `Hola ${firstName(fullName)}! Gracias por escribirme. `;
}
