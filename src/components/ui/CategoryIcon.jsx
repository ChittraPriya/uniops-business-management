import { Coffee, Droplets, Cookie, ShoppingBasket, Sparkles } from 'lucide-react';

const ICON_MAP = {
  Beverages: { icon: Coffee, color: 'text-[#123E3A]' },
  'Packaged Foods': { icon: ShoppingBasket, color: 'text-[#C96416]' },
  'Personal Care': { icon: Droplets, color: 'text-[#1C7C74]' },
  Household: { icon: Sparkles, color: 'text-[#2B6CB0]' },
  'Snacks & Dairy': { icon: Cookie, color: 'text-[#9E6B1E]' },
};

export default function CategoryIcon({ category }) {
  const entry = ICON_MAP[category] || { icon: ShoppingBasket, color: 'text-[#5A6B78]' };
  const Icon = entry.icon;
  return <Icon className={`h-4 w-4 shrink-0 ${entry.color}`} strokeWidth={1.9} />;
}
