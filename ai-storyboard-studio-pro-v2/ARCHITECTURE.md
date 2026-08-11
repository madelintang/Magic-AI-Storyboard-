# V2 Architecture

Browser
  |
  | POST /api/storyboard
  v
Next.js Route Handler
  |
  v
Vercel AI Gateway / AI SDK
  |
  +--> Vision-capable language model
  |
  +--> structured JSON storyboard
  |
  +--> optional image generation route
  |
  v
Browser
  |
  +--> Scene editor
  +--> Character Bible
  +--> Voice-over
  +--> 12V prompts
  +--> Export

Production version:

Browser
  -> Auth
  -> API
  -> Database
  -> Object Storage
  -> AI workflow queue
  -> Image provider
  -> Video provider
  -> Webhooks
  -> Project status

Long-running video generation should be moved to a background workflow rather than held inside a normal request.
