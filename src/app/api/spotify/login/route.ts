import { redirect } from "next/navigation";

// a refresh token keeps the scopes it was issued with: rerun this flow after adding one
const SCOPES = [
  "user-read-currently-playing",
  "user-read-recently-played",
  "user-top-read",
].join(" ");

export function GET(request: Request) {
  if (process.env.NODE_ENV === "production") {
    return new Response("Not available in production.", { status: 404 });
  }

  const id = process.env.SPOTIFY_CLIENT_ID;
  if (!id) {
    return new Response(
      "SPOTIFY_CLIENT_ID is not set. Put it in .env.local and restart the dev server.",
      { status: 500, headers: { "Content-Type": "text/plain; charset=utf-8" } },
    );
  }

  // must match the registered Redirect URI; Spotify rejects "localhost" but accepts 127.0.0.1
  const origin = new URL(request.url).origin.replace("localhost", "127.0.0.1");

  const params = new URLSearchParams({
    client_id: id,
    response_type: "code",
    redirect_uri: `${origin}/api/spotify/callback`,
    scope: SCOPES,
  });

  redirect(`https://accounts.spotify.com/authorize?${params}`);
}
