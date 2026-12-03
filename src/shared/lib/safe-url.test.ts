import { describe, expect, it } from "vitest";
import {
  imageSrcSchema,
  isInternalPath,
  optional,
  safeExternalHref,
  safeImageSrc,
  safeLinkHref,
  safeMapEmbedUrl,
} from "./safe-url";

describe("isInternalPath", () => {
  it.each(["/", "/terapias", "/#contacto", "/cursos/a-b?x=1"])("accepts %s", (value) => {
    expect(isInternalPath(value)).toBe(true);
  });

  it.each(["//evil.com", "/\\evil.com", "terapias", "/a b", "javascript:alert(1)"])(
    "rejects %s",
    (value) => {
      expect(isInternalPath(value)).toBe(false);
    },
  );
});

describe("safeLinkHref", () => {
  it("allows internal paths and https", () => {
    expect(safeLinkHref("/sobre-mi")).toBe("/sobre-mi");
    expect(safeLinkHref("https://wa.me/598")).toBe("https://wa.me/598");
  });

  it.each([
    "javascript:alert(1)",
    "JaVaScRiPt:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "http://insecure.com",
    "//evil.com",
    "https://user:pass@evil.com",
    "",
    null,
  ])("blocks %s", (value) => {
    expect(safeLinkHref(value)).toBeNull();
  });
});

describe("safeExternalHref", () => {
  it("only allows https", () => {
    expect(safeExternalHref("https://instagram.com/x")).toBe("https://instagram.com/x");
    expect(safeExternalHref("/interno")).toBeNull();
    expect(safeExternalHref("mailto:a@b.com")).toBeNull();
  });
});

describe("safeMapEmbedUrl", () => {
  it("accepts Google Maps embeds", () => {
    expect(safeMapEmbedUrl("https://www.google.com/maps/embed?pb=abc")).not.toBeNull();
    expect(
      safeMapEmbedUrl("https://maps.google.com/maps?q=parque%20posadas&output=embed"),
    ).not.toBeNull();
  });

  it.each([
    "https://evil.com/maps/embed",
    "https://www.google.com.evil.com/maps/embed",
    "https://maps.google.com/maps?q=x",
    "http://www.google.com/maps/embed?pb=abc",
    "javascript:alert(1)",
  ])("rejects %s", (value) => {
    expect(safeMapEmbedUrl(value)).toBeNull();
  });
});

describe("safeImageSrc", () => {
  it("accepts local files and Supabase Storage", () => {
    expect(safeImageSrc("/assets/img/a.jpg")).toBe("/assets/img/a.jpg");
    const storage = "https://abc.supabase.co/storage/v1/object/public/site-media/a.jpg";
    expect(safeImageSrc(storage)).toBe(storage);
  });

  it.each([
    "https://evil.com/a.jpg",
    "https://supabase.co.evil.com/a.jpg",
    "data:image/png;base64,x",
  ])("rejects %s", (value) => {
    expect(safeImageSrc(value)).toBeNull();
  });
});

describe("admin schemas", () => {
  it("explains the problem in plain words", () => {
    const result = imageSrcSchema.safeParse("https://evil.com/a.jpg");
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toMatch(/subida al sitio/);
  });

  it("optional() turns empty into null and still validates", () => {
    const schema = optional(imageSrcSchema);
    expect(schema.parse("")).toBeNull();
    expect(schema.parse(null)).toBeNull();
    expect(schema.safeParse("https://evil.com/a.jpg").success).toBe(false);
  });
});
