import type { ComponentType, SVGProps } from "react";
import {
  ReadingIcon,
  ListeningIcon,
  WritingIcon,
  SpeakingIcon,
  LayersIcon,
  BookmarkIcon,
} from "@/app/(app)/_components/icons";
import type { Section } from "@/lib/planner";

export const sectionIcons: Record<
  Section,
  ComponentType<SVGProps<SVGSVGElement>>
> = {
  reading: ReadingIcon,
  listening: ListeningIcon,
  writing: WritingIcon,
  speaking: SpeakingIcon,
  words: LayersIcon,
  review: BookmarkIcon,
};
