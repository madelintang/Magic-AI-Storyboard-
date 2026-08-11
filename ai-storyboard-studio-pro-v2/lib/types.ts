export type Settings = {
  contentType: string;
  ratio: string;
  visualStyle: string;
  directorMode: string;
  duration: string;
  sceneCount: number;
  language: string;
  customBrief: string;
};

export type Scene = {
  id: number;
  title: string;
  duration: string;
  storyBeat: string;
  composition: string;
  shotType: string;
  lens: string;
  cameraMovement: string;
  lighting: string;
  action: string;
  dialogue: string;
  voiceover: string;
  transition: string;
  videoPrompt: string;
  negativePrompt: string;
  consistencyNotes: string;
  imagePrompt: string;
  generatedImage?: string;
};

export type StoryboardResult = {
  projectTitle: string;
  logline: string;
  visualBible: string;
  characterBible: string;
  productBible: string;
  locationBible: string;
  globalNegativePrompt: string;
  scenes: Scene[];
  twelveVPrompts: string[];
};
