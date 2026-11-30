"use client";

import React, { useState } from "react";
import {
  Shield,
  Lock,
  Activity,
  BarChart3,
  Cpu,
  Users,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";

interface AdminOverviewData {
  overview: {
    totalProjects: number;
    uploadedSpaces: number;
    qrSessionsCount: number;
    totalRenderJobs: number;
    successfulJobs: number;
    failedJobs: number;
    totalLeads: number;
    totalShares: number;
    catalogCount: number;
    curatedSpacesCount: number;
  };
  stonePopularity: Array<{ slug: string; count: number }>;
  funnelCounts: Record<string, number>;
  renderJobs: Array<{
    id: string;
    projectId: string;
    status: string;
    mode: string;
    latencyMs: number;
    createdAt: string;
  }>;
  leads: Array<{
    id: string;
    customerName: string;
    stoneName: string;
    application: string;
    enquiryType: string;
    createdAt: string;
  }>;
  providers: Record<
    string,
    { provider: string; configured: boolean; mode: string }
  >;
  limits: { maxUploadMb: number; qrExpiryMinutes: number };
}

export default function AdminVisualizerPage() {
  const [adminKey, setAdminKey] = useState("");
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [httpCode, setHttpCode] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  const loadOverview = async (keyToUse = adminKey) => {
    setLoading(true);
    setStatusError(null);
    try {
      const res = await fetch("/api/visualizer/admin/overview", {
        headers: { "x-admin-key": keyToUse },
      });
      setHttpCode(res.status);
      const body = await res.json();
      if (!res.ok || !body.success) {
        setData(null);
        setStatusError(body.error || "Unable to unlock admin dashboard.");
      } else {
        setData(body);
      }
    } catch {
      setStatusError("Network error while reaching admin operations endpoint.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F5F0] text-[#252525] pt-24 sm:pt-28 pb-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E3DED7] pb-6">
          <div>
            <span className="font-montserrat text-[11px] uppercase tracking-[0.26em] text-[#5A1D2F] font-semibold flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-[#DEB92D]" />
              Protected Operations Console
            </span>
            <h1 className="font-marcellus text-3xl sm:text-4xl text-[#252525] mt-1">
              INTIOSS AI Visualizer Admin
            </h1>
            <p className="text-sm text-[#585858] mt-1">
              Monitor AI provider readiness, project telemetry, conversion funnel, and architectural showroom leads.
            </p>
          </div>
          {data && (
            <button
              type="button"
              onClick={() => loadOverview(adminKey)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-montserrat uppercase tracking-widest border border-[#E3DED7] bg-white hover:border-[#DEB92D] cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh Telemetry
            </button>
          )}
        </div>

        {/* Auth Gate */}
        {!data ? (
          <div className="max-w-md mx-auto bg-white border border-[#E3DED7] p-8 space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-[#35121E] text-[#DEB92D] flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-marcellus text-xl text-[#252525]">
                  Administrator Authentication
                </h2>
                <p className="text-xs text-[#585858]">
                  Requires configured <code>VISUALIZER_ADMIN_KEY</code>.
                </p>
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                loadOverview(adminKey);
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-[11px] font-montserrat uppercase tracking-widest text-[#585858] mb-1">
                  Admin Secret Key
                </label>
                <input
                  type="password"
                  value={adminKey}
                  onChange={(e) => setAdminKey(e.target.value)}
                  placeholder="Enter VISUALIZER_ADMIN_KEY..."
                  required
                  className="w-full px-3 py-2.5 text-sm border border-[#E3DED7] focus:border-[#5A1D2F] outline-none"
                />
              </div>

              {statusError && (
                <div className="p-3 bg-[#FFF8F6] border border-[#8B2020]/30 text-xs text-[#8B2020] flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    [{httpCode ?? "ERR"}] {statusError}
                  </span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 text-xs font-montserrat uppercase tracking-widest font-semibold bg-[#541B2A] hover:bg-[#35121E] text-white cursor-pointer disabled:opacity-60"
              >
                {loading ? "Verifying..." : "Unlock Operations Dashboard"}
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Overview Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {[
                { label: "Total Projects", val: data.overview.totalProjects },
                { label: "Custom Room Uploads", val: data.overview.uploadedSpaces },
                { label: "QR Mobile Sessions", val: data.overview.qrSessionsCount },
                { label: "Leads Captured", val: data.overview.totalLeads },
                { label: "Share Links", val: data.overview.totalShares },
              ].map((stat) => (
                <div key={stat.label} className="bg-white border border-[#E3DED7] p-4">
                  <span className="text-[10px] font-montserrat uppercase tracking-widest text-[#585858]">
                    {stat.label}
                  </span>
                  <p className="font-marcellus text-3xl text-[#5A1D2F] mt-1">{stat.val}</p>
                </div>
              ))}
            </div>

            {/* AI Provider Readiness + Safety Limits */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white border border-[#E3DED7] p-6 space-y-4">
                <h2 className="font-marcellus text-xl flex items-center gap-2">
                  <Cpu className="w-5 h-5 text-[#DEB92D]" />
                  AI &amp; CV Provider Status
                </h2>
                <div className="divide-y divide-[#F0EBE4]">
                  {Object.entries(data.providers).map(([key, info]) => (
                    <div key={key} className="py-3 flex items-center justify-between text-sm">
                      <div>
                        <p className="font-medium capitalize">{key} Engine</p>
                        <p className="text-xs text-[#585858]">
                          Provider: {info.provider} · Mode: {info.mode}
                        </p>
                      </div>
                      <span
                        className={`px-2.5 py-1 text-[10px] font-montserrat uppercase tracking-wider border ${
                          info.configured
                            ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                            : "bg-[#FAF7F2] text-[#5A1D2F] border-[#DEB92D]/50"
                        }`}
                      >
                        {info.configured ? (
                          <CheckCircle2 className="w-3 h-3 inline mr-1" />
                        ) : null}
                        {info.configured ? "Cloud Configured" : "Local Fallback Active"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-[#E3DED7] p-6 space-y-4">
                <h2 className="font-marcellus text-xl flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-[#DEB92D]" />
                  Catalog &amp; Conversion Funnel
                </h2>
                <p className="text-xs text-[#585858]">
                  Verified Catalog: {data.overview.catalogCount} stones · Curated Spaces:{" "}
                  {data.overview.curatedSpacesCount} · Max Upload: {data.limits.maxUploadMb} MB · QR TTL:{" "}
                  {data.limits.qrExpiryMinutes} min
                </p>
                {Object.keys(data.funnelCounts).length === 0 ? (
                  <p className="text-xs text-[#585858] italic">
                    No funnel analytics events recorded in current server memory yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {Object.entries(data.funnelCounts).map(([evt, count]) => (
                      <div key={evt} className="flex items-center justify-between text-xs border-b border-[#F0EBE4] pb-1.5">
                        <span className="font-montserrat uppercase tracking-wider">{evt}</span>
                        <span className="font-semibold text-[#5A1D2F]">{count}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Popular Stones & Recent Leads */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white border border-[#E3DED7] p-6 space-y-3">
                <h2 className="font-marcellus text-xl flex items-center gap-2">
                  <Activity className="w-5 h-5 text-[#DEB92D]" />
                  Most Visualized Stones
                </h2>
                {data.stonePopularity.length === 0 ? (
                  <p className="text-xs text-[#585858]">No stone interactions logged yet.</p>
                ) : (
                  <div className="space-y-2">
                    {data.stonePopularity.map((s) => (
                      <div key={s.slug} className="flex justify-between text-xs py-1.5 border-b border-[#F0EBE4]">
                        <span className="font-medium">{s.slug}</span>
                        <span className="text-[#5A1D2F] font-semibold">{s.count} events</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white border border-[#E3DED7] p-6 space-y-3">
                <h2 className="font-marcellus text-xl flex items-center gap-2">
                  <Users className="w-5 h-5 text-[#DEB92D]" />
                  Recent Visualizer Enquiries ({data.leads.length})
                </h2>
                {data.leads.length === 0 ? (
                  <p className="text-xs text-[#585858]">No visualizer enquiries captured yet.</p>
                ) : (
                  <div className="divide-y divide-[#F0EBE4]">
                    {data.leads.slice(0, 8).map((lead) => (
                      <div key={lead.id} className="py-2 text-xs flex justify-between gap-2">
                        <div>
                          <p className="font-medium text-[#252525]">{lead.customerName}</p>
                          <p className="text-[#585858]">
                            {lead.stoneName} · {lead.application}
                          </p>
                        </div>
                        <span className="px-2 py-0.5 bg-[#FAF7F2] border border-[#E3DED7] text-[10px] uppercase h-fit">
                          {lead.enquiryType}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
