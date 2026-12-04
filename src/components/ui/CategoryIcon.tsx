import React from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Award,
  Banknote,
  Briefcase,
  Car,
  Film,
  Gift,
  GraduationCap,
  HeartPulse,
  Landmark,
  Laptop,
  MoreHorizontal,
  PiggyBank,
  PlusCircle,
  Receipt,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Store,
  Target,
  Utensils,
  Wallet,
} from 'lucide-react';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string; strokeWidth?: number }>> = {
  Briefcase,
  Store,
  Laptop,
  Award,
  Gift,
  ArrowDownLeft,
  PlusCircle,
  Utensils,
  Car,
  ShoppingBag,
  Receipt,
  Film,
  GraduationCap,
  HeartPulse,
  ArrowUpRight,
  MoreHorizontal,
  Banknote,
  Smartphone,
  Landmark,
  Wallet,
  ShieldCheck,
  PiggyBank,
  Target,
};

interface CategoryIconProps {
  name: string;
  className?: string;
  strokeWidth?: number;
}

export const CategoryIcon: React.FC<CategoryIconProps> = ({
  name,
  className = 'w-4 h-4',
  strokeWidth = 1.75,
}) => {
  const Icon = ICON_MAP[name] ?? Wallet;
  return <Icon className={className} strokeWidth={strokeWidth} />;
};
