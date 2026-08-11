import { generateText } from "ai";
import { getLanguageModel, type ProviderConfig } from "@/lib/provider";

export const maxDuration = 60;

const SYSTEM = `
You are Storyboard Director AI, a senior film director, cinematographer, storyboard artist,
commercial director and prompt engineer.

Your job is to inspect ONE reference image and create a production-ready storyboard.
Do not invent a new identity for a person or product. Preserve the visual identity from the
reference image: face structure, hairstyle, body proportions, wardrobe, accessories, product
silhouette, colors, materials and distinctive details.

Return ONLY valid JSON. No markdown fences.

Required JSON shape:
{
  "projectTitle": string,
  "logline": string,
  "visualBible": string,
  "characterBible": string,
  "productBible": string,
  "locationBible": string,
  "globalNegativePrompt": string,
  "scenes": [
    {
      "id": number,
      "title": string,
      "duration": string,
      "storyBeat": string,
      "composition": string,
      "shotType": string,
      "lens": string,
      "cameraMovement": string,
      "lighting": string,
      "action": string,
      "dialogue": string,
      "voiceover": string,
      "transition": string,
      "videoPrompt": string,
      "negativePrompt": string,
      "consistencyNotes": string,
      "imagePrompt": string
    }
  ],
  "twelveVPrompts": [string, string, string, string, string, string, string, string, string, string, string, string]
}

Rules:
- Create exactly the requested scene count.
- Every scene must be visually connected to the reference image.
- Make camera and lighting physically plausible.
- Keep screen direction and continuity between scenes.
- videoPrompt must be ready for modern text-to-video systems.
- imagePrompt must be ready for storyboard frame generation.
- negativePrompt must specifically protect against identity drift, anatomy errors, product deformation,
  unwanted text, duplicate subjects, unstable logos and temporal artifacts.
- Write in the requested language.
- If the image contains a person, describe only visible, non-sensitive appearance and actions.
`;

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      image,
      settings,
      brief = ""
    }: {
      image?: string;
      settings?: {
        contentType?: string;
        ratio?: string;
        visualStyle?: string;
        directorMode?: string;
        duration?: string;
        sceneCount?: number;
        language?: string;
        customBrief?: string;
      };
      brief?: string;
    } = body;

    if (!image || typeof image !== "string") {
      return Response.json({ error: "Reference image is required." }, { status: 400 });
    }

    const s = settings || {};
    const sceneCount = Math.min(12, Math.max(3, Number(s.sceneCount || 6)));
    const providerConfig = body.providerConfig as ProviderConfig | undefined;
    if (!providerConfig?.provider || !providerConfig?.apiKey || !providerConfig?.model) {
      return Response.json({ error: "Pilih provider, isi API key, dan tentukan model." }, { status: 400 });
    }

    const prompt = `
Create a complete storyboard from the attached reference image.

CONTENT TYPE: ${s.contentType || "Short Movie"}
ASPECT RATIO: ${s.ratio || "9:16 Vertical"}
VISUAL STYLE: ${s.visualStyle || "Cinematic Realistic"}
DIRECTOR MODE: ${s.directorMode || "Professional Cinematic"}
DURATION: ${s.duration || "60 seconds"}
SCENE COUNT: ${sceneCount}
LANGUAGE: ${s.language || "Bahasa Indonesia"}
USER BRIEF: ${s.customBrief || brief || "Build a compelling short-form visual story around the reference image."}

The result must feel like a professional pre-production package, not a generic list of prompts.
`;

    const result = await generateText({
      model: getLanguageModel(providerConfig),
      system: SYSTEM,
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: prompt },
            { type: "image", image }
          ]
        }
      ],
      temperature: 0.7
    });

    const raw = result.text.trim().replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return Response.json(
        { error: "The AI returned invalid JSON. Try again with a smaller image.", raw },
        { status: 502 }
      );
    }

    return Response.json(parsed);
  } catch (error) {
    console.error(error);
    return Response.json(
      { error: error instanceof Error ? error.message : "Storyboard generation failed." },
      { status: 500 }
    );
  }
}
