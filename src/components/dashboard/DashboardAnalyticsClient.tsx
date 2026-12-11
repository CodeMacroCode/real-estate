"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Building2,
  Layers,
  Users,
  CalendarClock,
  BadgeCheck,
  Inbox,
  UserCheck,
  KeyRound,
  ArrowRight,
  Activity,
  Globe,
  BarChart3,
  PieChart as PieChartIcon,
  GitBranch,
  CheckCircle2,
  Clock,
} from "lucide-react";
import type { ChartSlice, DashboardOverviewData } from "@/services/dashboardService";

export interface DashboardPermissionsFlags {
  canViewProperties: boolean;
  canViewProjects: boolean;
  canViewLeads: boolean;
  canViewAppointments: boolean;
  canViewBookings: boolean;
  canViewInquiries: boolean;
  canViewClients: boolean;
  canViewOwners: boolean;
  canViewWebsite: boolean;
  canViewAuditLogs: boolean;
  canViewStaff: boolean;
}

interface DashboardAnalyticsClientProps {
  overview: DashboardOverviewData;
  permissions: DashboardPermissionsFlags;
  isSuperAdmin: boolean;
  isAdmin: boolean;
  auditCount: number;
}

function formatINRCompact(amount: number): string {
  if (!amount || amount <= 0) return "₹0";
  if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(2)} Cr`;
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(2)} L`;
  if (amount >= 1000) return `₹${(amount / 1000).toFixed(1)}K`;
  return `₹${amount.toLocaleString("en-IN")}`;
}

function formatShortDate(iso: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
}

