import { PublicForm } from "@/shared/ui/public-form";
import { submitInquiryAction } from "../actions";

type InquiryFormProps = {
  course?: { id: string; title: string };
};

export function InquiryForm({ course }: InquiryFormProps) {
  return (
    <PublicForm
      id="formulario"
      action={submitInquiryAction}
      submitLabel={course ? "Quiero participar" : "Enviar"}
      successTitle="¡Gracias por escribir!"
      successText="Te respondo a la brevedad por WhatsApp o email."
    >
      <input type="hidden" name="kind" value={course ? "curso" : "contacto"} />
      {course ? <input type="hidden" name="course_id" value={course.id} /> : null}
      <label>
        Nombre
        <input name="full_name" autoComplete="name" required maxLength={120} />
      </label>
      <label>
        WhatsApp
        <input
          name="phone"
          type="tel"
          autoComplete="tel"
          inputMode="tel"
          maxLength={40}
          placeholder="099 123 456"
        />
      </label>
      <label>
        Email <small>(opcional si dejaste WhatsApp)</small>
        <input name="email" type="email" autoComplete="email" maxLength={200} />
      </label>
      <label>
        {course ? `¿Qué te gustaría saber sobre ${course.title}?` : "¿En qué te puedo acompañar?"}
        <textarea name="message" maxLength={4000} />
      </label>
    </PublicForm>
  );
}
