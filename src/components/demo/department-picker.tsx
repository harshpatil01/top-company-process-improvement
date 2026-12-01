import type { Issue } from "@/lib/issues";
import { cn } from "@/lib/utils";

export function DepartmentPicker({
  issues,
  selectedId,
  onSelect,
}: {
  issues: Issue[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <div>
      <label htmlFor="department-select" className="text-sm font-medium sm:hidden">
        Highlight a department
      </label>
      <select
        id="department-select"
        value={selectedId}
        onChange={(e) => onSelect(e.target.value)}
        className="mt-1.5 block h-10 w-full rounded-md border border-input bg-card px-3 text-sm focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden sm:hidden"
      >
        <option value="">No department (full models)</option>
        {issues.map((i) => (
          <option key={i.id} value={i.id}>
            {i.department}
          </option>
        ))}
      </select>

      <div className="hidden sm:block">
        <p id="department-picker-label" className="text-sm font-medium">
          Highlight a department
        </p>
        <div
          role="group"
          aria-labelledby="department-picker-label"
          className="mt-2 flex flex-wrap gap-1.5"
        >
          <button
            type="button"
            aria-pressed={selectedId === ""}
            onClick={() => onSelect("")}
            className={chipClass(selectedId === "")}
          >
            None
          </button>
          {issues.map((i) => (
            <button
              key={i.id}
              type="button"
              aria-pressed={selectedId === i.id}
              onClick={() => onSelect(i.id)}
              className={chipClass(selectedId === i.id)}
            >
              {i.department}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function chipClass(active: boolean) {
  return cn(
    "rounded-md border px-3 py-1.5 text-sm transition-colors focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background focus-visible:outline-hidden",
    active
      ? "border-primary bg-primary font-medium text-primary-foreground"
      : "border-border bg-card text-foreground hover:border-primary/50 hover:bg-accent",
  );
}
