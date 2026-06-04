'use client';

import { TrophyIcon, CrownIcon, SwordsIcon } from 'lucide-react';
import { PODIUM_COLORS, formatWinrate } from '@/lib/display';
import type { WeeklyChartRow } from '@/lib/types';

type Ranked = WeeklyChartRow & { rank: number };

// Rank by victories, then win rate, then battles, then name (stable + deterministic).
function rankRows(data: WeeklyChartRow[]): Ranked[] {
	return [...data]
		.sort(
			(a, b) =>
				b.vittorie - a.vittorie ||
				b.vittorie / b.numero_battaglie - a.vittorie / a.numero_battaglie ||
				b.numero_battaglie - a.numero_battaglie ||
				a.guild.localeCompare(b.guild),
		)
		.map((r, i) => ({ ...r, rank: i + 1 }));
}

export default function WeeklyLadder({ data }: { data: WeeklyChartRow[] }) {
	const ranked = rankRows(data);
	const podium = ranked.slice(0, 3);
	const rest = ranked.slice(3);

	return (
		<div className='flex flex-col gap-8'>
			{/* Podium — DOM order 1,2,3 (mobile); reordered to 2,1,3 on sm+ */}
			<div className='grid grid-cols-1 items-end gap-4 sm:grid-cols-3'>
				{podium.map((entry) => (
					<PodiumCard key={entry.guild} entry={entry} />
				))}
			</div>

			{/* The rest of the ladder */}
			{rest.length > 0 && (
				<div className='overflow-hidden rounded-lg ring-1 ring-foreground/10'>
					<div className='grid grid-cols-[2rem_1fr_3rem_3.5rem_3.5rem] gap-2 border-b bg-muted/40 px-4 py-2 text-[0.625rem] font-medium uppercase tracking-wide text-muted-foreground'>
						<span>#</span>
						<span>Guild</span>
						<span className='text-right'>Wins</span>
						<span className='text-right'>Battles</span>
						<span className='text-right'>Winrate</span>
					</div>
					{rest.map((entry) => (
						<div
							key={entry.guild}
							className='grid grid-cols-[2rem_1fr_3rem_3.5rem_3.5rem] items-center gap-2 border-b px-4 py-2 text-xs last:border-b-0 hover:bg-muted/30'>
							<span className='font-semibold tabular-nums text-muted-foreground'>{entry.rank}</span>
							<span className='truncate font-medium'>{entry.guild}</span>
							<span className='text-right tabular-nums'>{entry.vittorie}</span>
							<span className='text-right tabular-nums'>{entry.numero_battaglie}</span>
							<span className='text-right font-medium tabular-nums'>
								{formatWinrate(entry.vittorie, entry.numero_battaglie)}
							</span>
						</div>
					))}
				</div>
			)}
		</div>
	);
}

function PodiumCard({ entry }: { entry: Ranked }) {
	const color = PODIUM_COLORS[entry.rank - 1];
	const isFirst = entry.rank === 1;
	const orderClass =
		entry.rank === 1 ? 'sm:order-2' : entry.rank === 2 ? 'sm:order-1' : 'sm:order-3';

	return (
		<div
			className={`relative flex flex-col items-center gap-1.5 rounded-xl bg-card px-4 pb-5 text-center ring-1 ring-foreground/10 ${orderClass} ${
				isFirst ? 'pt-8 sm:pt-10' : 'pt-6'
			}`}
			style={{
				boxShadow: isFirst
					? `inset 0 3px 0 0 ${color}, 0 0 0 1px ${color}55, 0 10px 30px -10px ${color}66`
					: `inset 0 2px 0 0 ${color}`,
			}}>
			{/* Medal: trophy for #1, rank number otherwise */}
			<span
				className='flex size-10 items-center justify-center rounded-full text-base font-bold shadow-sm [&>svg]:size-5'
				style={{ backgroundColor: color, color: '#1a1500' }}>
				{isFirst ? <TrophyIcon /> : entry.rank}
			</span>

			<p className='mt-1 max-w-full truncate font-heading text-sm font-semibold'>{entry.guild}</p>

			<div className='mt-1 text-2xl font-bold tabular-nums' style={{ color }}>
				{formatWinrate(entry.vittorie, entry.numero_battaglie)}
			</div>
			<p className='-mt-1 text-[0.625rem] uppercase tracking-wide text-muted-foreground'>win rate</p>

			<div className='mt-1 flex items-center gap-3 text-xs text-muted-foreground'>
				<span className='inline-flex items-center gap-1' title='Victories'>
					<CrownIcon className='size-3' />
					{entry.vittorie}
				</span>
				<span className='inline-flex items-center gap-1' title='Battles'>
					<SwordsIcon className='size-3' />
					{entry.numero_battaglie}
				</span>
			</div>
		</div>
	);
}
