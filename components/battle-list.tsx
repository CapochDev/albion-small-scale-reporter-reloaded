'use client';

import { useState } from 'react';
import BattleCard from './battle-card';
import type { BattleWithPlayers } from '@/lib/types';

// Accordion: only one battle card is expanded at a time.
export default function BattleList({ battles }: { battles: BattleWithPlayers[] }) {
	const [openId, setOpenId] = useState<number | null>(null);

	return (
		<div className='flex flex-col gap-4 duration-300 animate-in fade-in-0 slide-in-from-bottom-2'>
			{battles.map((b) => (
				<BattleCard
					key={b.id}
					battle={b}
					open={openId === b.id}
					onToggle={() => setOpenId((prev) => (prev === b.id ? null : b.id))}
				/>
			))}
		</div>
	);
}
