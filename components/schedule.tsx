import { useState } from "react";
import { format, parseISO } from "date-fns";
import { CalendarDotsIcon } from "@phosphor-icons/react/CalendarDots";
import { Calendar } from "./ui/calendar";
import { Button } from "./ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "./ui/select";
import { ist } from "@/lib/demo";

export function Schedule({ due }: { due: string }) {
  const [date, day] = useState(due.slice(0, 10)),
    [time, set] = useState(due.slice(11, 16) || "10:00"),
    [open, toggle] = useState(false);
  const today = parseISO(ist().slice(0, 10));
  const selected = date ? parseISO(date) : undefined;
  return (
    <fieldset className="mb-4 min-w-0">
      <legend className="mb-1.5 text-[13px] font-medium">
        Date and time (IST)
      </legend>
      <input type="hidden" name="due" value={date ? date + "T" + time : ""} />
      <div className="flex gap-2 flex-wrap">
        <Popover open={open} onOpenChange={toggle}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              aria-label="Follow-up date"
              variant="outline"
              className="flex-1 justify-start font-normal"
            >
              <CalendarDotsIcon />
              {selected ? format(selected, "dd MMM yyyy") : "Pick date"}
            </Button>
          </PopoverTrigger>
          <PopoverContent
            className="w-auto p-0"
            align="start"
            collisionPadding={8}
          >
            <Calendar
              mode="single"
              today={today}
              defaultMonth={selected ?? today}
              selected={selected}
              onSelect={(d) => {
                if (d) day(format(d, "yyyy-MM-dd"));
                toggle(false);
              }}
            />
            <div className="flex justify-between p-2 border-t">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  day(format(today, "yyyy-MM-dd"));
                  toggle(false);
                }}
              >
                Today
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  day("");
                  toggle(false);
                }}
              >
                Clear date
              </Button>
            </div>
          </PopoverContent>
        </Popover>
        <div className="flex gap-1 items-center">
          {(["Hour", "Minute"] as const).map((key, i) => (
            <div className="flex items-center gap-1" key={key}>
              {i === 1 && ":"}
              <Select
                disabled={!date}
                value={time.split(":")[i]}
                onValueChange={(v) =>
                  set(i ? time.slice(0, 3) + v : v + time.slice(2))
                }
              >
                <SelectTrigger aria-label={key} className="bg-white w-16">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="min-w-20 max-h-56">
                  {Array.from({ length: i ? 60 : 24 }, (_, n) =>
                    String(n).padStart(2, "0"),
                  ).map((v) => (
                    <SelectItem key={v} value={v}>
                      {v}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ))}
        </div>
      </div>
    </fieldset>
  );
}
