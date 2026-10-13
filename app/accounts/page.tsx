"use client";

import { useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/Input";
import { useJournalStore } from "@/lib/store";
import { computeAccountPerformance } from "@/lib/calculations/risk";
import { formatCurrency, formatR } from "@/lib/calculations/trade";
import { Account } from "@/types/account";

export default function AccountsPage() {
  const accounts = useJournalStore((s) => s.accounts);
  const trades = useJournalStore((s) => s.trades);
  const addAccount = useJournalStore((s) => s.addAccount);
  const updateAccount = useJournalStore((s) => s.updateAccount);
  const deleteAccount = useJournalStore((s) => s.deleteAccount);

  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name: "", balance: "10000", currency: "USD" });

  function handleCreate() {
    if (!form.name.trim()) return;
    addAccount({
      name: form.name.trim(),
      startingBalance: parseFloat(form.balance) || 10000,
      currency: form.currency || "USD",
      timezone: "UTC",
      riskModel: "FIXED",
      riskPerTrade: 25,
      riskPercent: 0,
      dailyLossLimit: null,
      maxDrawdownPct: null,
    });
    setCreating(false);
    setForm({ name: "", balance: "10000", currency: "USD" });
  }

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title="Accounts"
        subtitle="Track performance separately per funded / prop / crypto account"
        actions={<Button variant="primary" onClick={() => setCreating(true)}>+ New Account</Button>}
      />
      <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-4 max-w-3xl">
        {creating && (
          <Card>
            <div className="p-4 flex flex-col gap-3">
              <div className="grid grid-cols-3 gap-3">
                <div className="flex flex-col gap-1.5 col-span-3">
                  <Label>Name</Label>
                  <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="$25K Prop Firm" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label>Starting Balance</Label>
                  <Input value={form.balance} onChange={(e) => setForm({ ...form, balance: e.target.value })} />
                </div>
                <div className="flex flex-col gap-1.5 col-span-2">
                  <Label>Currency</Label>
                  <Input value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setCreating(false)}>Cancel</Button>
                <Button variant="primary" onClick={handleCreate}>Create Account</Button>
              </div>
            </div>
          </Card>
        )}

        {accounts.length === 0 && (
          <div className="text-center text-muted py-16 text-sm">No accounts yet.</div>
        )}

        {accounts.map((acc) => {
          const accountTrades = trades.filter((t) => t.accountId === acc.id);
          const perf = computeAccountPerformance(accountTrades, acc.startingBalance);
          return (
            <AccountCard
              key={acc.id}
              account={acc}
              netPnl={perf.netPnl}
              netR={perf.netR}
              winRate={perf.winRate}
              tradeCount={perf.totalTrades}
              endingBalance={perf.endingBalance}
              maxDrawdownPct={perf.maxDrawdownPct}
              onUpdate={(patch) => updateAccount(acc.id, patch)}
              onDelete={() => deleteAccount(acc.id)}
            />
          );
        })}
      </div>
    </div>
  );
}

function AccountCard({
  account,
  netPnl,
  netR,
  winRate,
  tradeCount,
  endingBalance,
  maxDrawdownPct,
  onUpdate,
  onDelete,
}: {
  account: Account;
  netPnl: number;
  netR: number;
  winRate: number;
  tradeCount: number;
  endingBalance: number;
  maxDrawdownPct: number;
  onUpdate: (patch: Partial<Account>) => void;
  onDelete: () => void;
}) {
  const [name, setName] = useState(account.name);
  const [balance, setBalance] = useState(String(account.startingBalance));
  const [risk, setRisk] = useState(String(account.riskPerTrade));
  const [dailyLimit, setDailyLimit] = useState(account.dailyLossLimit != null ? String(account.dailyLossLimit) : "");

  function save() {
    onUpdate({
      name,
      startingBalance: parseFloat(balance) || account.startingBalance,
      riskPerTrade: parseFloat(risk) || account.riskPerTrade,
      dailyLossLimit: dailyLimit === "" ? null : parseFloat(dailyLimit) || null,
    });
  }

  const displayedBalance = endingBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <Card>
      <CardContent className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label>Name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} onBlur={save} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Starting Balance ({account.currency})</Label>
              <Input value={balance} onChange={(e) => setBalance(e.target.value)} onBlur={save} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Risk Per Trade</Label>
              <Input value={risk} onChange={(e) => setRisk(e.target.value)} onBlur={save} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Daily Loss Limit</Label>
              <Input placeholder="—" value={dailyLimit} onChange={(e) => setDailyLimit(e.target.value)} onBlur={save} />
            </div>
          </div>
          <Button variant="danger" size="sm" onClick={onDelete}>×</Button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 pt-2 border-t border-border text-center">
          <Metric label="Ending Balance" value={displayedBalance} />
          <Metric label="Net P&L" value={formatCurrency(netPnl)} tone={netPnl >= 0 ? "green" : "red"} />
          <Metric label="Net R" value={formatR(netR)} tone={netR >= 0 ? "green" : "red"} />
          <Metric label="Win Rate" value={`${winRate.toFixed(1)}%`} />
          <Metric label="Max Drawdown" value={`${Math.abs(maxDrawdownPct).toFixed(2)}%`} tone="red" />
          {tradeCount > 0 && <div className="col-span-full text-[11px] text-muted">{tradeCount} trades logged to this account</div>}
        </div>
      </CardContent>
    </Card>
  );
}

function Metric({ label, value, tone }: { label: string; value: string; tone?: "green" | "red" }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wide text-muted">{label}</div>
      <div className={`font-mono-num font-medium ${tone === "green" ? "text-green" : tone === "red" ? "text-red" : ""}`}>{value}</div>
    </div>
  );
}