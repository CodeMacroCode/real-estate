import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/mongodb/db";
import { Property } from "@/models/Property";
import { Project } from "@/models/Project";
import { ProjectUnit } from "@/models/ProjectUnit";
import { Lead } from "@/models/Lead";
import { Appointment } from "@/models/Appointment";
import { Booking } from "@/models/Booking";
import { Client } from "@/models/Client";
import { ClientConfirmation } from "@/models/ClientConfirmation";
import { ClientRequirement } from "@/models/ClientRequirement";
import { Owner } from "@/models/Owner";
import { PublicInquiry } from "@/models/PublicInquiry";
import { AgencyDomain } from "@/models/AgencyDomain";
import { CustomForm } from "@/models/CustomForm";
import { SocialScheduledPost } from "@/models/SocialPublisher";

export interface ChartSlice {
  label: string;
  value: number;
  color: string;
}

export interface MonthlyTrendPoint {
  month: string;
  leads: number;
  bookings: number;
}

export interface StaffLeaderboardItem {
  staffId: string;
  name: string;
  leadsAssigned: number;
  leadsCompleted: number;
  conversionPct: number;
}

export interface DashboardOverviewData {
  kpis: {
    properties: {
      total: number;
      available: number;
      holdOrBooked: number;
      soldOrRented: number;
      totalPortfolioValue: number;
    };
    projects: {
      total: number;
      totalUnits: number;
      availableUnits: number;
      bookedOrSoldUnits: number;
    };
    leads: {
      total: number;
      pending: number;
      active: number;
      completed: number;
      newToday: number;
      conversionRate: number;
    };
    appointments: {
      total: number;
      todayCount: number;
      upcomingCount: number;
      completedCount: number;
      overdueCount: number;
    };
    bookings: {
      total: number;
      activeBookings: number;
      soldBookings: number;
      totalAgreementValue: number;
      totalCollected: number;
      totalBalance: number;
    };
    inquiries: {
      total: number;
      pending: number;
      converted: number;
    };
    clients: {
      total: number;
      vipCount: number;
      activeRequirements: number;
      pendingConfirmations: number;
      yesConfirmations: number;
    };
    owners: {
      total: number;
    };
    system: {
      domainsCount: number;
      customFormsCount: number;
      scheduledPostsCount: number;
    };
  };
  charts: {
    propertyStatus: ChartSlice[];
    propertyCategory: ChartSlice[];
    projectUnitStatus: ChartSlice[];
    leadSources: ChartSlice[];
    bookingStatus: ChartSlice[];
    monthlyTrend: MonthlyTrendPoint[];
  };
  creativeAnalysis: {
    supplyDemand: {
      activeRequirementsCount: number;
      matchingPropertiesCount: number;
      topRequestedCity: string;
      avgMaxBudget: number;
    };
    hotAndColdLeads: {
      todayScheduledCount: number;
      staleLeadsCount: number;
      pendingInquiriesCount: number;
    };
    channelWinner: {
      topVolumeSource: string;
      topVolumeCount: number;
      topConverterSource: string;
      topConverterCount: number;
    };
    inventoryVelocity: {
      topProjectName: string;
      topProjectSoldPct: number;
      agingPropertiesCount: number;
    };
    bookingMomentum: {
      thisMonthBookings: number;
      lastMonthBookings: number;
      thisMonthValue: number;
      lastMonthValue: number;
      growthPct: number;
    };
    staffLeaderboard: StaffLeaderboardItem[];
  };
  recentLists: {
    upcomingAppointments: Array<{
      _id: string;
      clientName: string;
      clientPhone: string;
      meetingType: string;
      meetingDate: string;
      status: string;
      agenda: string;
    }>;
    recentLeads: Array<{
      _id: string;
      clientName: string;
      source: string;
      status: string;
      assignedSubRoleName?: string;
      createdAt: string;
    }>;
    recentBookings: Array<{
      _id: string;
      bookingNumber: string;
      inventoryLabel: string;
      bookingStatus: string;
      agreementValue: number;
      totalPaid: number;
      createdAt: string;
    }>;
    recentInquiries: Array<{
      _id: string;
      name: string;
      phone: string;
      inquiryType: string;
      status: string;
      createdAt: string;
    }>;
    topProjects: Array<{
      _id: string;
      name: string;
      city: string;
      constructionStatus: string;
      totalUnits: number;
      availableUnits: number;
    }>;
  };
}

