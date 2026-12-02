"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AtSign,
  Search,
  Copy,
  Download,
  Trash2,
  CheckCircle2,
  MailCheck,
  Calendar,
  Users,
  Sparkles,
} from "lucide-react";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/formatters";
import type { NewsletterSubscriber } from "@/lib/newsletter/newsletter-service";

export function AdminSubscribersView({
  subscribers,
}: {
  subscribers: NewsletterSubscriber[];
}) {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");
  const [copied, setCopied] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filtered = subscribers.filter((sub) =>
    sub.email.toLowerCase().includes(searchTerm.toLowerCase().trim())
  );

  const handleCopyEmails = () => {
    if (subscribers.length === 0) return;
    const emails = subscribers.map((s) => s.email).join(", ");
    navigator.clipboard.writeText(emails);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleExportCSV = () => {
    if (subscribers.length === 0) return;
    const headers = "Email,Status,Source,Subscribed Date\n";
    const rows = subscribers
      .map(
        (s) =>
          `"${s.email}","${s.status}","${s.source}","${new Date(s.createdAt).toISOString()}"`
      )
      .join("\n");
    const blob = new Blob([headers + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `pick-plant-subscribers-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDelete = async (id: string, email: string) => {
    if (!confirm(`Are you sure you want to remove "${email}" from the subscriber list?`)) return;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/admin/subscribers/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        router.refresh();
      } else {
        alert("Failed to remove subscriber");
      }
    } catch {
      alert("Error removing subscriber");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl p-6">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <AdminPageHeader
          title="Newsletter Subscribers"
          description="View and export email subscribers collected from storefront newsletter forms."
          status={null}
        />
        <div className="flex shrink-0 items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleCopyEmails}
            disabled={subscribers.length === 0}
            className="h-10 rounded-xl border-[#DDE7DD] bg-white text-xs font-bold text-[#1F2D22] hover:bg-[#F7F8F5] gap-1.5"
          >
            {copied ? <CheckCircle2 size={15} className="text-[#1E5A3A]" /> : <Copy size={15} />}
            {copied ? "Copied!" : "Copy All Emails"}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={handleExportCSV}
            disabled={subscribers.length === 0}
            className="h-10 rounded-xl border-[#DDE7DD] bg-white text-xs font-bold text-[#1F2D22] hover:bg-[#F7F8F5] gap-1.5"
          >
            <Download size={15} /> Export CSV
          </Button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#DDE7DD] bg-white p-5 shadow-xs flex items-center gap-4">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-[#EAF5EE] text-[#1E5A3A]">
            <Users size={22} />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#66746A]">
              Total Subscribers
            </span>
            <p className="text-2xl font-black text-[#1F2D22] mt-0.5">{subscribers.length}</p>
          </div>
        </div>

        <div className="rounded-2xl border border-[#DDE7DD] bg-white p-5 shadow-xs flex items-center gap-4">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
            <MailCheck size={22} />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#66746A]">
              Active Audience
            </span>
            <p className="text-2xl font-black text-[#1F2D22] mt-0.5">
              {subscribers.filter((s) => s.status === "ACTIVE").length}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-[#DDE7DD] bg-white p-5 shadow-xs flex items-center gap-4">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
            <Sparkles size={22} />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#66746A]">
              Growth Source
            </span>
            <p className="text-sm font-bold text-[#1F2D22] mt-1 truncate">
              Storefront Landing Page
            </p>
          </div>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="rounded-2xl border border-[#DDE7DD] bg-white shadow-xs overflow-hidden">
        {/* Search header */}
        <div className="p-4 sm:p-5 border-b border-[#DDE7DD] flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#66746A]" size={16} />
            <input
              type="text"
              placeholder="Search by email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-xl border border-[#DDE7DD] bg-[#F7F8F5] pl-9 pr-4 py-2 text-xs font-medium text-[#1F2D22] placeholder:text-[#66746A] focus:outline-none focus:ring-1 focus:ring-[#1E5A3A]"
            />
          </div>
          <p className="text-xs font-medium text-[#66746A] self-end sm:self-center">
            Showing <strong className="text-[#1F2D22]">{filtered.length}</strong> of{" "}
            {subscribers.length} subscribers
          </p>
        </div>

        {/* Subscribers Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F7F8F5] text-[11px] font-bold uppercase tracking-wider text-[#66746A] border-b border-[#DDE7DD]">
              <tr>
                <th className="py-3.5 px-6">Subscriber Email</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Channel / Source</th>
                <th className="py-3.5 px-4">Subscribed Date</th>
                <th className="py-3.5 px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DDE7DD]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-[#66746A]">
                    <AtSign size={36} className="mx-auto mb-2 text-[#66746A]/50" />
                    <p className="font-semibold text-sm text-[#1F2D22]">No subscribers found</p>
                    <p className="text-xs text-[#66746A] mt-1">
                      {searchTerm
                        ? "Try adjusting your search keywords."
                        : "Subscribers will appear here once visitors subscribe on your storefront."}
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((subscriber) => (
                  <tr key={subscriber.id} className="hover:bg-[#F7F8F5]/60 transition">
                    <td className="py-4 px-6 font-semibold text-[#1F2D22] flex items-center gap-2">
                      <span className="flex size-7 items-center justify-center rounded-lg bg-[#EAF5EE] text-[#1E5A3A]">
                        <AtSign size={14} />
                      </span>
                      <span>{subscriber.email}</span>
                    </td>
                    <td className="py-4 px-4">
                      <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] font-bold">
                        {subscriber.status}
                      </Badge>
                    </td>
                    <td className="py-4 px-4 text-[#66746A] font-medium">
                      Storefront Newsletter
                    </td>
                    <td className="py-4 px-4 text-[#66746A]">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar size={13} className="text-[#66746A]/70" />
                        {formatDate(subscriber.createdAt)}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-right">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={deletingId === subscriber.id}
                        onClick={() => handleDelete(subscriber.id, subscriber.email)}
                        className="size-8 p-0 rounded-lg text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                        title="Remove subscriber"
                      >
                        <Trash2 size={15} />
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
