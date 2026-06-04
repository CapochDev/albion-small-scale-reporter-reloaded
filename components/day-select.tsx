"use client";

import { useRouter } from "next/navigation";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function DaySelect({
  value,
}: {
  value: "today" | "yesterday";
}) {
  const router = useRouter();
  return (
    <Select value={value} onValueChange={(v) => router.push(`/?day=${v}`)}>
      <SelectTrigger className="w-40">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="today">Today</SelectItem>
        <SelectItem value="yesterday">Yesterday</SelectItem>
      </SelectContent>
    </Select>
  );
}
