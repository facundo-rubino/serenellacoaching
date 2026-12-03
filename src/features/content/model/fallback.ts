import { routes } from "@/shared/lib/routes";
import {
  about,
  contactInfo,
  courses,
  faqItems,
  navigation,
  site,
  therapies,
} from "./fallback-data";
import type {
  AboutContent,
  ContactInfo,
  ContentCard,
  ContentType,
  FaqItem,
  NavigationItem,
  PageContent,
  PageKey,
  SiteInfo,
} from "./types";

// What each public query returns when Supabase is not configured or fails.

/** Shown when a stored photo URL is not allowed (see shared/lib/safe-url.ts). */
export const PLACEHOLDER_IMAGE = "/assets/img/hero-bg.jpg";

export const fallbackSite: SiteInfo = {
  ...site,
  metadataBase: "https://serenellacoaching.com",
  logoUrl: "/assets/img/logo.png",
  faviconUrl: "/assets/img/favicon.ico",
};

export const fallbackNavigation: NavigationItem[] = navigation;

export const fallbackContact: ContactInfo = contactInfo;

export const fallbackFaq: FaqItem[] = faqItems;

export const fallbackAbout: AboutContent = about;

const withBlocks = (items: Array<Omit<ContentCard, "blocks">>): ContentCard[] =>
  items.map((item) => ({
    ...item,
    blocks: item.description.map((content) => ({ type: "paragraph", content })),
  }));

const fallbackCards: Record<ContentType, ContentCard[]> = {
  therapy: withBlocks(therapies),
  course: withBlocks(courses),
};

export const fallbackContentList = (type: ContentType) => fallbackCards[type];

export const fallbackPages: Record<PageKey, PageContent> = {
  home: {
    title: "Inicio",
    seoTitle: site.title,
    seoDescription: site.description,
    sections: {
      hero: {
        title: "Encontrá tu",
        accent: "mejor versión",
        body: "Mindfulness - Gestión emocional",
        image: "/assets/img/hero-bg.jpg",
        imageAlt: "",
        ctaLabel: "Sobre mi",
        ctaHref: routes.homeSection("sobre-mi"),
      },
      therapies_heading: { eyebrow: "Terapias", title: "Estas son nuestras", accent: "terapias" },
      testimonials_heading: {
        eyebrow: "Reseñas",
        title: "Experiencias",
        accent: "en Google",
        body: "Conocé las experiencias compartidas por quienes trabajaron con Serenella.",
        ctaLabel: "Ver reseñas de Google",
        ctaHref: routes.testimonials,
      },
      courses_heading: { eyebrow: "Cursos", title: "Nuestros cursos", accent: "más actuales" },
      about_heading: { eyebrow: "Sobre mi", title: "Para que me conozcas", accent: "un poco más" },
      faq_heading: { eyebrow: "F.A.Q", title: "Preguntas más", accent: "frecuentes" },
      contact_heading: { eyebrow: "Contacto", title: "¡Contactame!" },
    },
  },
  therapies: {
    title: "Terapias",
    seoTitle: "Terapias",
    seoDescription:
      "Terapias de SerenellaCoaching para mindfulness, energía, coaching y bienestar.",
    sections: {
      listing_hero: {
        eyebrow: "Terapias",
        title: "Todas las",
        accent: "terapias",
        body: "Un punto de partida para ampliar cada propuesta con más detalle cuando el contenido específico esté listo.",
      },
    },
  },
  courses: {
    title: "Cursos",
    seoTitle: "Cursos",
    seoDescription: "Cursos de mindfulness y gestión emocional de SerenellaCoaching.",
    sections: {
      listing_hero: {
        eyebrow: "Cursos",
        title: "Formaciones",
        accent: "disponibles",
        body: "Cursos actuales y estructura preparada para ampliar cada formación con programa, fechas y modalidad.",
      },
    },
  },
  about: {
    title: "Sobre mi",
    seoTitle: "Sobre mi",
    seoDescription:
      "Conocé a Serenella y su recorrido en mindfulness, coaching y gestión emocional.",
    sections: {
      main: {
        eyebrow: "Sobre mi",
        title: "Hola! Me llamo",
        accent: "Serenella",
        body: about.paragraphs.join("\n"),
        image: about.image,
        imageAlt: about.imageAlt,
        ctaLabel: "Conocer más",
        ctaHref: routes.about,
      },
    },
  },
  contact: {
    title: "Contacto",
    seoTitle: "Contacto",
    seoDescription: "Contacto de SerenellaCoaching en Montevideo.",
    sections: {
      listing_hero: {
        eyebrow: "Contacto",
        title: "Coordinemos",
        accent: "un encuentro",
        body: "Escribime o completá el formulario para conversar sobre tus intereses.",
      },
    },
  },
};
