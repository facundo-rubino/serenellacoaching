import { adminUi as ui } from "@/features/admin-shell";
import { localDate } from "@/shared/lib/dates";

type SessionFieldsProps = {
  clientId?: string;
  clients?: { id: string; full_name: string }[];
  therapies: { id: string; title: string }[];
};

export function SessionFields({ clientId, clients, therapies }: SessionFieldsProps) {
  return (
    <>
      {clientId ? (
        <input type="hidden" name="client_id" value={clientId} />
      ) : (
        <label>
          Cliente
          <select name="client_id" required defaultValue="">
            <option value="" disabled>
              Elegí un cliente
            </option>
            {clients?.map((client) => (
              <option key={client.id} value={client.id}>
                {client.full_name}
              </option>
            ))}
          </select>
        </label>
      )}
      <label>
        Terapia
        <select name="therapy_id" required defaultValue="">
          <option value="" disabled>
            Elegí una terapia
          </option>
          {therapies.map((therapy) => (
            <option key={therapy.id} value={therapy.id}>
              {therapy.title}
            </option>
          ))}
        </select>
      </label>
      <label>
        Fecha
        {/* Uruguay's date: the server runs in UTC, where after 21:00 it's already tomorrow. */}
        <input name="session_date" type="date" defaultValue={localDate()} required />
      </label>
      <details>
        <summary>Más datos</summary>
        <div className={ui.fields}>
          <label>
            Modalidad
            <select name="modality" defaultValue="presencial">
              <option value="presencial">Presencial</option>
              <option value="online">Online</option>
            </select>
          </label>
          <label>
            Monto cobrado
            <input name="amount" type="text" inputMode="decimal" />
          </label>
          <label className={ui.check}>
            <input name="paid" type="checkbox" defaultChecked />
            Pagó
          </label>
          <label>
            Notas de la sesión
            <textarea name="notes" rows={4} />
          </label>
        </div>
      </details>
    </>
  );
}
