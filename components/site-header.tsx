import Link from 'next/link';
import logo from '@/assets/images/no_meta_logo.png';
import Image from 'next/image';
import NavLinks from './nav-links';

export default function SiteHeader() {
	return (
		<header className='sticky top-0 z-40 border-b bg-card'>
			<div className='mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-1'>
				<Link href='/' className='font-heading font-semibold'>
					<div className='flex items-center gap-2'>
						<Image src={logo} alt='No Meta Logo' width={60} />
            <span className='sm:hidden'>ASSR</span>
            <span className='hidden sm:inline'>Albion Small Scale Reporter</span>
					</div>
				</Link>
				<NavLinks />
			</div>
		</header>
	);
}
