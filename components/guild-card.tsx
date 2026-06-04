import { Badge } from "@/components/ui/badge";
import { ShieldPlusIcon } from "lucide-react";
import type { GuildEntry, SecondaryGuild } from "@/lib/types";

export default function GuildCard({
  guild,
  secondaryguilds,
}: {
  guild: GuildEntry;
  secondaryguilds: SecondaryGuild[];
}) {
  return (
    <div className="flex-1 rounded-md bg-muted/40 p-3 ring-1 ring-foreground/5">
      <h3 className="flex flex-wrap items-center gap-2 font-heading text-sm font-semibold">
        {guild.nome}
        <Badge variant="outline">{guild.ally}</Badge>
      </h3>
      <div className="mt-2 space-y-0.5 text-muted-foreground">
        <p>👥 Players: {guild.players}</p>
        <p>⚔️ Kills: {guild.kills}</p>
        <p>💀 Deaths: {guild.deaths}</p>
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
  );
}
