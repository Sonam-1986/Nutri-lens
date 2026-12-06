import { ChevronLeft, ChevronRight } from "lucide-react";
import { format, isToday, addDays } from "date-fns";
import { Button } from "@/components/ui/button";
import { DASH } from "@/constants/testIds";

export const DateNavigator = ({ date, onChange }) => (
  <div className="flex items-center justify-between bg-white border border-stone-200/80 px-3 py-2 rounded-xl shadow-sm">
    <Button data-testid={DASH.prevDate} variant="ghost" size="icon" onClick={() => onChange(addDays(date, -1))} aria-label="Previous day">
      <ChevronLeft className="h-4 w-4" />
    </Button>
    <div className="flex items-center gap-3">
      <span data-testid={DASH.dateLabel} className="font-display font-semibold text-stone-900">
        {isToday(date) ? `Today, ${format(date, "MMM d")}` : format(date, "EEEE, MMM d")}
      </span>
      {!isToday(date) && (
        <Button data-testid={DASH.todayDate} variant="outline" size="sm" className="rounded-full h-7" onClick={() => onChange(new Date())}>Today</Button>
      )}
    </div>
    <Button data-testid={DASH.nextDate} variant="ghost" size="icon" disabled={isToday(date)} onClick={() => onChange(addDays(date, 1))} aria-label="Next day">
      <ChevronRight className="h-4 w-4" />
    </Button>
  </div>
);
