import { describe, expect, it } from "vitest";
import { fallbackPages, PLACEHOLDER_IMAGE } from "./fallback";
import { toAbout, toContactInfo, toContentCard, toLinks, toPage, toSiteInfo } from "./map";
import { contentItemRow } from "./rows";

const item = contentItemRow.parse({
  id: "i1",
  type: "course",
  slug: "mindfulness",
  title: "Mindfulness",
  summary: "Resumen",
  meta: null,
  image_url: "/a.jpg",
  image_alt: "Foto",
  content_blocks: [
    { id: "b1", block_type: "heading", content: "Programa", image_url: null, image_alt: null },
    { id: "b2", block_type: "image", content: "", image_url: "/b.jpg", image_alt: "B" },
    { id: "b3", block_type: "paragraph", content: "  ", image_url: null, image_alt: null },
  ],
});

describe("toContentCard", () => {
  it("builds the detail URL and keeps the blocks in order", () => {
    const card = toContentCard(item);
    expect(card.href).toBe("/cursos/mindfulness");
    expect(card.blocks.map((block) => block.type)).toEqual(["heading", "image", "paragraph"]);
    expect(card.meta).toBeUndefined();
  });

  it("uses text blocks as description, or the summary when there are none", () => {
    expect(toContentCard(item).description).toEqual(["Programa"]);
    expect(toContentCard({ ...item, content_blocks: [] }).description).toEqual(["Resumen"]);
  });
});

describe("contentItemRow", () => {
  it("rejects rows missing required columns", () => {
    expect(contentItemRow.safeParse({ ...item, title: undefined }).success).toBe(false);
  });
});

describe("toPage", () => {
  it("returns the built-in page when the database has none", () => {
    expect(toPage("contact", null)).toBe(fallbackPages.contact);
  });

  it("overrides only the sections stored in the database", () => {
    const page = toPage("home", {
      title: "Inicio",
      seo_title: null,
      seo_description: "Desc",
      page_sections: [
        {
          section_key: "hero",
          eyebrow: null,
          title: "Hola",
          accent: null,
          body: null,
          image_url: null,
          image_alt: null,
          cta_label: null,
          cta_href: null,
        },
      ],
    });
    expect(page.sections.hero).toEqual(
      expect.objectContaining({ title: "Hola", accent: undefined }),
    );
    expect(page.sections.faq_heading).toEqual(fallbackPages.home.sections.faq_heading);
    expect(page.seoTitle).toBe(fallbackPages.home.seoTitle);
    expect(page.seoDescription).toBe("Desc");
  });
});

describe("toAbout", () => {
  it("splits the body into paragraphs and joins title + accent", () => {
    const about = toAbout({
      title: "Sobre mi",
      sections: { main: { title: "Hola, soy", accent: "Sere", body: "Uno\n\n  Dos  \n" } },
    });
    expect(about.title).toBe("Hola, soy Sere");
    expect(about.paragraphs).toEqual(["Uno", "Dos"]);
  });
});

describe("toSiteInfo", () => {
  it("fills missing URLs with the defaults", () => {
    const site = toSiteInfo({
      name: "S",
      title: "T",
      description: "D",
      analytics_id: null,
      metadata_base: null,
      logo_url: null,
      favicon_url: null,
    });
    expect(site.metadataBase).toBe("https://serenellacoaching.com");
    expect(site.analyticsId).toBeUndefined();
  });
});

describe("unsafe URLs stored in the database", () => {
  const section = {
    section_key: "hero",
    eyebrow: null,
    title: null,
    accent: null,
    body: null,
    image_url: "https://evil.com/x.jpg",
    image_alt: null,
    cta_label: "Click",
    cta_href: "javascript:alert(document.cookie)",
  };

  it("drops a javascript: button link and a foreign image", () => {
    const page = toPage("home", {
      title: "Inicio",
      seo_title: null,
      seo_description: null,
      page_sections: [section],
    });
    expect(page.sections.hero?.ctaHref).toBeUndefined();
    expect(page.sections.hero?.image).toBeUndefined();
  });

  it("hides a map that is not a Google Maps embed and drops non-https social links", () => {
    const contact = toContactInfo(
      { email: "a@b.com", phone: "1", address: "x", map_embed_url: "https://evil.com/maps/embed" },
      [
        { id: "1", label: "Instagram", href: "https://instagram.com/x" },
        { id: "2", label: "Bad", href: "javascript:alert(1)" },
      ],
    );
    expect(contact.mapEmbedUrl).toBe("");
    expect(contact.socialLinks.map((link) => link.label)).toEqual(["Instagram"]);
  });

  it("drops unsafe navigation links and replaces unsafe card photos", () => {
    expect(
      toLinks([
        { id: "1", label: "Inicio", href: "/#inicio" },
        { id: "2", label: "Mal", href: "//evil.com" },
      ]).map((link) => link.label),
    ).toEqual(["Inicio"]);
    expect(toContentCard({ ...item, image_url: "https://evil.com/a.jpg" }).image).toBe(
      PLACEHOLDER_IMAGE,
    );
    expect(
      toContentCard({
        ...item,
        content_blocks: [
          {
            id: "i",
            block_type: "image",
            content: "",
            image_url: "https://evil.com/a.jpg",
            image_alt: "",
          },
        ],
      }).blocks,
    ).toEqual([]);
  });

  it("keeps the default base URL when the stored one is not https", () => {
    const site = toSiteInfo({
      name: "S",
      title: "T",
      description: "D",
      analytics_id: null,
      metadata_base: "not a url",
      logo_url: null,
      favicon_url: null,
    });
    expect(site.metadataBase).toBe("https://serenellacoaching.com");
  });
});
