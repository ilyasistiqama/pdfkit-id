import {
  ArrowDownUp, Camera, ClipboardPen, Columns2, Combine, Crop, Droplets, EyeOff, FileSearch, FileStack, FileText,
  FileType, Hash, Image, ImageDown, Images, Layers2, Lock, LockOpen, PenLine, RotateCw, ScanText, Scissors, Shrink,
  Stamp, Workflow, type LucideIcon,
} from 'lucide-react'

const icons: Record<string, LucideIcon> = {
  merge: Combine,
  split: Scissors,
  image: Image,
  images: Images,
  'image-down': ImageDown,
  gauge: Shrink,
  rotate: RotateCw,
  stamp: Stamp,
  form: ClipboardPen,
  stack: FileStack,
  order: ArrowDownUp,
  search: FileSearch,
  redact: EyeOff,
  workflow: Workflow,
  pen: PenLine,
  camera: Camera,
  word: FileType,
  'photo-word': ScanText,
  text: FileText,
  number: Hash,
  crop: Crop,
  lock: Lock,
  unlock: LockOpen,
  drop: Droplets,
  flatten: Layers2,
  compare: Columns2,
}

export function ToolIcon({ name, className = 'size-5' }: { name: string; className?: string }) {
  const Icon = icons[name] ?? FileText
  return <Icon className={className} strokeWidth={1.7} aria-hidden />
}
