import {
  Activity,
  ArrowDown,
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowUp,
  ArrowUpDown,
  BookOpen,
  Bookmark,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CircleAlert,
  CircleCheck,
  Clapperboard,
  Clock,
  Columns3,
  Command,
  DatabaseBackup,
  Ellipsis,
  ExternalLink,
  EyeOff,
  FileSpreadsheet,
  Flame,
  Folder,
  FolderOpen,
  Ghost,
  Heart,
  Inbox,
  Info,
  Keyboard,
  LayoutDashboard,
  LayoutGrid,
  Library,
  Link2,
  ListFilter,
  LoaderCircle,
  Menu,
  Merge,
  Minus,
  Moon,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Plus,
  RefreshCw,
  Rows3,
  Search,
  SearchX,
  Settings,
  Sparkles,
  Star,
  Sun,
  Tag,
  Trash2,
  TriangleAlert,
  Undo2,
  Upload,
  WifiOff,
  X,
  Zap,
  type LucideIcon,
} from 'lucide-react';

/**
 * One icon family for the whole app: Lucide (24px grid, 2px stroke, round joins). Components ask
 * for icons by a short semantic name so call sites read as intent ("import", "behind") rather than
 * as a glyph; unknown names fail loudly in development instead of silently drawing a book.
 */
export const ICONS = {
  activity: Activity,
  'arrow-down': ArrowDown,
  'arrow-up': ArrowUp,
  backup: DatabaseBackup,
  bolt: Zap,
  book: BookOpen,
  bookmark: Bookmark,
  check: Check,
  'check-circle': CircleCheck,
  chevron: ChevronDown,
  'chevron-down': ChevronDown,
  'chevron-left': ChevronLeft,
  'chevron-right': ChevronRight,
  'chevron-up': ChevronUp,
  clock: Clock,
  close: X,
  columns: Columns3,
  command: Command,
  dash: LayoutDashboard,
  edit: Pencil,
  error: CircleAlert,
  external: ExternalLink,
  file: FileSpreadsheet,
  filter: ListFilter,
  flame: Flame,
  folder: Folder,
  'folder-open': FolderOpen,
  ghost: Ghost,
  grid: LayoutGrid,
  heart: Heart,
  hide: EyeOff,
  import: ArrowDownToLine,
  inbox: Inbox,
  info: Info,
  keyboard: Keyboard,
  library: Library,
  link: Link2,
  loader: LoaderCircle,
  menu: Menu,
  merge: Merge,
  minus: Minus,
  moon: Moon,
  more: Ellipsis,
  offline: WifiOff,
  palette: Palette,
  'panel-close': PanelLeftClose,
  'panel-open': PanelLeftOpen,
  plus: Plus,
  refresh: RefreshCw,
  rows: Rows3,
  search: Search,
  'search-empty': SearchX,
  settings: Settings,
  sort: ArrowUpDown,
  sparkles: Sparkles,
  star: Star,
  sun: Sun,
  swap: ArrowLeftRight,
  tag: Tag,
  trash: Trash2,
  undo: Undo2,
  upload: Upload,
  video: Clapperboard,
  warning: TriangleAlert,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof ICONS;

export function Icon({
  name,
  size = 18,
  strokeWidth = 2,
  className,
  filled,
}: {
  name: IconName;
  size?: number;
  strokeWidth?: number;
  className?: string;
  /** Fill the glyph with currentColor (used for an active star / heart). */
  filled?: boolean;
}) {
  const Glyph = ICONS[name];
  return (
    <Glyph
      className={className ? `icon ${className}` : 'icon'}
      size={size}
      strokeWidth={strokeWidth}
      fill={filled ? 'currentColor' : 'none'}
      aria-hidden="true"
      focusable="false"
    />
  );
}
