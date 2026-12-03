import Link from "next/link";
import { formatLongDate, greeting } from "@/shared/lib/dates";
import type { HomeData } from "../model/types";
import { HomeStats } from "./home-stats";
import { TodaySessions } from "./today-sessions";
import { TodoList } from "./todo-list";
import styles from "./home.module.scss";

type HomePageProps = HomeData & { name: string | null; now?: Date };

export function HomePage({ name, todaySessions, todo, stats, now = new Date() }: HomePageProps) {
  const firstName = name?.trim().split(" ")[0];

  return (
    <div className={styles.home}>
      <header className={styles.greeting}>
        <h1>
          {greeting(now)}
          {firstName ? `, ${firstName}` : ""}
        </h1>
        <p>{formatLongDate(now)}</p>
      </header>

      <div className={styles.actions}>
        <Link className={styles.primary} href="/admin/clientes/sesion">
          <span aria-hidden="true">+</span> Registrar sesión
        </Link>
        <Link className={styles.secondary} href="/admin/clientes/nuevo">
          <span aria-hidden="true">+</span> Nuevo cliente
        </Link>
      </div>

      <TodaySessions sessions={todaySessions} />
      <TodoList items={todo} />
      <HomeStats stats={stats} />
    </div>
  );
}
