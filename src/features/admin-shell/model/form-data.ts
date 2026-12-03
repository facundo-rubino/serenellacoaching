import { z } from "zod";

// Reading admin form fields on the server. Everything that arrives is a string (or a File):
// these trim it and turn "empty" into null, so the zod schemas only see real values.

export function formString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export function nullableFormString(formData: FormData, key: string) {
  const value = formString(formData, key);
  return value.length > 0 ? value : null;
}

export function formInteger(formData: FormData, key: string) {
  const value = Number.parseInt(formString(formData, key), 10);
  return Number.isFinite(value) ? value : 0;
}

export function optionalUuid(formData: FormData, key = "id") {
  const value = formString(formData, key);
  return value.length > 0 ? z.string().uuid().parse(value) : null;
}
