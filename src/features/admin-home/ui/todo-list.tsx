import Link from "next/link";
import { formatShortDate } from "@/shared/lib/dates";
import type { TodoItem } from "../model/types";
import styles from "./home.module.scss";

function weeks(days: number) {
  const count = Math.round(days / 7);
  return count === 1 ? "1 semana" : `${count} semanas`;
}

function TodoRow({ item }: { item: TodoItem }) {
  switch (item.kind) {
    case "inquiries":
      return (
        <Link className={styles.card} href="/admin/consultas">
          <span className={styles.cardText}>
            <strong>
              {item.count === 1
                ? "1 consulta sin responder"
                : `${item.count} consultas sin responder`}
            </strong>
            <small>Desde el sitio</small>
          </span>
          <span className={styles.tag}>Pendiente</span>
        </Link>
      );
    case "notes":
      return (
        <Link className={styles.card} href={`/admin/clientes/${item.client.id}`}>
          <span className={styles.cardText}>
            <strong>Notas de la sesión con {item.client.name}</strong>
            <small>{[item.therapy, formatShortDate(item.date)].filter(Boolean).join(" · ")}</small>
          </span>
          <span className={styles.tag}>Sin notas</span>
        </Link>
      );
    case "no-visit":
      return (
        <div className={styles.card}>
          <Link className={styles.cardText} href={`/admin/clientes/${item.client.id}`}>
            <strong>{item.client.name}</strong>
            <small>No viene hace {weeks(item.days)}</small>
          </Link>
          {item.whatsapp ? (
            <a
              className={styles.smallButton}
              href={item.whatsapp}
              target="_blank"
              rel="noopener noreferrer"
            >
              WhatsApp
            </a>
          ) : null}
        </div>
      );
  }
}

/** Hidden when there is nothing to do (spec 009). */
export function TodoList({ items }: { items: TodoItem[] }) {
  if (items.length === 0) return null;

  return (
    <section className={styles.section} aria-labelledby="todo-title">
      <div className={styles.sectionHeader}>
        <h2 id="todo-title">Para hacer</h2>
      </div>
      <ul className={styles.cards}>
        {items.map((item) => (
          <li
            key={
              item.kind === "inquiries"
                ? "inquiries"
                : item.kind === "notes"
                  ? `notes-${item.sessionId}`
                  : `visit-${item.client.id}`
            }
          >
            <TodoRow item={item} />
          </li>
        ))}
      </ul>
    </section>
  );
}
