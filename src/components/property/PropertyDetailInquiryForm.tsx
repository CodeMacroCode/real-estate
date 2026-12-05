"use client";

import React, { useState } from "react";
import Swal from "sweetalert2";
import { Mail, CheckCircle2, ShieldCheck, Download } from "lucide-react";
import { withDownloadQuery } from "@/lib/uploadWithProgress";

interface PropertyDetailInquiryFormProps {
  propertyId: string;
  propertyTitle: string;
  propertyCode?: string;
  adminId?: string;
  brochureUrl?: string;
  className?: string;
}

export function PropertyDetailInquiryForm({
  propertyId,
  propertyTitle,
  propertyCode,
  adminId,
  brochureUrl,
  className = "",
}: PropertyDetailInquiryFormProps) {
  const [submitting, setSubmitting] = useState(false);
  const [unlockedBrochureUrl, setUnlockedBrochureUrl] = useState<string>("");
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    message: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.phone.trim()) {
      Swal.fire({
        icon: "warning",
        title: "Required Fields",
        text: "Please provide your Full Name and Mobile Number.",
        confirmButtonColor: "#0e3b2e",
      });
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch("/api/public/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          adminId: adminId || undefined,
          propertyId,
          inquiryType: "Property",
          name: formData.name.trim(),
          phone: formData.phone.trim(),
          email: formData.email.trim() || undefined,
          message: formData.message.trim() || undefined,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Failed to submit inquiry");
      }

      setFormData({ name: "", phone: "", email: "", message: "" });
      if (brochureUrl) {
        setUnlockedBrochureUrl(brochureUrl);
      }
      const brochureHref = brochureUrl ? withDownloadQuery(brochureUrl) : "";
      Swal.fire({
        icon: "success",
        title: "Site Visit Request Sent",
        html: `
          <div style="font-size: 13px; color: #1d2a24;">
            <p>Your inquiry for "${propertyTitle}" has been scheduled with the listing desk.</p>
            ${
              brochureHref
                ? `<div style="margin-top: 12px;">
                    <a href="${brochureHref}" download style="display: inline-block; padding: 10px 18px; background: #0e3b2e; color: #f6f2ea; font-weight: 700; font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; border-radius: 6px; text-decoration: none;">
                      Download Property Brochure
                    </a>
                  </div>`
                : ""
            }
          </div>
        `,
        confirmButtonColor: "#0e3b2e",
      });
    } catch (err: any) {
      Swal.fire({
        icon: "error",
        title: "Submission Error",
        text: err.message || "Failed to submit inquiry",
        confirmButtonColor: "#0e3b2e",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={`bg-card-white border-2 border-ink-green shadow-hard-brass p-6 relative ${className}`}>
      <div className="border-b border-line pb-4 mb-5">
        <span className="text-[10px] font-bold uppercase tracking-widest text-brass block">
          04 &mdash; Inspection Registry
        </span>
        <h3 className="font-serif text-lg font-bold text-ink-green mt-1">
          Enquire About This Property
        </h3>
        <p className="text-xs text-muted-ink mt-1">
          Direct liaison with verified agency listing managers.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {unlockedBrochureUrl && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-emerald-900">
              Brochure Unlocked!
            </span>
            <a
              href={withDownloadQuery(unlockedBrochureUrl)}
              download
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-ink-green text-paper text-[11px] font-bold uppercase tracking-wider rounded hover:opacity-90"
            >
              <Download className="size-3.5" />
              <span>Download Brochure</span>
            </a>
          </div>
        )}
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-ink mb-1">
            Full Name *
          </label>
          <input
            type="text"
            required
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="e.g. Rahul Sharma"
            className="w-full bg-paper px-3 py-2 text-sm text-ink border-b-2 border-ink-green focus:border-brass focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-ink mb-1">
            Mobile Number *
          </label>
          <input
            type="tel"
            required
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            placeholder="10-digit mobile"
            className="w-full bg-paper px-3 py-2 text-sm text-ink border-b-2 border-ink-green focus:border-brass focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-ink mb-1">
            Email Address
          </label>
          <input
            type="email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            placeholder="rahul@example.com"
            className="w-full bg-paper px-3 py-2 text-sm text-ink border-b-2 border-ink-green focus:border-brass focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-ink mb-1">
            Message or Queries
          </label>
          <textarea
            rows={3}
            value={formData.message}
            onChange={(e) => setFormData({ ...formData, message: e.target.value })}
            placeholder="I am interested in scheduling a site inspection this weekend..."
            className="w-full bg-paper px-3 py-2 text-sm text-ink border-b-2 border-ink-green focus:border-brass focus:outline-none resize-none"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3 bg-brass hover:bg-brass-hover text-paper text-xs font-bold uppercase tracking-wider border border-brass shadow-hard-green-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <Mail className="size-3.5" strokeWidth={1.5} />
          {submitting ? "Submitting..." : "Send Inquiry / Book Visit"}
        </button>

        <div className="pt-2 text-[10px] text-muted-ink flex items-center justify-center gap-1.5 border-t border-soft-line">
          <ShieldCheck className="size-3.5 text-brass" strokeWidth={1.5} />
          <span>Zero spam guaranteed. Verified agent contact only.</span>
        </div>
      </form>
    </div>
  );
}
