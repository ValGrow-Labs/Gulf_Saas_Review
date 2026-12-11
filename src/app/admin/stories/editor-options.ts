import {
  sectionOptions,
  countryOptions,
  listSoftwareOptions,
  listAuthors,
  listAvatars,
  listImages,
} from "@/lib/cms-options";
import type { EditorOptions } from "./StoryEditor";

export async function loadEditorOptions(): Promise<EditorOptions> {
  const [software, authors, avatars, images] = await Promise.all([
    listSoftwareOptions(),
    listAuthors(),
    listAvatars(),
    listImages(),
  ]);
  return {
    sections: sectionOptions,
    countries: countryOptions,
    software,
    authors,
    avatars,
    images,
  };
}
