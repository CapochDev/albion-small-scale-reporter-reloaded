import { Badge } from "@/components/ui/badge";
import { ShieldPlusIcon, SwordIcon } from "lucide-react";
import type { GuildEntry, PlayerWeapon, SecondaryGuild } from "@/lib/types";

// Albion's item-render CDN. `type` is e.g. "T7_2H_DAGGERPAIR@2".
function weaponIconUrl(type: string): string {
  return `https://render.albiononline.com/v1/item/${type}.png?size=64`;
}

export default function GuildCard({
  guild,
  secondaryguilds,
  players = [],
}: {
  guild: GuildEntry;
  secondaryguilds: SecondaryGuild[];
  players?: PlayerWeapon[];
}) {
  // One icon per player; drop any player with no recorded weapon.
  const armedPlayers = players.filter((p) => p.mainHandType);

  // Average over players whose item power is actually known (group-only members
  // are reported with IP 0, so we exclude those rather than skew the average).
  const knownIps = players
    .map((p) => p.avgIp)
    .filter((ip): ip is number => !!ip && ip > 0);
  const avgIp = knownIps.length
    ? Math.round(knownIps.reduce((sum, ip) => sum + ip, 0) / knownIps.length)
    : null;
  return (
    // On sm+ the card is a subgrid spanning the parent's two rows (info / weapons).
    // The shared info-row height is what lines the Weapons headers up across cards.
    <div className="flex flex-col rounded-md bg-muted/40 p-3 ring-1 ring-foreground/5 sm:row-span-2 sm:grid sm:grid-rows-subgrid">
      {/* Info — row 1 */}
      <div>
        <h3 className="flex flex-wrap items-center gap-2 font-heading text-sm font-semibold">
          {guild.nome}
          <Badge variant="outline">{guild.ally}</Badge>
        </h3>
        <div className="mt-2 space-y-0.5 text-muted-foreground">
          <p>👥 Players: {guild.players}</p>
          <p>⚔️ Kills: {guild.kills}</p>
          <p>💀 Deaths: {guild.deaths}</p>
          {avgIp !== null && <p>🛡️ Avg IP: {avgIp}</p>}
        </div>
        {secondaryguilds.length > 0 && (
          <div className="mt-2">
            <p className="flex items-center gap-1 font-medium text-foreground">
              <ShieldPlusIcon className="size-3.5" />
              Secondary guilds
            </p>
            <ul className="ml-4 list-disc text-muted-foreground">
              {secondaryguilds.map((g, i) => (
                <li key={i}>
                  {g.nome} with {g.players} players
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      {/* Weapons — row 2; tops align across cards thanks to the shared info row */}
      {armedPlayers.length > 0 && (
        <div className="mt-2 border-t border-foreground/10 pt-2 sm:mt-0">
          <p className="flex items-center gap-1 font-medium text-foreground">
            <SwordIcon className="size-3.5" />
            Weapons
          </p>
          <div className="mt-1.5 flex flex-wrap gap-1">
            {armedPlayers.map((p) => (
              // eslint-disable-next-line @next/next/no-img-element -- many small CDN icons; next/image optimizer adds cost with no benefit here
              <img
                key={p.playerId}
                src={weaponIconUrl(p.mainHandType as string)}
                alt={p.mainHandType as string}
                title={`${p.name}${
                  p.avgIp ? ` · ${Math.round(p.avgIp)} IP` : ""
                }`}
                loading="lazy"
                className="size-9 rounded bg-background/60 ring-1 ring-foreground/10"
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
