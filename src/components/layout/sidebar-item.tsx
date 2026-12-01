'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import type { LucideIcon } from 'lucide-react';

interface SidebarItemProps {
  label: string;
  href: string;
  icon: LucideIcon;
  isCollapsed: boolean;
}

export function SidebarItem({ label, href, icon: Icon, isCollapsed }: SidebarItemProps) {
  const pathname = usePathname();
  let isActive = pathname === href || (href !== '/' && pathname.startsWith(href));
  if (href === '/car-rentals' || href === '/bike-rentals') {
    if (
      pathname.startsWith(`${href}/dashboard`) ||
      pathname.startsWith(`${href}/payments`) ||
      pathname.startsWith(`${href}/analytics`) ||
      pathname.startsWith(`${href}/supplier-management`)
    ) {
      isActive = false;
    } else {
      isActive = pathname.startsWith(href);
    }
  }

  if (href === '/driver-verification' && pathname.startsWith('/driver-verification/food-grocery')) {
    isActive = false;
  }

  return (
    <Link
      href={href}
      className={cn(
        'flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors',
        isActive
          ? 'bg-[#FACC15] text-black'
          : 'text-[#9CA3AF] hover:bg-[#1A1A1A] hover:text-white',
        isCollapsed && 'justify-center px-2',
      )}
      title={isCollapsed ? label : undefined}
    >
      <Icon className="h-5 w-5 shrink-0" />
      {!isCollapsed && <span className="truncate">{label}</span>}
    </Link>
  );
}
