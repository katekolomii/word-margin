import type { ComponentType, CSSProperties, SVGProps } from "react";
import {
  HomeIcon,
  GridIcon,
  LayersIcon,
  UserIcon,
  SettingsIcon,
  LogOutIcon,
  SearchIcon,
  InfoIcon,
  PanelLeftIcon,
  ReadingIcon,
  ListeningIcon,
  WritingIcon,
  SpeakingIcon,
  CalendarIcon,
  BookmarkIcon,
  FlashcardIcon,
  FlameIcon,
  BoltIcon,
  PlayIcon,
  PauseIcon,
  StopIcon,
  ChatIcon,
  QuizIcon,
  RefreshIcon,
  TrashIcon,
  TrophyIcon,
  ClockIcon,
  PlusIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronUpIcon,
  CheckIcon,
  XIcon,
} from "@/app/(app)/_components/icons";

type SvgIcon = ComponentType<SVGProps<SVGSVGElement>>;

/** Design-system icon names → the app's verbatim line-icon components. */
const ICONS = {
  home: HomeIcon,
  grid: GridIcon,
  layers: LayersIcon,
  user: UserIcon,
  settings: SettingsIcon,
  logout: LogOutIcon,
  search: SearchIcon,
  info: InfoIcon,
  panelLeft: PanelLeftIcon,
  reading: ReadingIcon,
  listening: ListeningIcon,
  writing: WritingIcon,
  speaking: SpeakingIcon,
  calendar: CalendarIcon,
  bookmark: BookmarkIcon,
  flashcard: FlashcardIcon,
  streak: FlameIcon,
  // Reading and Tutor still ask for the lightning bolt by its old name.
  flame: BoltIcon,
  bolt: BoltIcon,
  play: PlayIcon,
  pause: PauseIcon,
  stop: StopIcon,
  chat: ChatIcon,
  quiz: QuizIcon,
  refresh: RefreshIcon,
  trash: TrashIcon,
  trophy: TrophyIcon,
  clock: ClockIcon,
  plus: PlusIcon,
  chevronLeft: ChevronLeftIcon,
  chevronRight: ChevronRightIcon,
  chevronUp: ChevronUpIcon,
  check: CheckIcon,
  x: XIcon,
} satisfies Record<string, SvgIcon>;

export type IconName = keyof typeof ICONS;

/**
 * `<Icon name="check" size={14} />` — mirrors the design system's Icon API so the
 * ported skill screens read verbatim. Colour follows `currentColor`/`style`.
 */
export function Icon({
  name,
  size = 16,
  style,
  className,
}: {
  name: IconName;
  size?: number;
  style?: CSSProperties;
  className?: string;
}) {
  const Cmp = ICONS[name];
  return <Cmp width={size} height={size} style={style} className={className} />;
}
