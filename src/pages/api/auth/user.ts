import type { APIRoute } from "astro";

export const prerender = false;

export const GET: APIRoute = async ({ locals }) => {
  const user = locals.user;

  if (!user) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  return new Response(
    JSON.stringify({
      id: user.id,
      email: user.email,
      created_at: user.created_at,
    }),
    {
      status: 200,
      headers: { "Content-Type": "application/json" },
    }
  );
};
