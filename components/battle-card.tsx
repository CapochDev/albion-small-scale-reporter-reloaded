'use client';

import { Fragment, type ReactNode, type ComponentProps } from 'react';
import { Card } from '@/components/ui/card';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import GuildCard from './guild-card';
import {
	WINNER_GOLD,
	fameColor,
	ratsColor,
	formatFame,
	formatBattleDate,
} from '@/lib/display';
import type { BattleWithPlayers } from '@/lib/types';
import {
	ChevronDownIcon,
	CrownIcon,
	FlameIcon,
	SwordsIcon,
	CalendarIcon,
	HashIcon,
	ExternalLinkIcon,
} from 'lucide-react';

export default function BattleCard({
	battle,
	open,
	onToggle,
}: {
	battle: BattleWithPlayers;
	open: boolean;
	onToggle: () => void;
}) {
	const { id, gilde, vincitore, secondary, ratti, fama, killsTotali, players } = battle;

	return (
		<Card className='w-full gap-0 py-0 transition-shadow hover:ring-foreground/20'>
			<button
				type='button'
				onClick={onToggle}
				aria-expanded={open}
				className='flex w-full items-center gap-3 px-4 py-3 text-left outline-none focus-visible:bg-muted/30'>
				{/* Matchup */}
				<div className='flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1 text-sm font-semibold'>
					{gilde.map((g, i) => {
						const isWinner = g.nome === vincitore;
						return (
							<Fragment key={g.nome}>
								<span className='inline-flex min-w-0 items-center gap-1.5'>
									{isWinner && (
										<span
											aria-label='Winner'
											className='inline-flex size-4 shrink-0 items-center justify-center rounded-full shadow-sm [&>svg]:size-2.5'
											style={{ backgroundColor: WINNER_GOLD, color: '#3a2a00' }}>
											<CrownIcon />
										</span>
									)}
									<span className='truncate'>{g.nome}</span>
								</span>
								{i < gilde.length - 1 && (
									<span className='rounded-full bg-muted px-1.5 py-0.5 text-[0.625rem] font-bold tracking-wider text-muted-foreground'>
										VS
									</span>
								)}
							</Fragment>
						);
					})}
				</div>

				{/* Stat pills */}
				<div className='flex shrink-0 items-center gap-1.5'>
					<Tooltip>
						<TooltipTrigger asChild>
							<StatPill icon={<FlameIcon />} color={fameColor(fama)} value={formatFame(fama)} />
						</TooltipTrigger>
						<TooltipContent>Fame</TooltipContent>
					</Tooltip>
					<Tooltip>
						<TooltipTrigger asChild>
							<StatPill icon={<SwordsIcon />} value={String(killsTotali)} />
						</TooltipTrigger>
						<TooltipContent>Kills</TooltipContent>
					</Tooltip>
					<ChevronDownIcon
						className={`size-4 text-muted-foreground transition-transform duration-200 ${
							open ? 'rotate-180' : ''
						}`}
					/>
				</div>
			</button>

			<div
				className={`grid transition-[grid-template-rows] duration-300 ease-out ${
					open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
				}`}
				aria-hidden={!open}>
				<div className='overflow-hidden'>
					<div className='border-t px-4 py-3'>
						<div className='mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground'>
							<span className='inline-flex items-center gap-1'>
								<CalendarIcon className='size-3.5' />
								{formatBattleDate(battle.data)} UTC
							</span>
							<a
								className='inline-flex items-center gap-1 text-[#0081cf] underline-offset-2 hover:underline'
								href={`https://europe.albionbb.com/battles/${id}`}
								target='_blank'
								rel='noopener noreferrer'>
								<HashIcon className='size-3.5' />
								{id}
								<ExternalLinkIcon className='size-3' />
							</a>
							<span className='ml-auto'>
								<span style={{ color: ratsColor(ratti) }}>{ratti}</span> Rats
							</span>
						</div>

						{/* On sm+ this is a 2-row grid (info row / weapons row); each card
						    spans both rows as a subgrid, so the per-card info sections share
						    one row height and the Weapons headers line up across cards. */}
						<div className='flex flex-col gap-3 sm:grid sm:grid-flow-col sm:auto-cols-fr sm:grid-rows-[auto_auto]'>
							{gilde.map((g) => {
								// A box's nome is one guild, or several merged with '+'. A player
								// belongs here when their guild is one of those names.
								const guildNames = new Set(g.nome.split('+'));
								const boxPlayers = players.filter(
									(p) => p.guild && guildNames.has(p.guild),
								);
								return (
									<GuildCard
										key={g.nome}
										guild={g}
										secondaryguilds={secondary.filter((s) => s.ally === g.ally)}
										players={boxPlayers}
									/>
								);
							})}
						</div>
					</div>
				</div>
			</div>
		</Card>
	);
}

function StatPill({
	icon,
	value,
	color,
	className,
	...props
}: ComponentProps<'span'> & { icon: ReactNode; value: string; color?: string }) {
	return (
		<span
			{...props}
			className={cn(
				'inline-flex items-center gap-1 rounded-full bg-muted/60 px-2 py-0.5 text-[0.6875rem] font-medium tabular-nums [&>svg]:size-3 [&>svg]:shrink-0',
				className,
			)}
			style={color ? { color } : undefined}>
			{icon}
			{value}
		</span>
	);
}
