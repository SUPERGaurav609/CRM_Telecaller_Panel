import React, { useState, useEffect, useCallback } from 'react';
import {
  CheckCircle2,
  Calendar,
  RefreshCw,
  Building2,
  Eye,
  X,
  Phone,
  MapPin,
  Clock,
  Award,
} from 'lucide-react';
import axiosInstance from '../api/axiosInstance';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';

const TIMEFRAMES = [
  { id: 'today', label: 'Today' },
  { id: 'thisWeek', label: 'This Week' },
  { id: 'last7Days', label: 'Last 7 Days' },
  { id: 'thisMonth', label: 'This Month' },
  { id: 'last30Days', label: 'Last 30 Days' },
  { id: 'allTime', label: 'All Time' },
];

const formatDateLabel = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(`${dateStr}T00:00:00`);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    weekday: 'short',
  });
};

export default function DailyQualifiedReport() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [timeframe, setTimeframe] = useState('last30Days');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedBranch, setSelectedBranch] = useState('all');
  const [selectedDate, setSelectedDate] = useState('');

  const fetchReport = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('timeframe', timeframe);
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);
      if (selectedBranch !== 'all') params.append('branchId', selectedBranch);
      if (selectedDate) params.append('selectedDate', selectedDate);

      const res = await axiosInstance.get(`/reports/telecaller-daily-qualified?${params.toString()}`);
      if (res.data?.status === 'success') {
        setData(res.data.data);
      }
    } catch (err) {
      console.error('Daily qualified report error:', err);
      toast.error(err.response?.data?.message || 'Failed to load daily qualified report');
    } finally {
      setLoading(false);
    }
  }, [timeframe, startDate, endDate, selectedBranch, selectedDate]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const summary = data?.summary || {};
  const dailyBreakdown = data?.dailyBreakdown || [];
  const leads = data?.leads || [];
  const branches = data?.filters?.branches || [];

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-lg shadow-emerald-600/20">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-extrabold text-slate-900 tracking-tight">
                My Daily Qualified &amp; Assigned Leads
              </h1>
              <p className="text-xs md:text-sm text-slate-500 mt-0.5">
                {user?.name ? `${user.name} — ` : ''}Day-wise count of leads you qualified &amp; handed over to branches
              </p>
            </div>
          </div>

          <button
            onClick={fetchReport}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-sm transition disabled:opacity-50 self-start md:self-auto"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-5 pt-5 border-t border-slate-100">
          <div>
            <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
              Destination Branch
            </label>
            <select
              value={selectedBranch}
              onChange={(e) => {
                setSelectedBranch(e.target.value);
                setSelectedDate('');
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 outline-none focus:border-amber-500"
            >
              <option value="all">All Branches</option>
              {branches.map((b) => (
                <option key={b._id} value={b._id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
              From Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setSelectedDate('');
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
              To Date
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setSelectedDate('');
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 outline-none focus:border-amber-500"
            />
          </div>
        </div>

        {/* Timeframe Pills */}
        <div className="flex flex-wrap items-center gap-2 mt-4">
          <span className="text-xs font-bold text-slate-500 mr-1">Timeframe:</span>
          {TIMEFRAMES.map((tf) => {
            const active = !startDate && !endDate && timeframe === tf.id;
            return (
              <button
                key={tf.id}
                onClick={() => {
                  setStartDate('');
                  setEndDate('');
                  setTimeframe(tf.id);
                  setSelectedDate('');
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  active
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {tf.label}
              </button>
            );
          })}
          {(startDate || endDate) && (
            <button
              onClick={() => {
                setStartDate('');
                setEndDate('');
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold bg-rose-100 text-rose-700 hover:bg-rose-200"
            >
              <X className="w-3 h-3" /> Clear Custom Dates
            </button>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Today Qualified
          </p>
          <p className="text-3xl font-black mt-2 text-emerald-600">
            {summary.todayQualified ?? 0}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Assigned Today: <span className="font-bold">{summary.todayAssigned ?? 0}</span>
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Total Qualified
          </p>
          <p className="text-3xl font-black mt-2 text-blue-600">
            {summary.totalQualified ?? 0}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Avg / Active Day: <span className="font-bold">{summary.avgPerDay ?? 0}</span>
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Assigned to Branch / Sales
          </p>
          <p className="text-3xl font-black mt-2 text-teal-600">
            {summary.totalAssigned ?? 0}
          </p>
          <p className="text-xs text-slate-500 mt-1">Routed for sales follow-up</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Converted (Won)
          </p>
          <p className="text-3xl font-black mt-2 text-purple-600">
            {summary.totalConverted ?? 0}
          </p>
          <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
            <Award className="w-3.5 h-3.5 text-amber-500" /> From your qualified leads
          </p>
        </div>
      </div>

      {/* Day-wise Breakdown Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-emerald-600" />
            Day-Wise Qualified &amp; Assigned Breakdown ({dailyBreakdown.length} Days)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Click &ldquo;View Leads&rdquo; on any date to inspect your qualified leads for that day
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="text-[11px] font-bold uppercase tracking-wider bg-slate-50 text-slate-600 border-b border-slate-200">
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4 text-center">Qualified</th>
                <th className="py-3 px-4 text-center">Assigned to Branch / Sales</th>
                <th className="py-3 px-4 text-center">Converted</th>
                <th className="py-3 px-4">Branch Distribution</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    Loading daily breakdown...
                  </td>
                </tr>
              ) : dailyBreakdown.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    No qualified or assigned leads found for this filter.
                  </td>
                </tr>
              ) : (
                dailyBreakdown.map((row) => {
                  const isSelected = selectedDate === row.date;
                  return (
                    <tr
                      key={row.date}
                      className={`transition ${
                        isSelected ? 'bg-amber-50/70' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-3 px-4 font-bold text-slate-800 whitespace-nowrap">
                        {formatDateLabel(row.date)}
                        {row.date === data?.todayDate && (
                          <span className="ml-2 px-2 py-0.5 text-[10px] font-extrabold rounded-full bg-emerald-100 text-emerald-700">
                            TODAY
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="px-2.5 py-1 rounded-full bg-blue-100 text-blue-800 font-extrabold">
                          {row.totalQualified}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="px-2.5 py-1 rounded-full bg-teal-100 text-teal-800 font-extrabold">
                          {row.assignedToBranch}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="px-2.5 py-1 rounded-full bg-purple-100 text-purple-800 font-extrabold">
                          {row.converted}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap gap-1.5">
                          {row.branches.length > 0 ? (
                            row.branches.map((b) => (
                              <span
                                key={b._id}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200"
                              >
                                <Building2 className="w-3 h-3" />
                                {b.name}: <b>{b.count}</b>
                              </span>
                            ))
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          onClick={() => setSelectedDate(isSelected ? '' : row.date)}
                          className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-bold transition ${
                            isSelected
                              ? 'bg-rose-600 text-white hover:bg-rose-700'
                              : 'bg-slate-900 text-white hover:bg-slate-800'
                          }`}
                        >
                          <Eye className="w-3 h-3" />
                          {isSelected ? 'Show All' : 'View Leads'}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* My Qualified Leads List */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-blue-600" />
              My Qualified &amp; Assigned Leads{' '}
              {selectedDate ? `(${formatDateLabel(selectedDate)})` : '(Latest 200)'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Showing {leads.length} of {data?.totalLeadsInSelection ?? leads.length} leads
            </p>
          </div>
          {selectedDate && (
            <button
              onClick={() => setSelectedDate('')}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-100 text-rose-700 text-xs font-bold hover:bg-rose-200"
            >
              <X className="w-3 h-3" /> Clear Date Filter
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="text-[11px] font-bold uppercase tracking-wider bg-slate-50 text-slate-600 border-b border-slate-200">
                <th className="py-3 px-4">Lead</th>
                <th className="py-3 px-4">Location</th>
                <th className="py-3 px-4">Assigned Branch / Sales</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Qualified On</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {leads.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-400">
                    No leads to display.
                  </td>
                </tr>
              ) : (
                leads.map((lead) => (
                  <tr key={lead._id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <p className="font-bold text-slate-800">{lead.name}</p>
                      <p className="text-[11px] text-slate-500 flex items-center gap-1">
                        <Phone className="w-2.5 h-2.5" /> {lead.phone}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-slate-700">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-rose-500" />
                        {[lead.city, lead.state].filter(Boolean).join(', ') || 'N/A'}
                        {lead.pinCode ? ` (${lead.pinCode})` : ''}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      {lead.branchName ? (
                        <div>
                          <span className="font-bold text-emerald-700">{lead.branchName}</span>
                          {lead.salesPersonName && (
                            <span className="block text-[11px] text-slate-500">
                              Sales: {lead.salesPersonName}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-amber-600 font-semibold">Pending Branch</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-teal-100 text-teal-800">
                        {lead.status?.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                      {lead.qualifiedAt
                        ? new Date(lead.qualifiedAt).toLocaleString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : lead.qualifiedDate}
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
