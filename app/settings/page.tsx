"use client";

import { useRef, useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/Input";
import { useJournalStore } from "@/lib/store";
import { downloadJson } from "@/lib/storage/local";

export default function SettingsPage() {
  const settings = useJournalStore((s) => s.settings);
  const updateSettings = useJournalStore((s) => s.updateSettings);
  const trades = useJournalStore((s) => s.trades);
  const backtests = useJournalStore((s) => s.backtests);
  const strategies = useJournalStore((s) => s.strategies);
  const instruments = useJournalStore((s) => s.instruments);
  const accounts = useJournalStore((s) => s.accounts);
  const journalEntries = useJournalStore((s) => s.journalEntries);
  const customTags = useJournalStore((s) => s.customTags);
  const importData = useJournalStore((s) => s.importData);
  const resetToSeed = useJournalStore((s) => s.resetToSeed);

  const [accountSize, setAccountSize] = useState(String(settings.accountSize));
  const [riskPerTrade, setRiskPerTrade] = useState(String(settings.riskPerTrade));
  const [riskPercent, setRiskPercent] = useState(String(settings.riskPercent));
  const [riskModel, setRiskModel] = useState(settings.riskModel);
  const [pipSize, setPipSize] = useState(String(settings.pipSize));
  const [pointSize, setPointSize] = useState(String(settings.pointSize));
  const fileRef = useRef<HTMLInputElement>(null);

  function save() {
    updateSettings({
      accountSize: parseFloat(accountSize) || settings.accountSize,
      riskPerTrade: parseFloat(riskPerTrade) || settings.riskPerTrade,
      riskPercent: parseFloat(riskPercent) || settings.riskPercent,
      riskModel,
      pipSize: parseFloat(pipSize) || settings.pipSize,
      pointSize: parseFloat(pointSize) || settings.pointSize,
    });
  }

  function exportJson() {
    downloadJson("gold-journal-export.json", {
      version: 2,
      trades,
      backtests,
      strategies,
      instruments,
      accounts,
      journalEntries,
      customTags,
      settings,
    });
  }

  function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result as string);
        importData(data);
      } catch {
        alert("Invalid JSON file");
      }
    };
    reader.readAsText(file);
  }

  return (
    <div className="flex flex-col h-full">
      <PageHeader title="Settings" subtitle="Account, risk, and pip conventions" />
      <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6 max-w-2xl">
        <Card>
          <CardHeader>
            <CardTitle>Account & Risk</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <Label>Account Size ($)</Label>
              <Input value={accountSize} onChange={(e) => setAccountSize(e.target.value)} onBlur={save} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Default Risk Per Trade ($)</Label>
              <Input value={riskPerTrade} onChange={(e) => setRiskPerTrade(e.target.value)} onBlur={save} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Risk Model</Label>
              <select
                value={riskModel}
                onChange={(e) => setRiskModel(e.target.value as "FIXED" | "PERCENT" | "CUSTOM")}
                onBlur={save}
                className="h-8 px-2 rounded-md bg-surface-2 border border-border text-sm text-foreground font-mono-num focus:outline-none focus:ring-1 focus:ring-accent"
              >
                <option value="FIXED">Fixed $ per trade</option>
                <option value="PERCENT">% of equity</option>
                <option value="CUSTOM">Custom</option>
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Risk % of Equity</Label>
              <Input value={riskPercent} onChange={(e) => setRiskPercent(e.target.value)} onBlur={save} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Pip / Point Configuration</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <Label>Pip Size (price per pip)</Label>
              <Input value={pipSize} onChange={(e) => setPipSize(e.target.value)} onBlur={save} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Point / Increment Size</Label>
              <Input value={pointSize} onChange={(e) => setPointSize(e.target.value)} onBlur={save} />
            </div>
            <p className="col-span-2 text-[11px] text-muted leading-relaxed">
              For XAUUSD, define your own convention (e.g. 0.1 price move = 1 pip). All distance
              calculations across the app use this setting — nothing is hardcoded.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Data</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div className="flex gap-2">
              <Button variant="outline" onClick={exportJson}>Export JSON</Button>
              <Button variant="outline" onClick={() => fileRef.current?.click()}>Import JSON</Button>
              <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={handleImport} />
            </div>
            <div className="pt-2 border-t border-border">
              <Button
                variant="danger"
                size="sm"
                onClick={() => {
                  if (confirm("Reset all data back to the seeded example? This cannot be undone.")) resetToSeed();
                }}
              >
                Reset to Seed Data
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
