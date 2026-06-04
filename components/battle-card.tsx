"use client";

import { Fragment, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import GuildCard from "./guild-card";
import {
  WIN_COLOR,
  LOSS_COLOR,
  fameColor,
  ratsColor,
  formatFame,
  formatBattleDate,
} from "@/lib/display";
import type { ProcessedBattle } from "@/lib/types";

export default function BattleCard({ battle }: { battle: ProcessedBattle }) {
  const [expanded, setExpanded] = useState(false);
  const { id, gilde, vincitore, secondary, ratti, fama } = battle;

  return (
    <Card className="w-full">
      <div className="flex items-center justify-between gap-3 px-4">
        <div className="min-w-0">
          <span className="font-semibold">
            {gilde.map((g, i) => (
              <Fragment key={g.nome}>
                <span
                  style={{ color: g.nome === vincitore ? WIN_COLOR : LOSS_COLOR }}
                >
                  {g.nome}
                </span>
                {i < gilde.length - 1 && (
                  <span className="mx-1 text-muted-foreground">VS</span>
                )}
              </Fragment>
            ))}
          </span>
          <div className="mt-1 flex items-center gap-1.5 font-heading text-sm font-semibold">
            <span aria-hidden>🔥</span>
            <span style={{ color: fameColor(fama) }}>{formatFame(fama)}</span>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setExpanded((p) => !p)}
        >
          {expanded ? "▲ Collapse" : "▼ Expand"}
        </Button>
      </div>

      {expanded && (
        <div className="border-t px-4 pt-3">
          <div className="space-y-1">
            <p>
              <span className="font-medium">Battle ID: </span>
              <a
                className="text-[#0081cf] underline underline-offset-2"
                href={`https://eu.albionbattles.com/battles/${id}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                {id} 🔗
              </a>
            </p>
            <p>
              <span className="font-medium">Date (UTC): </span>
              <span style={{ color: "#0081cf" }}>
                {formatBattleDate(battle.data)}
              </span>
            </p>
            <p>
              <span className="font-medium">Winner: </span>
              <span style={{ color: WIN_COLOR }}>{vincitore}</span>
            </p>
            <p>
              <span className="font-medium">Rats: </span>
              <span style={{ color: ratsColor(ratti) }}>{ratti}</span>
            </p>
          </div>

          <div className="mt-3 flex flex-col gap-3 sm:flex-row">
            {gilde.map((g, i) => (
              <Fragment key={g.nome}>
                <GuildCard
                  guild={g}
                  secondaryguilds={secondary.filter((s) => s.ally === g.ally)}
                />
                {i < gilde.length - 1 && (
                  <div className="hidden items-center justify-center font-bold text-muted-foreground sm:flex">
                    VS
                  </div>
                )}
              </Fragment>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}
