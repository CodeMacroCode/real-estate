"use client";

import React, { useMemo, useState } from "react";
import { Calculator } from "lucide-react";

function formatINR(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return "₹0";
  if (amount >= 10000000) {
    return `₹${(amount / 10000000).toFixed(2)} Cr`;
  }
  if (amount >= 100000) {
    return `₹${(amount / 100000).toFixed(2)} L`;
  }
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

export function ProjectEmiCalculator() {
  const [loanAmount, setLoanAmount] = useState(7500000); // 75 Lakhs
  const [interestRate, setInterestRate] = useState(8.5);
  const [tenureYears, setTenureYears] = useState(20);

  const { monthlyEmi, totalInterest, totalPayment, principalPct } = useMemo(() => {
    const monthlyRate = interestRate / 12 / 100;
    const months = tenureYears * 12;
    if (monthlyRate <= 0 || months <= 0) {
      return {
        monthlyEmi: loanAmount / Math.max(months, 1),
        totalInterest: 0,
        totalPayment: loanAmount,
        principalPct: 100,
      };
    }
    const factor = Math.pow(1 + monthlyRate, months);
    const emi = (loanAmount * monthlyRate * factor) / (factor - 1);
    const total = emi * months;
    const interest = Math.max(0, total - loanAmount);
    const pct = total > 0 ? Math.round((loanAmount / total) * 100) : 100;
    return {
      monthlyEmi: emi,
      totalInterest: interest,
      totalPayment: total,
      principalPct: pct,
    };
  }, [loanAmount, interestRate, tenureYears]);

  return (
    <div className="bg-card-white border border-line rounded-2xl p-6 sm:p-8 shadow-sm">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Sliders */}
        <div className="lg:col-span-7 space-y-6">
          <div>
            <div className="flex items-center justify-between text-xs font-bold mb-2">
              <span className="text-ink uppercase tracking-wider">Loan Amount</span>
              <span className="text-ink-green font-mono text-sm">
                {formatINR(loanAmount)}
              </span>
            </div>
            <input
              type="range"
              min={1000000}
              max={50000000}
              step={500000}
              value={loanAmount}
              onChange={(e) => setLoanAmount(Number(e.target.value))}
              className="w-full accent-brass cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-muted-ink mt-1">
              <span>₹10 L</span>
              <span>₹5 Cr</span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs font-bold mb-2">
              <span className="text-ink uppercase tracking-wider">
                Interest Rate (% p.a.)
              </span>
              <span className="text-ink-green font-mono text-sm">
                {interestRate.toFixed(1)}%
              </span>
            </div>
            <input
              type="range"
              min={6.5}
              max={13}
              step={0.1}
              value={interestRate}
              onChange={(e) => setInterestRate(Number(e.target.value))}
              className="w-full accent-brass cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-muted-ink mt-1">
              <span>6.5%</span>
              <span>13.0%</span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs font-bold mb-2">
              <span className="text-ink uppercase tracking-wider">
                Loan Tenure (Years)
              </span>
              <span className="text-ink-green font-mono text-sm">
                {tenureYears} Years
              </span>
            </div>
            <input
              type="range"
              min={5}
              max={30}
              step={1}
              value={tenureYears}
              onChange={(e) => setTenureYears(Number(e.target.value))}
              className="w-full accent-brass cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-muted-ink mt-1">
              <span>5 Yrs</span>
              <span>30 Yrs</span>
            </div>
          </div>
        </div>

        {/* Result Breakdown */}
        <div className="lg:col-span-5 bg-ink-green text-paper rounded-2xl p-6 space-y-5 border border-brass/40">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-widest text-brass">
              Estimated Monthly EMI
            </span>
            <Calculator className="size-4 text-brass" />
          </div>

          <div className="font-serif text-3xl sm:text-4xl font-bold text-paper">
            ₹{Math.round(monthlyEmi).toLocaleString("en-IN")}
            <span className="text-xs font-sans font-normal text-paper/70 ml-1">
              / mo
            </span>
          </div>

          {/* Visual Principal vs Interest Bar */}
          <div className="space-y-1.5">
            <div className="h-2.5 w-full rounded-full bg-white/15 overflow-hidden flex">
              <div
                className="h-full bg-brass transition-all duration-300"
                style={{ width: `${principalPct}%` }}
              />
            </div>
            <div className="flex justify-between text-[11px] text-paper/80">
              <span>Principal ({principalPct}%)</span>
              <span>Interest ({100 - principalPct}%)</span>
            </div>
          </div>

          <div className="pt-3 border-t border-white/15 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-paper/75">Loan Amount</span>
              <span className="font-semibold">{formatINR(loanAmount)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-paper/75">Total Interest</span>
              <span className="font-semibold">{formatINR(totalInterest)}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-white/15 text-sm font-bold text-brass">
              <span>Total Payment</span>
              <span>{formatINR(totalPayment)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
