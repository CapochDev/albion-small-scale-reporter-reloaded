'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

const LINKS = [
	{ href: '/', label: 'Daily' },
	{ href: '/weekly-ranking', label: 'Weekly Ranking' },
];

export default function NavLinks() {
	const pathname = usePathname();

	return (
		<nav className='flex items-center gap-4 text-sm'>
			{LINKS.map((link) => {
				const active =
					link.href === '/' ? pathname === '/' : pathname.startsWith(link.href);
				return (
					<Link
						key={link.href}
						href={link.href}
						aria-current={active ? 'page' : undefined}
						className={cn(
							'relative transition-colors hover:text-foreground',
							'after:absolute after:-bottom-1 after:left-0 after:h-0.5 after:w-full after:rounded-full after:bg-foreground after:transition-transform after:duration-200',
							active
								? 'font-medium text-foreground after:scale-x-100'
								: 'text-muted-foreground after:scale-x-0',
						)}>
						{link.label}
					</Link>
				);
			})}
		</nav>
	);
}