export interface DashboardScopeInput {
  roleSlug: string;
  userId: string;
  agencyAdminId?: string;
}

const STATUS_COLORS: Record<string, string> = {
  Available: "#10b981",
  Hold: "#f59e0b",
  Booked: "#3b82f6",
  Sold: "#6366f1",
  Rented: "#8b5cf6",
  Leased: "#06b6d4",
  Blocked: "#ef4444",
  Archived: "#94a3b8",
  Cancelled: "#ef4444",
  Residential: "#3b82f6",
  Commercial: "#8b5cf6",
  Land: "#10b981",
  "Special Investment": "#f59e0b",
  Meta: "#2563eb",
  Website: "#10b981",
  GoogleAds: "#f59e0b",
  LinkedIn: "#0284c7",
  DynamicForm: "#8b5cf6",
  Manual: "#64748b",
};

const PALETTE = ["#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899", "#06b6d4", "#64748b"];

function toSlices(rows: Array<{ _id: string | null; count: number }>): ChartSlice[] {
  return rows
    .filter((r) => r.count > 0)
    .map((r, idx) => {
      const label = r._id || "Other";
      return {
        label,
        value: r.count,
        color: STATUS_COLORS[label] || PALETTE[idx % PALETTE.length],
      };
    });
}

export async function getDashboardOverview(
  scope: DashboardScopeInput
): Promise<DashboardOverviewData> {
  await connectToDatabase();

  const isSuperAdmin = scope.roleSlug === "super_admin";
  const isAdmin = scope.roleSlug === "admin" || scope.roleSlug === "sub_admin";
  const isSubRole = !isSuperAdmin && !isAdmin;

  const adminFilter: Record<string, unknown> = {};
  if (!isSuperAdmin && scope.agencyAdminId && mongoose.Types.ObjectId.isValid(scope.agencyAdminId)) {
    adminFilter.adminId = new mongoose.Types.ObjectId(scope.agencyAdminId);
  }

  const staffObjectId =
    isSubRole && mongoose.Types.ObjectId.isValid(scope.userId)
      ? new mongoose.Types.ObjectId(scope.userId)
      : null;

  const notDeleted = { isDeleted: { $ne: true } };
  const propertyMatch = { ...adminFilter, ...notDeleted };
  const projectMatch = { ...adminFilter, ...notDeleted };
  const leadMatch: Record<string, unknown> = {
    ...adminFilter,
    ...notDeleted,
    ...(staffObjectId ? { assignedSubRoleId: staffObjectId } : {}),
  };
  const appointmentMatch: Record<string, unknown> = {
    ...adminFilter,
    ...notDeleted,
    ...(staffObjectId ? { assignedSubRoleId: staffObjectId } : {}),
  };
  const bookingMatch = { ...adminFilter };
  const clientMatch = { ...adminFilter, ...notDeleted };
  const confirmationMatch = { ...adminFilter, ...notDeleted };
  const requirementMatch = { ...adminFilter, isActive: true };
  const ownerMatch = { ...adminFilter, ...notDeleted };
  const inquiryMatch = { ...adminFilter };
  const unitMatch = { ...adminFilter };

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);

  const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

  const [
    propertyStatusAgg,
    propertyCategoryAgg,
    propertyValueAgg,
    agingPropertiesCount,
    projectsCount,
    projectUnitsTotalsAgg,
    projectUnitStatusAgg,
    topProjectsRaw,
    leadStatusAgg,
    leadSourceAgg,
    leadCompletedBySourceAgg,
    newLeadsTodayCount,
    staleLeadsCount,
    staffLeaderboardAgg,
    appointmentStatsAgg,
    upcomingAppointmentsRaw,
    bookingStatusAgg,
    bookingFinancialAgg,
    bookingMomentumAgg,
    recentBookingsRaw,
    inquiryStatusAgg,
    recentInquiriesRaw,
    clientStatsAgg,
    activeRequirementsRaw,
    confirmationStatsAgg,
    ownersCount,
    domainsCount,
    customFormsCount,
    scheduledPostsCount,
    leadsMonthlyAgg,
    bookingsMonthlyAgg,
    recentLeadsRaw,
  ] = await Promise.all([
    Property.aggregate([
      { $match: propertyMatch },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    Property.aggregate([
      { $match: propertyMatch },
      { $group: { _id: "$propertyCategory", count: { $sum: 1 } } },
    ]),
    Property.aggregate([
      { $match: { ...propertyMatch, status: { $ne: "Archived" } } },
      { $group: { _id: null, totalValue: { $sum: { $ifNull: ["$pricing.price", 0] } } } },
    ]),
    Property.countDocuments({
      ...propertyMatch,
      status: "Available",
      createdAt: { $lte: sixtyDaysAgo },
    }),
    Project.countDocuments(projectMatch),
    Project.aggregate([
      { $match: projectMatch },
      {
        $group: {
          _id: null,
          totalUnits: { $sum: { $ifNull: ["$totalUnits", 0] } },
          availableUnits: { $sum: { $ifNull: ["$availableUnits", 0] } },
        },
      },
    ]),
    ProjectUnit.aggregate([
      { $match: unitMatch },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    Project.find(projectMatch)
      .select("name location.city constructionStatus totalUnits availableUnits")
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    Lead.aggregate([
      { $match: leadMatch },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    Lead.aggregate([
      { $match: leadMatch },
      { $group: { _id: "$source", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Lead.aggregate([
      { $match: { ...leadMatch, status: "Completed" } },
      { $group: { _id: "$source", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Lead.countDocuments({ ...leadMatch, createdAt: { $gte: startOfToday } }),
    Lead.countDocuments({
      ...leadMatch,
      status: { $in: ["Pending", "Assigned", "In-Progress"] },
      updatedAt: { $lte: sevenDaysAgo },
    }),
    Lead.aggregate([
      { $match: { ...adminFilter, ...notDeleted, assignedSubRoleId: { $ne: null } } },
      {
        $group: {
          _id: "$assignedSubRoleId",
          name: { $first: "$assignedSubRoleName" },
          leadsAssigned: { $sum: 1 },
          leadsCompleted: {
            $sum: { $cond: [{ $eq: ["$status", "Completed"] }, 1, 0] },
          },
        },
      },
      { $sort: { leadsCompleted: -1, leadsAssigned: -1 } },
      { $limit: 5 },
    ]),
    Appointment.aggregate([
      { $match: appointmentMatch },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          completedCount: {
            $sum: { $cond: [{ $eq: ["$status", "Completed"] }, 1, 0] },
          },
          todayCount: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $gte: ["$meetingDate", startOfToday] },
                    { $lte: ["$meetingDate", endOfToday] },
                    { $ne: ["$status", "Cancelled"] },
                  ],
                },
                1,
                0,
              ],
            },
          },
          upcomingCount: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $gte: ["$meetingDate", startOfToday] },
                    { $in: ["$status", ["Scheduled", "Rescheduled"]] },
                  ],
                },
                1,
                0,
              ],
            },
          },
          overdueCount: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $lt: ["$meetingDate", startOfToday] },
                    { $in: ["$status", ["Scheduled", "Rescheduled"]] },
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
      },
    ]),
    Appointment.find({
      ...appointmentMatch,
      meetingDate: { $gte: startOfToday },
      status: { $in: ["Scheduled", "Rescheduled"] },
    })
      .select("clientName clientPhone meetingType meetingDate status agenda")
      .sort({ meetingDate: 1 })
      .limit(5)
      .lean(),
    Booking.aggregate([
      { $match: bookingMatch },
      { $group: { _id: "$bookingStatus", count: { $sum: 1 } } },
    ]),
    Booking.aggregate([
      { $match: { ...bookingMatch, bookingStatus: { $ne: "Cancelled" } } },
      {
        $group: {
          _id: null,
          totalAgreementValue: { $sum: { $ifNull: ["$agreementValue", 0] } },
          totalCollected: { $sum: { $ifNull: ["$totalPaid", 0] } },
          totalBalance: { $sum: { $ifNull: ["$balanceAmount", 0] } },
        },
      },
    ]),
    Booking.aggregate([
      {
        $match: {
          ...bookingMatch,
          bookingStatus: { $ne: "Cancelled" },
          createdAt: { $gte: startOfLastMonth },
        },
      },
      {
        $group: {
          _id: {
            $cond: [{ $gte: ["$createdAt", startOfThisMonth] }, "thisMonth", "lastMonth"],
          },
          count: { $sum: 1 },
          value: { $sum: { $ifNull: ["$agreementValue", 0] } },
        },
      },
    ]),
    Booking.find(bookingMatch)
      .select("bookingNumber inventoryLabel bookingStatus agreementValue totalPaid createdAt")
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    PublicInquiry.aggregate([
      { $match: inquiryMatch },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    PublicInquiry.find(inquiryMatch)
      .select("name phone inquiryType status createdAt")
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    Client.aggregate([
      { $match: clientMatch },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          vipCount: { $sum: { $cond: [{ $eq: ["$status", "VIP"] }, 1, 0] } },
        },
      },
    ]),
    ClientRequirement.find(requirementMatch)
      .select("maxBudget preferredLocations")
      .lean(),
    ClientConfirmation.aggregate([
      { $match: confirmationMatch },
      { $group: { _id: "$clientConfirmation", count: { $sum: 1 } } },
    ]),
    Owner.countDocuments(ownerMatch),
    AgencyDomain.countDocuments({ ...adminFilter, ...notDeleted }),
    CustomForm.countDocuments({ ...adminFilter, ...notDeleted }),
    SocialScheduledPost.countDocuments({ ...adminFilter, status: "Scheduled" }),
    Lead.aggregate([
      { $match: { ...leadMatch, createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { year: { $year: "$createdAt" }, month: { $month: "$createdAt" } },
          count: { $sum: 1 },
        },
      },
    ]),
    Booking.aggregate([
      {
        $match: {
          ...bookingMatch,
          bookingStatus: { $ne: "Cancelled" },
          createdAt: { $gte: sixMonthsAgo },
        },
      },
      {
        $group: {
          _id: { year: { $year: "$createdAt" }, month: { $month: "$createdAt" } },
          count: { $sum: 1 },
        },
      },
    ]),
    Lead.find(leadMatch)
      .select("clientName source status assignedSubRoleName createdAt")
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
  ]);

  // Property KPIs
  const propMap = new Map<string, number>();
  for (const row of propertyStatusAgg) propMap.set(row._id || "Other", row.count);
  const propTotal = Array.from(propMap.values()).reduce((a, b) => a + b, 0);
  const propAvailable = propMap.get("Available") || 0;
  const propHoldOrBooked = (propMap.get("Hold") || 0) + (propMap.get("Booked") || 0);
  const propSoldOrRented =
    (propMap.get("Sold") || 0) + (propMap.get("Rented") || 0) + (propMap.get("Leased") || 0);
  const totalPortfolioValue = propertyValueAgg[0]?.totalValue || 0;

  // Project KPIs
  const totalUnits = projectUnitsTotalsAgg[0]?.totalUnits || 0;
  const availableUnits = projectUnitsTotalsAgg[0]?.availableUnits || 0;
  const bookedOrSoldUnits = Math.max(0, totalUnits - availableUnits);

  // Top project velocity
  let topProjectName = "N/A";
  let topProjectSoldPct = 0;
  for (const p of topProjectsRaw as Array<{ name?: string; totalUnits?: number; availableUnits?: number }>) {
    const tu = p.totalUnits || 0;
    const au = p.availableUnits || 0;
    if (tu > 0) {
      const pct = Math.round(((tu - au) / tu) * 100);
      if (pct >= topProjectSoldPct) {
        topProjectSoldPct = pct;
        topProjectName = p.name || "Project";
      }
    }
  }

  // Lead KPIs
  const leadMap = new Map<string, number>();
  for (const row of leadStatusAgg) leadMap.set(row._id || "Pending", row.count);
  const leadsTotal = Array.from(leadMap.values()).reduce((a, b) => a + b, 0);
  const leadsPending = leadMap.get("Pending") || 0;
  const leadsActive = (leadMap.get("Assigned") || 0) + (leadMap.get("In-Progress") || 0);
  const leadsCompleted = leadMap.get("Completed") || 0;
  const conversionRate = leadsTotal > 0 ? Math.round((leadsCompleted / leadsTotal) * 100) : 0;

  // Appointment KPIs
  const apptStats = appointmentStatsAgg[0] || {
    total: 0,
    todayCount: 0,
    upcomingCount: 0,
    completedCount: 0,
    overdueCount: 0,
  };

  // Booking KPIs
  const bkgMap = new Map<string, number>();
  for (const row of bookingStatusAgg) bkgMap.set(row._id || "Hold", row.count);
  const bookingsTotal = Array.from(bkgMap.values()).reduce((a, b) => a + b, 0);
  const activeBookings = (bkgMap.get("Hold") || 0) + (bkgMap.get("Booked") || 0);
  const soldBookings = bkgMap.get("Sold") || 0;
  const bkgFin = bookingFinancialAgg[0] || {
    totalAgreementValue: 0,
    totalCollected: 0,
    totalBalance: 0,
  };

  // Booking momentum
  const thisMonthRow = bookingMomentumAgg.find((r) => r._id === "thisMonth");
  const lastMonthRow = bookingMomentumAgg.find((r) => r._id === "lastMonth");
  const thisMonthBookings = thisMonthRow?.count || 0;
  const lastMonthBookings = lastMonthRow?.count || 0;
  const thisMonthValue = thisMonthRow?.value || 0;
  const lastMonthValue = lastMonthRow?.value || 0;
  const growthPct =
    lastMonthBookings > 0
      ? Math.round(((thisMonthBookings - lastMonthBookings) / lastMonthBookings) * 100)
      : thisMonthBookings > 0
      ? 100
      : 0;

  // Inquiries KPIs
  const inqMap = new Map<string, number>();
  for (const row of inquiryStatusAgg) inqMap.set(row._id || "Pending", row.count);
  const inquiriesTotal = Array.from(inqMap.values()).reduce((a, b) => a + b, 0);
  const inquiriesPending = inqMap.get("Pending") || 0;
  const inquiriesConverted =
    (inqMap.get("Converted_To_Lead") || 0) + (inqMap.get("Appended_To_Existing_Lead") || 0);

  // Confirmations
  const confMap = new Map<string, number>();
  for (const row of confirmationStatsAgg) confMap.set(row._id || "MAYBE", row.count);
  const pendingConfirmations = confMap.get("MAYBE") || 0;
  const yesConfirmations = confMap.get("YES") || 0;

  // Supply & Demand creative insight
  const activeRequirementsCount = activeRequirementsRaw.length;
  const avgMaxBudget =
    activeRequirementsCount > 0
      ? Math.round(
          activeRequirementsRaw.reduce((sum, r) => sum + (Number(r.maxBudget) || 0), 0) /
            activeRequirementsCount
        )
      : 0;
  const cityFreq = new Map<string, number>();
  for (const req of activeRequirementsRaw) {
    for (const loc of req.preferredLocations || []) {
      const clean = String(loc).trim();
      if (clean) cityFreq.set(clean, (cityFreq.get(clean) || 0) + 1);
    }
  }
  let topRequestedCity = "Any Location";
  let topCityCount = 0;
  for (const [city, count] of cityFreq.entries()) {
    if (count > topCityCount) {
      topCityCount = count;
      topRequestedCity = city;
    }
  }
  const matchingPropertiesCount =
    avgMaxBudget > 0
      ? await Property.countDocuments({
          ...propertyMatch,
          status: "Available",
          "pricing.price": { $lte: avgMaxBudget },
        })
      : propAvailable;

  // Channel winner
  const topVolumeSource = leadSourceAgg[0]?._id || "Website";
  const topVolumeCount = leadSourceAgg[0]?.count || 0;
  const topConverterSource = leadCompletedBySourceAgg[0]?._id || topVolumeSource;
  const topConverterCount = leadCompletedBySourceAgg[0]?.count || 0;

  // Monthly trend (last 6 months)
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const leadsMonthMap = new Map<string, number>();
  for (const row of leadsMonthlyAgg) {
    leadsMonthMap.set(`${row._id.year}-${row._id.month}`, row.count);
  }
  const bookingsMonthMap = new Map<string, number>();
  for (const row of bookingsMonthlyAgg) {
    bookingsMonthMap.set(`${row._id.year}-${row._id.month}`, row.count);
  }
  const monthlyTrend: MonthlyTrendPoint[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${d.getMonth() + 1}`;
    monthlyTrend.push({
      month: monthNames[d.getMonth()],
      leads: leadsMonthMap.get(key) || 0,
      bookings: bookingsMonthMap.get(key) || 0,
    });
  }

  return {
    kpis: {
      properties: {
        total: propTotal,
        available: propAvailable,
        holdOrBooked: propHoldOrBooked,
        soldOrRented: propSoldOrRented,
        totalPortfolioValue,
      },
      projects: {
        total: projectsCount,
        totalUnits,
        availableUnits,
        bookedOrSoldUnits,
      },
      leads: {
        total: leadsTotal,
        pending: leadsPending,
        active: leadsActive,
        completed: leadsCompleted,
        newToday: newLeadsTodayCount,
        conversionRate,
      },
      appointments: {
        total: apptStats.total,
        todayCount: apptStats.todayCount,
        upcomingCount: apptStats.upcomingCount,
        completedCount: apptStats.completedCount,
        overdueCount: apptStats.overdueCount,
      },
      bookings: {
        total: bookingsTotal,
        activeBookings,
        soldBookings,
        totalAgreementValue: bkgFin.totalAgreementValue,
        totalCollected: bkgFin.totalCollected,
        totalBalance: bkgFin.totalBalance,
      },
      inquiries: {
        total: inquiriesTotal,
        pending: inquiriesPending,
        converted: inquiriesConverted,
      },
      clients: {
        total: clientStatsAgg[0]?.total || 0,
        vipCount: clientStatsAgg[0]?.vipCount || 0,
        activeRequirements: activeRequirementsCount,
        pendingConfirmations,
        yesConfirmations,
      },
      owners: { total: ownersCount },
      system: {
        domainsCount,
        customFormsCount,
        scheduledPostsCount,
      },
    },
    charts: {
      propertyStatus: toSlices(propertyStatusAgg),
      propertyCategory: toSlices(propertyCategoryAgg),
      projectUnitStatus: toSlices(projectUnitStatusAgg),
      leadSources: toSlices(leadSourceAgg),
      bookingStatus: toSlices(bookingStatusAgg),
      monthlyTrend,
    },
    creativeAnalysis: {
      supplyDemand: {
        activeRequirementsCount,
        matchingPropertiesCount,
        topRequestedCity,
        avgMaxBudget,
      },
      hotAndColdLeads: {
        todayScheduledCount: apptStats.todayCount,
        staleLeadsCount,
        pendingInquiriesCount: inquiriesPending,
      },
      channelWinner: {
        topVolumeSource,
        topVolumeCount,
        topConverterSource,
        topConverterCount,
      },
      inventoryVelocity: {
        topProjectName,
        topProjectSoldPct,
        agingPropertiesCount,
      },
      bookingMomentum: {
        thisMonthBookings,
        lastMonthBookings,
        thisMonthValue,
        lastMonthValue,
        growthPct,
      },
      staffLeaderboard: staffLeaderboardAgg.map((s) => ({
        staffId: String(s._id),
        name: s.name || "Staff Member",
        leadsAssigned: s.leadsAssigned,
        leadsCompleted: s.leadsCompleted,
        conversionPct:
          s.leadsAssigned > 0 ? Math.round((s.leadsCompleted / s.leadsAssigned) * 100) : 0,
      })),
    },
    recentLists: {
      upcomingAppointments: (upcomingAppointmentsRaw as any[]).map((a) => ({
        _id: String(a._id),
        clientName: a.clientName || "Client",
        clientPhone: a.clientPhone || "",
        meetingType: a.meetingType || "In-Person",
        meetingDate: a.meetingDate ? new Date(a.meetingDate).toISOString() : "",
        status: a.status || "Scheduled",
        agenda: a.agenda || "",
      })),
      recentLeads: (recentLeadsRaw as any[]).map((l) => ({
        _id: String(l._id),
        clientName: l.clientName || "Lead",
        source: l.source || "Manual",
        status: l.status || "Pending",
        assignedSubRoleName: l.assignedSubRoleName || undefined,
        createdAt: l.createdAt ? new Date(l.createdAt).toISOString() : "",
      })),
      recentBookings: (recentBookingsRaw as any[]).map((b) => ({
        _id: String(b._id),
        bookingNumber: b.bookingNumber || "",
        inventoryLabel: b.inventoryLabel || "Property / Unit",
        bookingStatus: b.bookingStatus || "Hold",
        agreementValue: Number(b.agreementValue) || 0,
        totalPaid: Number(b.totalPaid) || 0,
        createdAt: b.createdAt ? new Date(b.createdAt).toISOString() : "",
      })),
      recentInquiries: (recentInquiriesRaw as any[]).map((i) => ({
        _id: String(i._id),
        name: i.name || "Visitor",
        phone: i.phone || "",
        inquiryType: i.inquiryType || "General",
        status: i.status || "Pending",
        createdAt: i.createdAt ? new Date(i.createdAt).toISOString() : "",
      })),
      topProjects: (topProjectsRaw as any[]).map((p) => ({
        _id: String(p._id),
        name: p.name || "Project",
        city: p.location?.city || "",
        constructionStatus: p.constructionStatus || "Ongoing",
        totalUnits: Number(p.totalUnits) || 0,
        availableUnits: Number(p.availableUnits) || 0,
      })),
    },
  };
}
