# Magic Storyboard Pro — Full AI

V2 upgrades the MVP into a real multimodal AI application:

1. Upload one reference image.
2. The server sends the image + production settings to a vision-capable model.
3. The model returns a structured production package:
   - visual bible
   - character bible
   - product bible
   - location bible
   - scenes
   - shot type
   - lens
   - composition
   - camera movement
   - lighting
   - action
   - dialogue
   - voice-over
   - transitions
   - video prompts
   - negative prompts
   - 12V prompts
4. Each scene can optionally generate a storyboard frame through an image model.
5. Project data persists locally in the browser.
6. Export JSON / TXT / Print-PDF.

The app uses the Vercel AI SDK / AI Gateway pattern so the model provider can be swapped without rebuilding the whole UI.

## Run locally

Requirements: Node.js 20+ recommended.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`.

Set:

```env
AI_GATEWAY_API_KEY=your_key
STORYBOARD_MODEL=your_vision_capable_model
```

The default example uses `openai/gpt-4o`, but model availability can change. Select a currently available vision-capable model in your AI Gateway.

For scene images:

```env
SCENE_IMAGE_MODEL=your_current_image_model
```

If that variable is not set, the storyboard still works and the "Generate Frame" action will explain what is missing.

## Vercel deployment

1. Push this folder to GitHub.
2. Import the repository into Vercel.
3. Add Environment Variables:
   - `AI_GATEWAY_API_KEY`
   - `STORYBOARD_MODEL`
   - optionally `SCENE_IMAGE_MODEL`
4. Deploy.
5. Test `/api/health`.

Never put API keys in client-side code.

## Important production upgrades

The V2 is intentionally runnable without a database. For a commercial SaaS, add:

- Auth.js / Clerk / Supabase Auth
- Postgres + Prisma/Drizzle
- Vercel Blob / S3-compatible storage for source images and generated frames
- background jobs for long video generation
- rate limiting
- usage credits
- Stripe subscriptions
- moderation / abuse protection
- provider-specific video generation adapters
- webhook status tracking
- project sharing
- admin dashboard
- analytics and cost tracking

## Video generation

The storyboard output is provider-neutral. The next integration layer should map:

`scene.videoPrompt + generatedImage + ratio + duration`

to a selected video provider adapter. Do not expose provider API keys in the browser.


## AI Provider Settings — Gemini / Grok / OpenAI

V2 now includes an **AI Settings** panel in the top bar.

The user can choose:

- **Google Gemini**
  - default example model: `gemini-3.5-flash`
- **xAI Grok**
  - default example model: `grok-4.20-reasoning`
- **OpenAI**
  - default example model: `gpt-5.4`

The user enters the API key and model ID. The key is sent to `/api/storyboard` only when Generate is clicked. It is not embedded in the client bundle.

### Important security decision

For a personal/local app this makes provider switching easy. For a SaaS, do NOT rely on localStorage for secrets. Replace this with:

`User -> encrypted server-side secret / provider connection -> API route -> provider`

or use Vercel AI Gateway BYOK/server-side credentials.

Vercel AI Gateway also supports multiple providers, including OpenAI and xAI, and supports BYOK. It can route requests and provide unified usage/observability. See the official docs linked in the project documentation.

### Provider SDKs

The project now includes:

- `@ai-sdk/google`
- `@ai-sdk/xai`
- `@ai-sdk/openai`
- `ai`

The provider is selected server-side through `lib/provider.ts`.
