import {
  Cake,
  CalendarHeart,
  Flower2,
  Gem,
  GraduationCap,
  Heart,
  HeartHandshake,
  House,
  Sparkles,
  Users,
} from 'lucide-react'
import type { Category } from '@/config/categories'

const icons = {
  heart: Heart,
  cake: Cake,
  gem: Gem,
  flower: Flower2,
  rings: HeartHandshake,
  home: House,
  users: Users,
  sparkles: Sparkles,
  calendar: CalendarHeart,
  graduation: GraduationCap,
} satisfies Record<Category['icon'], unknown>

export function CategoryIcon({ icon, className }: { icon: Category['icon']; className?: string }) {
  const Icon = icons[icon]
  return <Icon aria-hidden="true" className={className} />
}
