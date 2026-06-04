"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CalendarIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

// react-day-picker hands back a *local-time* Date. We only ever care about the
// calendar day the user clicked, so we read/write its local Y-M-D components
// directly — never via toISOString(), which would shift the day across the UTC
// boundary in negative offsets. The resulting YYYY-MM-DD is then interpreted as
// a UTC date server-side (see lib/timeWindow.ts), keeping picker and window aligned.
function toDateStr(date: Date): string {
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${mm}-${dd}`;
}

function fromDateStr(value: string): Date | undefined {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return undefined;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

export default function DatePicker({
  value,
  label,
  maxDate,
}: {
  value: string; // selected date, YYYY-MM-DD
  label: string; // dd/mm/yyyy, shown on the trigger
  maxDate: string; // latest selectable date, YYYY-MM-DD (today, UTC)
}) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const selected = fromDateStr(value);
  const max = fromDateStr(maxDate);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" className="w-40 justify-between font-normal">
          {label}
          <CalendarIcon className="text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="center">
        <Calendar
          mode="single"
          selected={selected}
          defaultMonth={selected}
          disabled={max ? { after: max } : undefined}
          onSelect={(date) => {
            if (!date) return;
            setOpen(false);
            router.push(`/?date=${toDateStr(date)}`);
          }}
          autoFocus
        />
      </PopoverContent>
    </Popover>
  );
}