function formatDateTime(iso: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function DonutChartCard({
  title,
  subtitle,
  slices,
  centerLabel,
}: {
  title: string;
  subtitle: string;
  slices: ChartSlice[];
  centerLabel: string;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const total = slices.reduce((acc, s) => acc + s.value, 0);

  const radius = 52;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;
  const segments = slices.map((slice) => {
    const fraction = total > 0 ? slice.value / total : 0;
    const strokeLength = fraction * circumference;
    const offset = cumulativeOffset;
    cumulativeOffset += strokeLength;
    return {
      ...slice,
      pct: total > 0 ? Math.round(fraction * 100) : 0,
      strokeLength,
      offset,
    };
  });

  const activeSlice = hoveredIdx !== null ? segments[hoveredIdx] : null;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-1">
          <h3 className="text-sm font-bold text-slate-900">{title}</h3>
          <PieChartIcon className="w-4 h-4 text-slate-400" />
        </div>
        <p className="text-xs text-slate-500 mb-4">{subtitle}</p>
      </div>

      {total === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
          No records yet
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row items-center gap-5">
          <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
            <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
              <circle
                cx="70"
                cy="70"
                r={radius}
                fill="transparent"
                stroke="#f1f5f9"
                strokeWidth="18"
              />
              {segments.map((seg, idx) => (
                <circle
                  key={seg.label}
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="transparent"
                  stroke={seg.color}
                  strokeWidth={hoveredIdx === idx ? 21 : 18}
                  strokeDasharray={`${seg.strokeLength} ${circumference}`}
                  strokeDashoffset={-seg.offset}
                  className="transition-all duration-200 cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                />
              ))}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-2">
              <span className="text-xl font-extrabold text-slate-900 leading-none">
                {activeSlice ? activeSlice.value : total}
              </span>
              <span className="text-[10px] font-semibold text-slate-500 mt-1 truncate max-w-[76px]">
                {activeSlice ? `${activeSlice.label} (${activeSlice.pct}%)` : centerLabel}
              </span>
            </div>
          </div>

          <div className="flex-1 w-full space-y-2 max-h-36 overflow-y-auto pr-1">
            {segments.map((seg, idx) => (
              <div
                key={seg.label}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className={`flex items-center justify-between text-xs px-2 py-1 rounded-lg transition cursor-pointer ${
                  hoveredIdx === idx ? "bg-slate-100" : "hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: seg.color }}
                  />
                  <span className="font-medium text-slate-700 truncate">{seg.label}</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="font-bold text-slate-900">{seg.value}</span>
                  <span className="text-[10px] text-slate-400">({seg.pct}%)</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function DashboardAnalyticsClient({
  overview,
  permissions,
  isSuperAdmin,
  isAdmin,
  auditCount,
}: DashboardAnalyticsClientProps) {
  const [recentTab, setRecentTab] = useState<
    "leads" | "bookings" | "inquiries"
  >("leads");

  const { kpis, charts, recentLists } = overview;

  // Flow diagram conversion rates
  const inquiryToLeadPct =
    kpis.inquiries.total > 0
      ? Math.round((kpis.inquiries.converted / kpis.inquiries.total) * 100)
      : 0;
  const leadToVisitPct =
    kpis.leads.total > 0
      ? Math.round((kpis.appointments.total / kpis.leads.total) * 100)
      : 0;
  const visitToConfirmPct =
    kpis.appointments.total > 0
      ? Math.round((kpis.clients.yesConfirmations / kpis.appointments.total) * 100)
      : 0;
  const confirmToBookingPct =
    kpis.clients.yesConfirmations > 0
      ? Math.round((kpis.bookings.total / kpis.clients.yesConfirmations) * 100)
      : kpis.leads.total > 0
      ? Math.round((kpis.bookings.total / kpis.leads.total) * 100)
      : 0;

  const maxTrendVal = Math.max(
    1,
    ...charts.monthlyTrend.flatMap((m) => [m.leads, m.bookings])
  );

  return (
    <div className="space-y-8">
      {/* SECTION 1: ALL-MODEL KPI OVERVIEW GRID */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Activity className="w-5 h-5 text-blue-600" />
              <span>All-Module CRM Overview</span>
            </h2>
            <p className="text-xs text-slate-500">
              Live snapshot across Inventory, Pipeline, Deals, Clients, Owners & Website models
            </p>
          </div>
          {(isSuperAdmin || isAdmin) && permissions.canViewWebsite && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 font-medium text-slate-700">
                <Globe className="w-3.5 h-3.5 text-blue-600" />
                {kpis.system.domainsCount} Domains
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 font-medium text-slate-700">
                Forms: {kpis.system.customFormsCount}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 font-medium text-slate-700">
                Scheduled Posts: {kpis.system.scheduledPostsCount}
              </span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {permissions.canViewProperties && (
            <Link
              href="/properties"
              className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:border-blue-400 hover:shadow-md transition"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Properties
                </span>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <Building2 className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline justify-between">
                <span className="text-2xl font-extrabold text-slate-900">
                  {kpis.properties.total}
                </span>
                <span className="text-xs font-semibold text-emerald-600">
                  {kpis.properties.available} Available
                </span>
              </div>
              <p className="mt-2 text-[11px] text-slate-500">
                Portfolio: <strong className="text-slate-700">{formatINRCompact(kpis.properties.totalPortfolioValue)}</strong> • {kpis.properties.soldOrRented} Closed
              </p>
            </Link>
          )}

          {permissions.canViewProjects && (
            <Link
              href="/projects"
              className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:border-indigo-400 hover:shadow-md transition"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Projects & Units
                </span>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Layers className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline justify-between">
                <span className="text-2xl font-extrabold text-slate-900">
                  {kpis.projects.total}
                </span>
                <span className="text-xs font-semibold text-indigo-600">
                  {kpis.projects.availableUnits}/{kpis.projects.totalUnits} Units Free
                </span>
              </div>
              <p className="mt-2 text-[11px] text-slate-500">
                {kpis.projects.bookedOrSoldUnits} Units Booked / Sold
              </p>
            </Link>
          )}

          {permissions.canViewLeads && (
            <Link
              href="/leads"
              className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:border-emerald-400 hover:shadow-md transition"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  CRM Leads
                </span>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <Users className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline justify-between">
                <span className="text-2xl font-extrabold text-slate-900">
                  {kpis.leads.total}
                </span>
                <span className="text-xs font-semibold text-emerald-600">
                  {kpis.leads.conversionRate}% Win Rate
                </span>
              </div>
              <p className="mt-2 text-[11px] text-slate-500">
                +{kpis.leads.newToday} Today • {kpis.leads.active} Active • {kpis.leads.pending} Pending
              </p>
            </Link>
          )}

          {permissions.canViewAppointments && (
            <Link
              href="/appointments"
              className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:border-amber-400 hover:shadow-md transition"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Site Visits & Calls
                </span>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                  <CalendarClock className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline justify-between">
                <span className="text-2xl font-extrabold text-slate-900">
                  {kpis.appointments.total}
                </span>
                <span className="text-xs font-semibold text-amber-600">
                  {kpis.appointments.todayCount} Today
                </span>
              </div>
              <p className="mt-2 text-[11px] text-slate-500">
                {kpis.appointments.upcomingCount} Upcoming •{" "}
                <span className={kpis.appointments.overdueCount > 0 ? "text-red-600 font-semibold" : ""}>
                  {kpis.appointments.overdueCount} Overdue
                </span>
              </p>
            </Link>
          )}

          {permissions.canViewBookings && (
            <Link
              href="/bookings"
              className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:border-violet-400 hover:shadow-md transition"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Bookings & Revenue
                </span>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                  <BadgeCheck className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline justify-between">
                <span className="text-2xl font-extrabold text-slate-900">
                  {kpis.bookings.total}
                </span>
                <span className="text-xs font-semibold text-violet-600">
                  {formatINRCompact(kpis.bookings.totalAgreementValue)}
                </span>
              </div>
              <p className="mt-2 text-[11px] text-slate-500">
                Collected: <strong className="text-slate-700">{formatINRCompact(kpis.bookings.totalCollected)}</strong> • Due: {formatINRCompact(kpis.bookings.totalBalance)}
              </p>
            </Link>
          )}

          {permissions.canViewInquiries && (
            <Link
              href="/inquiries"
              className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:border-cyan-400 hover:shadow-md transition"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Public Inquiries
                </span>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-50 text-cyan-600">
                  <Inbox className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline justify-between">
                <span className="text-2xl font-extrabold text-slate-900">
                  {kpis.inquiries.total}
                </span>
                <span className="text-xs font-semibold text-rose-600">
                  {kpis.inquiries.pending} Pending
                </span>
              </div>
              <p className="mt-2 text-[11px] text-slate-500">
                {kpis.inquiries.converted} Converted to Leads
              </p>
            </Link>
          )}

          {permissions.canViewClients && (
            <Link
              href="/client-information"
              className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:border-pink-400 hover:shadow-md transition"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Clients & Confirmations
                </span>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-pink-50 text-pink-600">
                  <UserCheck className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline justify-between">
                <span className="text-2xl font-extrabold text-slate-900">
                  {kpis.clients.total}
                </span>
                <span className="text-xs font-semibold text-pink-600">
                  {kpis.clients.vipCount} VIP
                </span>
              </div>
              <p className="mt-2 text-[11px] text-slate-500">
                {kpis.clients.activeRequirements} Requirements • {kpis.clients.pendingConfirmations} Pending Confirm
              </p>
            </Link>
          )}

          {permissions.canViewOwners && (
            <Link
              href="/owners"
              className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:border-orange-400 hover:shadow-md transition"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Property Owners
                </span>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                  <KeyRound className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline justify-between">
                <span className="text-2xl font-extrabold text-slate-900">
                  {kpis.owners.total}
                </span>
                <span className="text-xs font-semibold text-slate-500">
                  Verified Sellers
                </span>
              </div>
              <p className="mt-2 text-[11px] text-slate-500">
                Supply partners linked to Properties
              </p>
            </Link>
          )}
        </div>
      </div>

      {/* SECTION 2: CRM END-TO-END FLOW DIAGRAM */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <GitBranch className="w-5 h-5 text-blue-600" />
              <span>CRM End-to-End Flow Diagram</span>
            </h2>
            <p className="text-xs text-slate-500">
              Visual conversion pipeline across every connected module in your CRM
            </p>
          </div>
          <span className="text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-full px-3 py-1">
            Live Funnel Health
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-3 items-stretch">
          {/* Stage 1: Public Inquiries */}
          <Link
            href="/inquiries"
            className="relative rounded-xl border border-cyan-200 bg-cyan-50/50 p-4 hover:bg-cyan-50 transition flex flex-col justify-between"
          >
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-700">
                1. Traffic & Enquiries
              </span>
              <p className="mt-1 text-2xl font-extrabold text-slate-900">{kpis.inquiries.total}</p>
              <p className="text-xs font-medium text-slate-600">PublicInquiry</p>
            </div>
            <div className="mt-3 pt-2 border-t border-cyan-200/70 flex items-center justify-between text-[11px]">
              <span className="text-cyan-800 font-semibold">{inquiryToLeadPct}% Synced</span>
              <ArrowRight className="w-3.5 h-3.5 text-cyan-600 hidden md:block" />
            </div>
          </Link>

          {/* Stage 2: Leads */}
          <Link
            href="/leads"
            className="relative rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 hover:bg-emerald-50 transition flex flex-col justify-between"
          >
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                2. Lead Pipeline
              </span>
              <p className="mt-1 text-2xl font-extrabold text-slate-900">{kpis.leads.total}</p>
              <p className="text-xs font-medium text-slate-600">Lead ({kpis.leads.active} Active)</p>
            </div>
            <div className="mt-3 pt-2 border-t border-emerald-200/70 flex items-center justify-between text-[11px]">
              <span className="text-emerald-800 font-semibold">{leadToVisitPct}% Visit Rate</span>
              <ArrowRight className="w-3.5 h-3.5 text-emerald-600 hidden md:block" />
            </div>
          </Link>

          {/* Stage 3: Site Visits / Appointments */}
          <Link
            href="/appointments"
            className="relative rounded-xl border border-amber-200 bg-amber-50/50 p-4 hover:bg-amber-50 transition flex flex-col justify-between"
          >
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700">
                3. Site Visits
              </span>
              <p className="mt-1 text-2xl font-extrabold text-slate-900">{kpis.appointments.total}</p>
              <p className="text-xs font-medium text-slate-600">
                Appointment ({kpis.appointments.completedCount} Done)
              </p>
            </div>
            <div className="mt-3 pt-2 border-t border-amber-200/70 flex items-center justify-between text-[11px]">
              <span className="text-amber-800 font-semibold">{visitToConfirmPct}% YES Rate</span>
              <ArrowRight className="w-3.5 h-3.5 text-amber-600 hidden md:block" />
            </div>
          </Link>

          {/* Stage 4: Client Confirmations */}
          <Link
            href="/client-confirmations"
            className="relative rounded-xl border border-pink-200 bg-pink-50/50 p-4 hover:bg-pink-50 transition flex flex-col justify-between"
          >
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-pink-700">
                4. Confirmations
              </span>
              <p className="mt-1 text-2xl font-extrabold text-slate-900">
                {kpis.clients.yesConfirmations}
              </p>
              <p className="text-xs font-medium text-slate-600">
                YES ({kpis.clients.pendingConfirmations} Pending)
              </p>
            </div>
            <div className="mt-3 pt-2 border-t border-pink-200/70 flex items-center justify-between text-[11px]">
              <span className="text-pink-800 font-semibold">{confirmToBookingPct}% Booked</span>
              <ArrowRight className="w-3.5 h-3.5 text-pink-600 hidden md:block" />
            </div>
          </Link>

          {/* Stage 5: Bookings + Audit */}
          <Link
            href="/bookings"
            className="relative rounded-xl border border-violet-200 bg-violet-50/50 p-4 hover:bg-violet-50 transition flex flex-col justify-between"
          >
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-violet-700">
                5. Final Bookings
              </span>
              <p className="mt-1 text-2xl font-extrabold text-slate-900">{kpis.bookings.total}</p>
              <p className="text-xs font-medium text-slate-600">
                {formatINRCompact(kpis.bookings.totalAgreementValue)}
              </p>
            </div>
            <div className="mt-3 pt-2 border-t border-violet-200/70 flex items-center justify-between text-[11px]">
              <span className="text-violet-800 font-semibold">
                {permissions.canViewAuditLogs ? `${auditCount} Audit Logs` : `${kpis.bookings.soldBookings} Sold`}
              </span>
              <CheckCircle2 className="w-3.5 h-3.5 text-violet-600" />
            </div>
          </Link>
        </div>
      </div>

      {/* SECTION 3: PIE / DONUT CHARTS + 6-MONTH TREND */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <DonutChartCard
          title="Property Inventory by Status"
          subtitle="Distribution across Available, Hold, Booked, Sold & Rented"
          slices={charts.propertyStatus}
          centerLabel="Properties"
        />

        <DonutChartCard
          title="Lead Sources Breakdown"
          subtitle="Where your CRM leads originate (Website, Meta, GoogleAds, etc.)"
          slices={charts.leadSources}
          centerLabel="Total Leads"
        />

        <DonutChartCard
          title="Property Category Mix"
          subtitle="Residential vs Commercial vs Land vs Special Investment"
          slices={charts.propertyCategory}
          centerLabel="Categories"
        />

        <DonutChartCard
          title="Project Units & Booking Split"
          subtitle="ProjectUnit availability across towers and floors"
          slices={
            charts.projectUnitStatus.length > 0
              ? charts.projectUnitStatus
              : charts.bookingStatus
          }
          centerLabel={charts.projectUnitStatus.length > 0 ? "Project Units" : "Bookings"}
        />
      </div>

      {/* 6-Month Leads vs Bookings Bar Chart */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-indigo-600" />
              <span>6-Month Leads vs Bookings Trend</span>
            </h3>
            <p className="text-xs text-slate-500">Monthly inflow vs closed/active bookings</p>
          </div>
          <div className="flex items-center gap-4 text-xs font-medium">
            <span className="flex items-center gap-1.5 text-slate-600">
              <span className="w-3 h-3 rounded-sm bg-blue-500 inline-block" /> Leads
            </span>
            <span className="flex items-center gap-1.5 text-slate-600">
              <span className="w-3 h-3 rounded-sm bg-emerald-500 inline-block" /> Bookings
            </span>
          </div>
        </div>

        <div className="grid grid-cols-6 gap-3 items-end h-44 pt-4 border-b border-slate-100">
          {charts.monthlyTrend.map((point) => {
            const leadH = Math.max(6, Math.round((point.leads / maxTrendVal) * 100));
            const bkgH = Math.max(6, Math.round((point.bookings / maxTrendVal) * 100));
            return (
              <div key={point.month} className="flex flex-col items-center justify-end h-full gap-2">
                <div className="flex items-end gap-1.5 w-full justify-center h-32">
                  <div
                    title={`${point.leads} Leads`}
                    className="w-4 sm:w-6 rounded-t-md bg-blue-500/90 hover:bg-blue-600 transition-all relative group"
                    style={{ height: `${point.leads === 0 ? 4 : leadH}%` }}
                  >
                    <span className="opacity-0 group-hover:opacity-100 absolute -top-5 left-1/2 -translate-x-1/2 text-[10px] font-bold text-slate-700">
                      {point.leads}
                    </span>
                  </div>
                  <div
                    title={`${point.bookings} Bookings`}
                    className="w-4 sm:w-6 rounded-t-md bg-emerald-500/90 hover:bg-emerald-600 transition-all relative group"
                    style={{ height: `${point.bookings === 0 ? 4 : bkgH}%` }}
                  >
                    <span className="opacity-0 group-hover:opacity-100 absolute -top-5 left-1/2 -translate-x-1/2 text-[10px] font-bold text-slate-700">
                      {point.bookings}
                    </span>
                  </div>
                </div>
                <span className="text-xs font-semibold text-slate-600 pb-1">{point.month}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* SECTION 5: LIVE MODULE RECORDS & TOP PROJECTS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 cols: Tabbed Recent Activity across Models */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-blue-600" />
              <span>Live Module Feed</span>
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "leads", label: "Leads" },
                  { id: "bookings", label: "Bookings" },
                  { id: "inquiries", label: "Inquiries" },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setRecentTab(t.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                    recentTab === t.id
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {recentTab === "leads" && (
            <div className="space-y-2.5">
              {recentLists.recentLeads.length === 0 ? (
                <p className="text-xs text-slate-400 py-8 text-center">No recent leads.</p>
              ) : (
                recentLists.recentLeads.map((l) => (
                  <div
                    key={l._id}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-100 bg-slate-50/70"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">{l.clientName}</p>
                      <p className="text-xs text-slate-500">
                        Source: {l.source} {l.assignedSubRoleName ? `• ${l.assignedSubRoleName}` : ""}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                        {l.status}
                      </span>
                      <p className="text-[10px] text-slate-400 mt-1">{formatShortDate(l.createdAt)}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {recentTab === "bookings" && (
            <div className="space-y-2.5">
              {recentLists.recentBookings.length === 0 ? (
                <p className="text-xs text-slate-400 py-8 text-center">No recent bookings.</p>
              ) : (
                recentLists.recentBookings.map((b) => (
                  <div
                    key={b._id}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-100 bg-slate-50/70"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {b.inventoryLabel}
                      </p>
                      <p className="text-xs text-slate-500">
                        {b.bookingNumber} • Paid: {formatINRCompact(b.totalPaid)}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs font-bold text-slate-900">
                        {formatINRCompact(b.agreementValue)}
                      </p>
                      <span className="inline-block mt-0.5 text-[10px] font-semibold px-2 py-0.5 rounded bg-violet-100 text-violet-800">
                        {b.bookingStatus}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {recentTab === "inquiries" && (
            <div className="space-y-2.5">
              {recentLists.recentInquiries.length === 0 ? (
                <p className="text-xs text-slate-400 py-8 text-center">No recent public inquiries.</p>
              ) : (
                recentLists.recentInquiries.map((inq) => (
                  <div
                    key={inq._id}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-100 bg-slate-50/70"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">{inq.name}</p>
                      <p className="text-xs text-slate-500">
                        {inq.inquiryType} • {inq.phone}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded bg-cyan-100 text-cyan-800">
                        {inq.status.replace(/_/g, " ")}
                      </span>
                      <p className="text-[10px] text-slate-400 mt-1">{formatShortDate(inq.createdAt)}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Right Col: Top Projects Inventory Progress */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Layers className="w-4 h-4 text-indigo-600" />
              <span>Projects Unit Inventory</span>
            </h3>
            <Link href="/projects" className="text-xs font-semibold text-blue-600 hover:underline">
              View all
            </Link>
          </div>
          {recentLists.topProjects.length === 0 ? (
            <p className="text-xs text-slate-400 py-8 text-center">No projects found.</p>
          ) : (
            <div className="space-y-4">
              {recentLists.topProjects.map((p) => {
                const sold = Math.max(0, p.totalUnits - p.availableUnits);
                const fillPct = p.totalUnits > 0 ? Math.round((sold / p.totalUnits) * 100) : 0;
                return (
                  <div key={p._id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-900 truncate max-w-[160px]">
                        {p.name}
                      </span>
                      <span className="text-slate-500">
                        {p.availableUnits}/{p.totalUnits} free
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-indigo-600 rounded-full transition-all"
                        style={{ width: `${fillPct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-slate-400">
                      <span>{p.city || "Location"}</span>
                      <span>{p.constructionStatus}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
