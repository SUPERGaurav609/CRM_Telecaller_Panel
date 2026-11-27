import React, { useState, useEffect } from 'react';
import { 
  Phone, MessageCircle, MapPin, CheckCircle, Clock, Search, 
  RefreshCw, Send, AlertCircle, Building2, User, FileText, 
  ShieldCheck, Lock, ChevronRight, Filter, Navigation, Edit2, Check, X,
  Calendar, ChevronLeft
} from 'lucide-react';
import { toast } from 'sonner';
import { leadAPI } from '../api/lead';
import { branchAPI } from '../api/branch';
import { INDIAN_STATES } from '../constants/indianStates';

export default function LeadScreeningQueue() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [totalLeads, setTotalLeads] = useState(0);

  // Pagination & Date Filter States
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [totalPages, setTotalPages] = useState(1);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [datePreset, setDatePreset] = useState('all');

  // Call Modal State
  const [activeCallLead, setActiveCallLead] = useState(null);
  const [callLeadName, setCallLeadName] = useState('');
  const [callStatus, setCallStatus] = useState('interested');
  const [callNote, setCallNote] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [submittingCall, setSubmittingCall] = useState(false);

  // Branch Handover Modal State
  const [activeBranchLead, setActiveBranchLead] = useState(null);
  const [handoverLeadName, setHandoverLeadName] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [handoverRemark, setHandoverRemark] = useState('');
  const [branchSuggestions, setBranchSuggestions] = useState([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [selectedBranchId, setSelectedBranchId] = useState('');
  const [selectedBranchUserId, setSelectedBranchUserId] = useState('');
  const [branchSalesPersons, setBranchSalesPersons] = useState([]);
  const [submittingHandover, setSubmittingHandover] = useState(false);
  const [allBranchesList, setAllBranchesList] = useState([]);
  const [manualBranchSelect, setManualBranchSelect] = useState(false);

  // Inline Name Edit State
  const [editingLeadId, setEditingLeadId] = useState(null);
  const [editingName, setEditingName] = useState('');
  const [savingName, setSavingName] = useState(false);

  useEffect(() => {
    fetchAllBranches();
  }, []);

  useEffect(() => {
    fetchQueue();
  }, [page, limit, search, sourceFilter, startDate, endDate]);

  const handleDatePreset = (preset) => {
    setDatePreset(preset);
    setPage(1);
    const now = new Date();
    const formatDate = (d) => {
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };

    if (preset === 'today') {
      const t = formatDate(now);
      setStartDate(t);
      setEndDate(t);
    } else if (preset === 'yesterday') {
      const y = new Date(now);
      y.setDate(y.getDate() - 1);
      const yStr = formatDate(y);
      setStartDate(yStr);
      setEndDate(yStr);
    } else if (preset === 'thisWeek') {
      const d = new Date(now);
      const day = d.getDay();
      const diff = d.getDate() - day + (day === 0 ? -6 : 1);
      const monday = new Date(d.setDate(diff));
      setStartDate(formatDate(monday));
      setEndDate(formatDate(now));
    } else if (preset === 'thisMonth') {
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
      setStartDate(formatDate(firstDay));
      setEndDate(formatDate(now));
    } else if (preset === 'all') {
      setStartDate('');
      setEndDate('');
    }
  };

  const handleCustomDateChange = (startVal, endVal) => {
    setDatePreset('custom');
    setStartDate(startVal);
    setEndDate(endVal);
    setPage(1);
  };

  const fetchAllBranches = async () => {
    try {
      const res = await branchAPI.getBranches();
      const list = res?.data?.branches || res?.branches || (Array.isArray(res?.data) ? res.data : []);
      setAllBranchesList(Array.isArray(list) ? list : []);
    } catch {
      setAllBranchesList([]);
    }
  };

  const fetchQueue = async () => {
    try {
      setLoading(true);
      const params = {
        page,
        limit,
        search: search.trim() || undefined,
        source: sourceFilter || undefined,
      };
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const res = await leadAPI.getScreeningQueue(params);
      setLeads(res.data?.leads || []);
      const total = res.total || 0;
      setTotalLeads(total);
      setTotalPages(res.totalPages || Math.ceil(total / limit) || 1);
    } catch (err) {
      toast.error('Failed to load lead screening queue: ' + (err.response?.data?.message || err.message));
    } finally {
      setLoading(false);
    }
  };

  const handleStartEditName = (lead) => {
    setEditingLeadId(lead._id);
    const existingName = lead.name && lead.name !== lead.phone ? lead.name : '';
    setEditingName(existingName);
  };

  const handleCancelEditName = () => {
    setEditingLeadId(null);
    setEditingName('');
  };

  const handleSaveInlineName = async (leadId) => {
    const trimmed = editingName.trim();
    if (!trimmed) {
      toast.error('Please enter a customer name');
      return;
    }
    try {
      setSavingName(true);
      await leadAPI.updateLead(leadId, { name: trimmed });
      toast.success('Customer name updated successfully!');
      setLeads((prev) =>
        prev.map((l) => (l._id === leadId ? { ...l, name: trimmed } : l))
      );
      setEditingLeadId(null);
      setEditingName('');
    } catch (err) {
      toast.error('Failed to update name: ' + (err.response?.data?.message || err.message));
    } finally {
      setSavingName(false);
    }
  };

  const handleOpenCallModal = (lead) => {
    setActiveCallLead(lead);
    setCallLeadName(lead.name && lead.name !== lead.phone ? lead.name : '');
    setCallStatus(lead.status === 'new' ? 'interested' : lead.status);
    setCallNote('');
    setFollowUpDate('');
  };

  const handleSaveCall = async (e) => {
    e.preventDefault();
    if (!activeCallLead) return;
    try {
      setSubmittingCall(true);
      const trimmedName = callLeadName.trim();
      await leadAPI.logCall(activeCallLead._id, {
        callStatus,
        note: callNote,
        followUpDate: followUpDate || null,
        name: trimmedName || undefined,
      });
      if (trimmedName && trimmedName !== activeCallLead.name) {
        try {
          await leadAPI.updateLead(activeCallLead._id, { name: trimmedName });
        } catch {
          // Handled by logCall
        }
      }
      toast.success('Call action & customer name saved successfully!');
      setActiveCallLead(null);
      fetchQueue();
    } catch (err) {
      toast.error('Failed to log call: ' + (err.response?.data?.message || err.message));
    } finally {
      setSubmittingCall(false);
    }
  };

  const handleOpenBranchModal = async (lead) => {
    setActiveBranchLead(lead);
    setHandoverLeadName(lead.name && lead.name !== lead.phone ? lead.name : '');
    setPinCode(lead.pinCode || '');
    setCity(lead.city || '');
    setState(lead.state || '');
    setHandoverRemark('');
    setSelectedBranchId('');
    setSelectedBranchUserId('');
    setBranchSalesPersons([]);
    setManualBranchSelect(false);
    if (allBranchesList.length === 0) {
      fetchAllBranches();
    }
    await fetchBranchSuggestions(lead._id, lead.pinCode || '', lead.city || '', lead.state || '');
  };

  const handleBranchSelect = (bId) => {
    setSelectedBranchId(bId);
    let matchedBranch = null;
    const fromSuggs = branchSuggestions.find((s) => s.branch?._id === bId);
    if (fromSuggs) {
      matchedBranch = fromSuggs.branch;
    } else {
      matchedBranch = allBranchesList.find((b) => b._id === bId);
    }
    const persons = matchedBranch?.assignedUsers || [];
    setBranchSalesPersons(persons);
    setSelectedBranchUserId(persons.length > 0 ? persons[0]._id : '');
  };

  const fetchBranchSuggestions = async (leadId, pin, cty, st) => {
    try {
      setLoadingSuggestions(true);
      const res = await leadAPI.suggestBranches(leadId, { pinCode: pin, city: cty, state: st });
      const suggs = res.suggestions || [];
      setBranchSuggestions(suggs);
      if (suggs.length > 0) {
        const firstBranch = suggs[0].branch;
        setSelectedBranchId(firstBranch._id);
        const persons = firstBranch.assignedUsers || [];
        setBranchSalesPersons(persons);
        setSelectedBranchUserId(persons.length > 0 ? persons[0]._id : '');
      } else {
        setSelectedBranchId('');
        setBranchSalesPersons([]);
        setSelectedBranchUserId('');
      }
    } catch (err) {
      toast.error('Failed to fetch nearest branch suggestions.');
    } finally {
      setLoadingSuggestions(false);
    }
  };

  const handleConfirmHandover = async (e) => {
    e.preventDefault();
    if (!activeBranchLead || !selectedBranchId) {
      toast.error('Please select a branch to route the lead.');
      return;
    }
    try {
      setSubmittingHandover(true);
      const trimmedName = handoverLeadName.trim();
      await leadAPI.qualifyAndAssignBranch(activeBranchLead._id, {
        branchId: selectedBranchId,
        branchUserId: selectedBranchUserId || null,
        city,
        state,
        pinCode,
        handoverRemark,
        name: trimmedName || undefined,
      });
      if (trimmedName && trimmedName !== activeBranchLead.name) {
        try {
          await leadAPI.updateLead(activeBranchLead._id, { name: trimmedName });
        } catch {
          // Handled by qualifyAndAssignBranch
        }
      }
      toast.success('Lead qualified and assigned to Branch!');
      setActiveBranchLead(null);
      fetchQueue();
    } catch (err) {
      toast.error(err.response?.data?.message || err.message);
    } finally {
      setSubmittingHandover(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2">
            <Filter className="w-7 h-7 text-amber-500" />
            Lead Screening & Qualification Queue ("Lead Chhatna" Panel)
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Raw incoming WhatsApp and web leads waiting for call screening and location-based branch routing.
          </p>
        </div>
        <button
          onClick={fetchQueue}
          className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 rounded-2xl font-bold text-xs text-slate-700 hover:bg-slate-100 shadow-sm transition"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh Unscreened Pool
        </button>
      </div>

      {/* Filter & Date Selection Bar */}
      <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by name, phone, email, city..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full pl-11 pr-4 py-2.5 border border-slate-200 rounded-2xl text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>
          <select
            value={sourceFilter}
            onChange={(e) => {
              setSourceFilter(e.target.value);
              setPage(1);
            }}
            className="px-4 py-2.5 border border-slate-200 rounded-2xl text-xs bg-white focus:outline-none focus:ring-2 focus:ring-amber-500 font-bold text-slate-700"
          >
            <option value="">All Lead Sources</option>
            <option value="WhatsApp">WhatsApp Inquiry</option>
            <option value="Website">Website Form</option>
            <option value="Direct">Direct Call</option>
            <option value="IndiaMART">IndiaMART</option>
          </select>
        </div>

        {/* Date Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="font-extrabold text-slate-500 flex items-center gap-1 mr-1">
              <Calendar className="w-3.5 h-3.5 text-amber-500" />
              Date:
            </span>
            {[
              { label: 'All Time', val: 'all' },
              { label: 'Today', val: 'today' },
              { label: 'Yesterday', val: 'yesterday' },
              { label: 'This Week', val: 'thisWeek' },
              { label: 'This Month', val: 'thisMonth' },
            ].map((preset) => (
              <button
                key={preset.val}
                type="button"
                onClick={() => handleDatePreset(preset.val)}
                className={`px-3 py-1.5 rounded-xl font-bold transition text-xs cursor-pointer ${
                  datePreset === preset.val
                    ? 'bg-amber-500 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs flex-wrap">
            <span className="text-slate-400 font-medium">Custom Range:</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => handleCustomDateChange(e.target.value, endDate)}
              className="px-2.5 py-1.5 border border-slate-200 rounded-xl text-xs text-slate-700 font-medium focus:ring-2 focus:ring-amber-500 focus:outline-none"
              title="From Date"
            />
            <span className="text-slate-400 font-bold">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => handleCustomDateChange(startDate, e.target.value)}
              className="px-2.5 py-1.5 border border-slate-200 rounded-xl text-xs text-slate-700 font-medium focus:ring-2 focus:ring-amber-500 focus:outline-none"
              title="To Date"
            />
            {(startDate || endDate || datePreset !== 'all') && (
              <button
                type="button"
                onClick={() => handleDatePreset('all')}
                className="px-2 py-1 text-[11px] font-bold text-red-600 hover:bg-red-50 rounded-lg transition"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Leads Queue Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-500 text-xs">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-amber-500 mx-auto mb-3"></div>
            Loading Unscreened Leads...
          </div>
        ) : leads.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <AlertCircle className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <h3 className="text-sm font-bold text-slate-700">No Raw Unscreened Leads</h3>
            <p className="text-xs mt-1 text-slate-400">All incoming leads have been screened and assigned!</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-slate-700 font-extrabold border-b border-slate-200">
                <tr>
                  <th className="py-3.5 px-4">Lead Name & Phone</th>
                  <th className="py-3.5 px-4">Source</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Location</th>
                  <th className="py-3.5 px-4">Received Date</th>
                  <th className="py-3.5 px-4 text-center">Qualification Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {leads.map((lead) => {
                  const cleanedPhone = lead.phone.replace(/\D/g, '');
                  const waPhone = cleanedPhone.length === 10 ? `91${cleanedPhone}` : cleanedPhone;
                  return (
                    <tr key={lead._id} className="hover:bg-amber-50/30 transition">
                      <td className="py-3.5 px-4">
                        {editingLeadId === lead._id ? (
                          <div className="flex items-center gap-1.5 mb-1.5" onClick={(e) => e.stopPropagation()}>
                            <input
                              type="text"
                              value={editingName}
                              onChange={(e) => setEditingName(e.target.value)}
                              placeholder="Enter customer name..."
                              className="px-2.5 py-1 text-xs font-bold border-2 border-amber-400 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 bg-white text-slate-900 shadow-sm w-36 sm:w-44"
                              autoFocus
                              disabled={savingName}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleSaveInlineName(lead._id);
                                } else if (e.key === 'Escape') {
                                  handleCancelEditName();
                                }
                              }}
                            />
                            <button
                              type="button"
                              onClick={() => handleSaveInlineName(lead._id)}
                              disabled={savingName}
                              className="p-1.5 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition shadow-sm disabled:opacity-50 cursor-pointer"
                              title="Save Name"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={handleCancelEditName}
                              disabled={savingName}
                              className="p-1.5 bg-slate-200 text-slate-600 rounded-xl hover:bg-slate-300 transition cursor-pointer"
                              title="Cancel"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5 group">
                            <div className="font-extrabold text-slate-900 text-sm">
                              {lead.name && lead.name !== lead.phone ? (
                                lead.name
                              ) : (
                                <span className="text-slate-400 italic font-medium">Unnamed Lead</span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => handleStartEditName(lead)}
                              className="p-1 text-amber-600 hover:text-amber-700 hover:bg-amber-100/70 rounded-lg transition cursor-pointer"
                              title="Add / Edit Customer Name"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                        <div className="flex items-center gap-2 mt-1">
                          <span className="font-bold text-slate-600">{lead.phone}</span>
                          <a
                            href={`tel:${lead.phone}`}
                            className="p-1 text-blue-600 hover:bg-blue-50 rounded-lg transition"
                            title="Call Now"
                          >
                            <Phone className="w-3.5 h-3.5" />
                          </a>
                          <a
                            href={`https://wa.me/${waPhone}?text=${encodeURIComponent(`Hello ${lead.name && lead.name !== lead.phone ? lead.name : ''},`)}`}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1 text-emerald-600 hover:bg-emerald-50 rounded-lg transition"
                            title="Open WhatsApp"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-1 text-[11px] font-bold bg-slate-100 text-slate-800 rounded-xl border border-slate-200">
                          {lead.source || 'Direct'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-1 text-[11px] font-bold bg-amber-100 text-amber-800 rounded-xl border border-amber-200">
                          {lead.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="text-slate-700 font-semibold">
                          {lead.city || lead.address ? (
                            <span>{lead.city || lead.address} {lead.pinCode ? `(${lead.pinCode})` : ''}</span>
                          ) : (
                            <span className="text-amber-600 font-bold flex items-center gap-1">
                              <MapPin className="w-3 h-3" /> Location Pending
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-400">
                        {new Date(lead.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => handleOpenCallModal(lead)}
                            className="px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 font-bold rounded-xl text-xs transition border border-blue-200 flex items-center gap-1"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            Call Log
                          </button>
                          <button
                            onClick={() => handleOpenBranchModal(lead)}
                            className="px-3 py-1.5 bg-emerald-600 text-white hover:bg-emerald-700 font-bold rounded-xl text-xs transition shadow-sm flex items-center gap-1"
                          >
                            <Navigation className="w-3.5 h-3.5" />
                            Assign Branch
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Controls */}
        {!loading && totalLeads > 0 && (
          <div className="p-4 bg-slate-50/80 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-xs text-slate-600 font-medium">
              <span>
                Showing <strong className="font-extrabold text-slate-900">{leads.length > 0 ? (page - 1) * limit + 1 : 0}</strong> to{' '}
                <strong className="font-extrabold text-slate-900">{Math.min(page * limit, totalLeads)}</strong> of{' '}
                <strong className="font-extrabold text-slate-900">{totalLeads}</strong> leads
              </span>
              <span className="text-slate-300">|</span>
              <div className="flex items-center gap-1.5">
                <span className="text-slate-500">Show:</span>
                <select
                  value={limit}
                  onChange={(e) => {
                    setLimit(Number(e.target.value));
                    setPage(1);
                  }}
                  className="px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-700 focus:ring-2 focus:ring-amber-500 focus:outline-none cursor-pointer"
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
                disabled={page <= 1}
                className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition flex items-center gap-1 shadow-sm cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                Prev
              </button>

              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
                  .map((p, idx, arr) => {
                    const prevVal = arr[idx - 1];
                    const showEllipsis = prevVal && p - prevVal > 1;
                    return (
                      <React.Fragment key={p}>
                        {showEllipsis && <span className="px-1 text-slate-400 text-xs">...</span>}
                        <button
                          type="button"
                          onClick={() => setPage(p)}
                          className={`min-w-8 h-8 rounded-xl text-xs font-bold transition flex items-center justify-center cursor-pointer ${
                            page === p
                              ? 'bg-amber-500 text-white shadow-sm'
                              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {p}
                        </button>
                      </React.Fragment>
                    );
                  })}
              </div>

              <button
                type="button"
                onClick={() => setPage((prev) => Math.min(prev + 1, totalPages))}
                disabled={page >= totalPages}
                className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition flex items-center gap-1 shadow-sm cursor-pointer"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Call Modal */}
      {activeCallLead && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl">
            <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <Phone className="w-5 h-5 text-blue-600" />
              Screening Call Log — {activeCallLead.name || activeCallLead.phone}
            </h2>

            <form onSubmit={handleSaveCall} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Customer / Lead Name</label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Enter customer name..."
                    value={callLeadName}
                    onChange={(e) => setCallLeadName(e.target.value)}
                    className="w-full pl-10 pr-3 py-2.5 border border-slate-300 rounded-2xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Calling Status Tag</label>
                <select
                  value={callStatus}
                  onChange={(e) => setCallStatus(e.target.value)}
                  className="w-full border border-slate-300 rounded-2xl p-2.5 text-xs font-bold focus:ring-2 focus:ring-blue-500"
                >
                  <option value="interested">Interested</option>
                  <option value="callback">Callback Requested</option>
                  <option value="teacher_required_later">Teacher Required Later</option>
                  <option value="not_interested">Not Interested</option>
                  <option value="invalid_number">Invalid Number</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Follow-up Date & Time</label>
                <input
                  type="datetime-local"
                  value={followUpDate}
                  onChange={(e) => setFollowUpDate(e.target.value)}
                  className="w-full border border-slate-300 rounded-2xl p-2.5 text-xs font-medium focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Requirements & Call Remarks</label>
                <textarea
                  rows={4}
                  placeholder="Enter requirement details..."
                  value={callNote}
                  onChange={(e) => setCallNote(e.target.value)}
                  className="w-full border border-slate-300 rounded-2xl p-2.5 text-xs focus:ring-2 focus:ring-blue-500"
                ></textarea>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveCallLead(null)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingCall}
                  className="px-5 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700 shadow-md transition disabled:opacity-50"
                >
                  {submittingCall ? 'Saving...' : 'Save Call Log'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Branch Handover Modal */}
      {activeBranchLead && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl">
            <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <Navigation className="w-5 h-5 text-emerald-600" />
              Map Location Check & Branch Handover
            </h2>

            <form onSubmit={handleConfirmHandover} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Customer / Lead Name</label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Verify / enter customer name..."
                    value={handoverLeadName}
                    onChange={(e) => setHandoverLeadName(e.target.value)}
                    className="w-full pl-10 pr-3 py-2.5 border border-slate-300 rounded-2xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                  />
                </div>
              </div>

              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">PIN Code</label>
                    <input
                      type="text"
                      placeholder="e.g. 226001"
                      value={pinCode}
                      onChange={(e) => setPinCode(e.target.value)}
                      className="w-full border border-slate-300 rounded-xl p-2 text-xs font-bold bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">City</label>
                    <input
                      type="text"
                      placeholder="e.g. Lucknow"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full border border-slate-300 rounded-xl p-2 text-xs font-bold bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">State</label>
                    <select
                      value={state}
                      onChange={(e) => {
                        const newSt = e.target.value;
                        setState(newSt);
                        if (activeBranchLead) {
                          fetchBranchSuggestions(activeBranchLead._id, pinCode, city, newSt);
                        }
                      }}
                      className="w-full border border-slate-300 rounded-xl p-2 text-xs font-bold bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                    >
                      <option value="">Select State</option>
                      {state && !INDIAN_STATES.includes(state) && (
                        <option value={state}>{state}</option>
                      )}
                      {INDIAN_STATES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="flex justify-end mt-2">
                  <button
                    type="button"
                    onClick={() => fetchBranchSuggestions(activeBranchLead._id, pinCode, city, state)}
                    className="text-[11px] font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingSuggestions ? 'animate-spin' : ''}`} />
                    Check Nearest Branch
                  </button>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-slate-700">Select Target Branch</label>
                  {allBranchesList.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setManualBranchSelect(!manualBranchSelect)}
                      className="text-[11px] font-bold text-emerald-600 hover:underline cursor-pointer"
                    >
                      {manualBranchSelect ? 'Show Suggested Branches' : 'Choose from all branches'}
                    </button>
                  )}
                </div>

                {manualBranchSelect ? (
                  <select
                    value={selectedBranchId}
                    onChange={(e) => handleBranchSelect(e.target.value)}
                    className="w-full border border-slate-300 rounded-2xl p-2.5 text-xs font-bold focus:ring-2 focus:ring-emerald-500 bg-white"
                  >
                    <option value="">-- Select Target Branch --</option>
                    {allBranchesList.map((b) => (
                      <option key={b._id} value={b._id}>
                        {b.name} ({b.city || b.state || 'Branch'})
                      </option>
                    ))}
                  </select>
                ) : branchSuggestions.length > 0 ? (
                  <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                    {branchSuggestions.map((sugg) => (
                      <div
                        key={sugg.branch._id}
                        onClick={() => handleBranchSelect(sugg.branch._id)}
                        className={`p-3 rounded-2xl border transition cursor-pointer flex items-center justify-between ${
                          selectedBranchId === sugg.branch._id
                            ? 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-500'
                            : 'border-slate-200 hover:border-emerald-300'
                        }`}
                      >
                        <div>
                          <div className="font-extrabold text-xs text-slate-900 flex items-center gap-2">
                            <Building2 className="w-4 h-4 text-emerald-600" />
                            {sugg.branch.name}
                            <span className="px-2 py-0.5 text-[10px] font-extrabold bg-emerald-100 text-emerald-800 rounded-full">
                              {sugg.matchType}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 mt-1">
                            Distance: {sugg.distanceKm} {typeof sugg.distanceKm === 'number' ? 'KM' : ''}
                          </div>
                        </div>
                        <input
                          type="radio"
                          name="branch"
                          checked={selectedBranchId === sugg.branch._id}
                          onChange={() => handleBranchSelect(sugg.branch._id)}
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 text-center text-xs text-slate-500 bg-slate-50 rounded-2xl border border-dashed border-slate-300">
                    <p className="font-semibold text-slate-600 mb-2">No active branch suggested for this location.</p>
                    {allBranchesList.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setManualBranchSelect(true)}
                        className="px-3 py-1.5 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 transition"
                      >
                        Choose Branch Manually
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Assign to Sales Person</label>
                {branchSalesPersons.length > 0 ? (
                  <select
                    value={selectedBranchUserId}
                    onChange={(e) => setSelectedBranchUserId(e.target.value)}
                    className="w-full border border-slate-300 rounded-2xl p-2.5 text-xs font-bold focus:ring-2 focus:ring-emerald-500"
                  >
                    {branchSalesPersons.map((sp) => (
                      <option key={sp._id} value={sp._id}>
                        {sp.name} {sp.role ? `(${sp.role})` : ''}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="p-3 text-xs text-amber-700 bg-amber-50 rounded-2xl border border-amber-200 font-semibold">
                    ⚠️ No sales persons assigned to this branch yet.
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Handover Notes for Branch</label>
                <textarea
                  rows={3}
                  placeholder="Enter notes for branch sales team..."
                  value={handoverRemark}
                  onChange={(e) => setHandoverRemark(e.target.value)}
                  className="w-full border border-slate-300 rounded-2xl p-2.5 text-xs focus:ring-2 focus:ring-emerald-500"
                ></textarea>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveBranchLead(null)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingHandover}
                  className="px-5 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 shadow-md transition disabled:opacity-50"
                >
                  {submittingHandover ? 'Processing...' : 'Confirm Assignment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
