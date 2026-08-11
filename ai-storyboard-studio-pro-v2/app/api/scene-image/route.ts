import { gateway } from "@ai-sdk/gateway";
import { experimental_generateImage as generateImage } from "ai";

export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const { prompt } = await req.json();

    if (!prompt) {
      return Response.json({ error: "Prompt is required." }, { status: 400 });
    }

    const modelId = process.env.SCENE_IMAGE_MODEL;
    if (!modelId) {
      return Response.json(
        { error: "SCENE_IMAGE_MODEL is not configured. Set it in Vercel Environment Variables." },
        { status: 400 }
      );
    }

    // AI SDK supports image generation through image models. The exact model slug
    // should match a currently available image model in your gateway/provider.
    const imageModel = gateway.imageModel(modelId);
    const result = await generateImage({
      model: imageModel,
      prompt,
      size: "1024x1024"
    });

    return Response.json({
      image: `data:${result.image.mediaType};base64,${result.image.base64}`
    });
  } catch (error) {
    console.error(error);
    return Response.json(
      { error: error instanceof Error ? error.message : "Scene image generation failed." },
      { status: 500 }
    );
  }
}
