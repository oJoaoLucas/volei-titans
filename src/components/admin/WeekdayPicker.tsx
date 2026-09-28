"use client";

const DAYS = [
  { value: 0, label: "D" },
  { value: 1, label: "S" },
  { value: 2, label: "T" },
  { value: 3, label: "Q" },
  { value: 4, label: "Q" },
  { value: 5, label: "S" },
  { value: 6, label: "S" },
];

/** Seletor de dias da semana em pílulas — usado no cadastro de categoria. */
export function WeekdayPicker({ defaultValue = [] }: { defaultValue?: number[] }) {
  return (
    <div className="flex gap-2">
      {DAYS.map((day) => (
        <label key={day.value} className="group">
          <input
            type="checkbox"
            name="training_days"
            value={day.value}
            defaultChecked={defaultValue.includes(day.value)}
            className="peer sr-only"
          />
          <span className="flex size-11 cursor-pointer items-center justify-center rounded-full border border-border bg-background text-base font-bold text-muted-foreground transition-colors peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50">
            {day.label}
          </span>
        </label>
      ))}
    </div>
  );
}
