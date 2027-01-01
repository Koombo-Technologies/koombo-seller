export function getServerBackendBaseUrl(requestUrl: string): { url?: string; error?: string } {
  const configuredUrl =
    process.env.BACKEND_URL ||
    process.env.NEXT_PUBLIC_API_BASE ||
    process.env.NEXT_PUBLIC_API_URL ||
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    (process.env.NODE_ENV === "development" ? "http://localhost:5000" : "https://koombo-back.onrender.com");

  if (!configuredUrl.trim()) {
    return { error: "BACKEND_URL is not configured for the Seller application." };
  }

  try {
    const backendUrl = new URL(configuredUrl.trim());
    const requestOrigin = new URL(requestUrl).origin;
    if (backendUrl.protocol !== "http:" && backendUrl.protocol !== "https:") {
      return { error: "BACKEND_URL must use HTTP or HTTPS." };
    }
    if (backendUrl.origin === requestOrigin) {
      return { error: "BACKEND_URL points to the Seller application instead of the backend." };
    }

    backendUrl.pathname = backendUrl.pathname.replace(/\/+$/, "").replace(/\/api$/i, "");
    backendUrl.search = "";
    backendUrl.hash = "";
    return { url: backendUrl.toString().replace(/\/+$/, "") };
  } catch {
    return { error: "BACKEND_URL is not a valid absolute URL." };
  }
}