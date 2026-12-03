export type AdminProfile = {
  id: string;
  email: string | null;
  display_name: string | null;
  role: "owner" | "admin" | "editor" | "user";
};
