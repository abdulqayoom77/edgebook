"use client";

import { useMemo, useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Label, TextArea } from "@/components/ui/Input";
import { Chip } from "@/components/ui/Chip";
import { useJournalStore } from "@/lib/store";
import { DailyJournalEntry } from "@/types/journal";
import { formatCurrency } from "@/lib/calculations/trade";
import { cn } from "@/lib/utils";

const EMPTY: Omit<DailyJournalEntry, "id" | "createdAt" | "updatedAt"> = {
  date: "",
  marketConditions: "",
  bias: "",
  saw: "",
  didWell: "",
  didPoorly: "",
  emotionalState: "",
  followedRules: null,
  lessons: "",
};

export default function JournalPage() {
  const entries = useJournalStore((s) => s.journalEntries);
  const trades = useJournalStore((s) => s.trades);
  const addJournal = useJournalStore((s) => s.addJournal);
  const updateJournal = useJournalStore((s) => s.updateJournal);
  const deleteJournal = useJournalStore((s) => s.deleteJournal);

  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState(EMPTY);

  const sorted = useMemo(
    () => [...entries].sort((a, b) => (a.date < b.date ? 1 : -1)),
    [entries]
  );

  function saveDraft() {
    if (!draft.date) return;
    addJournal(draft);
    setDraft(EMPTY);
    setCreating(false);
  }

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title="Journal"
        subtitle="Daily market conditions, reflections, and lessons"
        actions={<Button variant="primary" onClick={() => setCreating(true)}>+ New Entry</Button>}
      />
      <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-4 max-w-3xl">
        {creating && (
          <Card>
            <div className="p-4 flex flex-col gap-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label>Date</Label>
                  <Input type="date" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label>Rules Followed</Label>
                  <div className="flex gap-2">
                    {(["Yes", "No", "Partial"] as const).map((r) => (
                      <Chip key={r} active={draft.followedRules === r} onClick={() => setDraft({ ...draft, followedRules: r })}>{r}</Chip>
                    ))}
                  </div>
                </div>
              </div>
              <JournalFields value={draft} onChange={(patch) => setDraft({ ...draft, ...patch })} />
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setCreating(false)}>Cancel</Button>
                <Button variant="primary" onClick={saveDraft}>Save Entry</Button>
              </div>
            </div>
          </Card>
        )}

        {sorted.length === 0 && !creating && (
          <div className="text-center text-muted py-16 text-sm">No journal entries yet.</div>
        )}

        {sorted.map((entry) => (
          <JournalCard
            key={entry.id}
            entry={entry}
            tradesForDate={trades.filter((t) => t.date === entry.date)}
            onUpdate={(patch) => updateJournal(entry.id, patch)}
            onDelete={() => deleteJournal(entry.id)}
          />
        ))}
      </div>
    </div>
  );
}

function JournalFields({
  value,
  onChange,
}: {
  value: Partial<DailyJournalEntry>;
  onChange: (patch: Partial<DailyJournalEntry>) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <Field label="Market Conditions">
        <TextArea rows={2} value={value.marketConditions ?? ""} onChange={(e) => onChange({ marketConditions: e.target.value })} />
      </Field>
      <Field label="Bias / Plan">
        <TextArea rows={2} value={value.bias ?? ""} onChange={(e) => onChange({ bias: e.target.value })} />
      </Field>
      <Field label="What I Saw">
        <TextArea rows={3} value={value.saw ?? ""} onChange={(e) => onChange({ saw: e.target.value })} />
      </Field>
      <Field label="Emotional State">
        <TextArea rows={3} value={value.emotionalState ?? ""} onChange={(e) => onChange({ emotionalState: e.target.value })} />
      </Field>
      <Field label="What Went Well">
        <TextArea rows={3} value={value.didWell ?? ""} onChange={(e) => onChange({ didWell: e.target.value })} />
      </Field>
      <Field label="What Went Poorly">
        <TextArea rows={3} value={value.didPoorly ?? ""} onChange={(e) => onChange({ didPoorly: e.target.value })} />
      </Field>
      <Field label="Lessons">
        <TextArea rows={3} value={value.lessons ?? ""} onChange={(e) => onChange({ lessons: e.target.value })} />
      </Field>
    </div>
  );
}

function JournalCard({
  entry,
  tradesForDate,
  onUpdate,
  onDelete,
}: {
  entry: DailyJournalEntry;
  tradesForDate: { date: string; symbol: string; session: string; direction: string; pnl: number; result: string }[];
  onUpdate: (patch: Partial<DailyJournalEntry>) => void;
  onDelete: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [local, setLocal] = useState<Partial<DailyJournalEntry>>(entry);

  function save() {
    onUpdate(local);
    setEditing(false);
  }

  const dayPnl = tradesForDate.reduce((s, t) => s + t.pnl, 0);

  return (
    <Card>
      <div className="p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="font-mono-num font-semibold">{entry.date}</span>
            <div className="flex gap-1.5">
              {(["Yes", "No", "Partial"] as const).map((r) => (
                <span
                  key={r}
                  className={cn(
                    "text-[10px] px-1.5 py-0.5 rounded font-semibold",
                    entry.followedRules === r
                      ? r === "Yes"
                        ? "bg-green-soft text-green"
                        : r === "No"
                        ? "bg-red-soft text-red"
                        : "bg-amber/10 text-amber"
                      : "hidden"
                  )}
                >
                  Rules: {r}
                </span>
              ))}
            </div>
            {tradesForDate.length > 0 && (
              <span className={cn("text-xs font-mono-num", dayPnl >= 0 ? "text-green" : "text-red")}>
                {tradesForDate.length} trade{tradesForDate.length > 1 ? "s" : ""} · {formatCurrency(dayPnl)}
              </span>
            )}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setEditing((e) => !e)}>
              {editing ? "Cancel" : "Edit"}
            </Button>
            <Button variant="danger" size="sm" onClick={onDelete}>×</Button>
          </div>
        </div>

        {editing ? (
          <div className="flex flex-col gap-3">
            <JournalFields value={local} onChange={(patch) => setLocal((prev) => ({ ...prev, ...patch }))} />
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label>Rules Followed</Label>
                <div className="flex gap-2">
                  {(["Yes", "No", "Partial"] as const).map((r) => (
                    <Chip key={r} active={local.followedRules === r} onClick={() => setLocal({ ...local, followedRules: r })}>{r}</Chip>
                  ))}
                  <Chip active={local.followedRules === null} onClick={() => setLocal({ ...local, followedRules: null })}>—</Chip>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="primary" size="sm" onClick={save}>Save</Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-muted leading-relaxed">
            <Text label="Market Conditions">{entry.marketConditions}</Text>
            <Text label="Bias / Plan">{entry.bias}</Text>
            <Text label="What I Saw">{entry.saw}</Text>
            <Text label="Emotional State">{entry.emotionalState}</Text>
            <Text label="What Went Well">{entry.didWell}</Text>
            <Text label="What Went Poorly">{entry.didPoorly}</Text>
            <div className="md:col-span-2">
              <div className="text-[10px] uppercase tracking-wide text-muted mb-0.5">Lessons</div>
              <div className="text-foreground">{entry.lessons || "—"}</div>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}

function Text({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wide text-muted mb-0.5">{label}</div>
      <div className="text-foreground">{children || "—"}</div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label>{label}</Label>
      {children}
    </div>
  );
}