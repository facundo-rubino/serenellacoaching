import { LoginPage } from "@/features/admin-auth";

export const metadata = {
  title: "Entrar",
};

type LoginRouteProps = {
  searchParams: Promise<{ error?: string }>;
};

export default async function LoginRoute({ searchParams }: LoginRouteProps) {
  const { error } = await searchParams;
  return <LoginPage error={error} />;
}
