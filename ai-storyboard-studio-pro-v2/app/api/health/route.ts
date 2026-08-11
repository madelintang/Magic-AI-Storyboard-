export async function GET() {
  return Response.json({
    ok: true,
    service: "magic-storyboard-pro",
    configured: Boolean(process.env.AI_GATEWAY_API_KEY),
    model: process.env.STORYBOARD_MODEL || "openai/gpt-4o"
  });
}
