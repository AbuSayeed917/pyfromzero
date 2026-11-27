export const VIEW_STORAGE_KEY = "pyfromzero.view.v1";

export type BookView = "book" | "article";

export function parseViewPreference(raw: string | null): BookView {
  return raw === "article" ? "article" : "book";
}

export function readViewPreference(): BookView {
  try {
    return parseViewPreference(window.localStorage.getItem(VIEW_STORAGE_KEY));
  } catch (error) {
    console.warn("View preference unavailable: browser storage is blocked", error);
    return "book";
  }
}

export function saveViewPreference(view: BookView): void {
  try {
    window.localStorage.setItem(VIEW_STORAGE_KEY, view);
  } catch (error) {
    console.warn("Could not save the view preference", error);
  }
}
