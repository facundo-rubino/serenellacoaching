import { ReviewsCarousel } from "./ReviewsCarousel";
import styles from "./GoogleReviewsWidget.module.scss";

type Review = {
  rating?: number;
  relativePublishTimeDescription?: string;
  text?: { text?: string };
  authorAttribution?: { displayName?: string; uri?: string; photoUri?: string };
};

type PlaceResponse = { rating?: number; userRatingCount?: number; reviews?: Review[] };

async function fetchPlace(): Promise<PlaceResponse | null> {
  const key = process.env.GOOGLE_PLACES_API_KEY?.trim();
  const placeId = process.env.GOOGLE_PLACE_ID?.trim();

  if (!key || !placeId) return null;

  try {
    const res = await fetch(
      `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}?languageCode=es`,
      {
        headers: { "X-Goog-Api-Key": key, "X-Goog-FieldMask": "rating,userRatingCount,reviews" },
        next: { revalidate: 86400 },
      },
    );

    return res.ok ? ((await res.json()) as PlaceResponse) : null;
  } catch {
    return null;
  }
}

const stars = (n = 0) => "★".repeat(Math.round(n)) + "☆".repeat(5 - Math.round(n));

export async function GoogleReviewsWidget() {
  const place = await fetchPlace();
  const reviews = place?.reviews?.filter((r) => r.text?.text) ?? [];

  // ponytail: Places API devuelve máx. 5 reseñas elegidas por Google; migrar a Business Profile API si hacen falta más.
  if (!place || reviews.length === 0) return null;

  return (
    <div className={styles.widgetShell}>
      <p className={styles.summary}>
        <strong>{place.rating?.toFixed(1)}</strong>{" "}
        <span aria-hidden="true">{stars(place.rating)}</span>{" "}
        <span>
          {place.userRatingCount} reseñas en Google
        </span>
      </p>
      <ReviewsCarousel
        reviews={reviews.map((r) => ({
          author: r.authorAttribution?.displayName ?? "Usuario de Google",
          authorUrl: r.authorAttribution?.uri,
          photoUrl: r.authorAttribution?.photoUri,
          rating: r.rating ?? 0,
          time: r.relativePublishTimeDescription,
          text: r.text?.text ?? "",
        }))}
      />
    </div>
  );
}
