import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../api/axios";
import { useAuth } from "../../context/AuthContext";
import MemberForm from "./MemberForm";
import {
  Button,
  Badge,
  Table,
  PageHeader,
  EmptyState,
  ConfirmModal,
  LoadingState,
  Toast,
} from "../../components/ui";
import Pagination from "../../components/ui/Pagination";
import { Search, Plus } from "lucide-react";

const ITEMS_PER_PAGE = 15;

function MembersPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === "admin";
  const [members, setMembers] = useState([]);
  const [trainers, setTrainers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editMember, setEditMember] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [toast, setToast] = useState(null);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState({ totalPages: 1, totalMembers: 0 });

  useEffect(() => {
    fetchMembers();
    fetchTrainers();
  }, [currentPage]);

  // Reset to page 1 when search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [search]);

  const fetchMembers = async (showLoader = true) => {
    try {
      if (showLoader) setLoading(true);
      const res = await api.get("/members", {
        params: { page: currentPage, limit: ITEMS_PER_PAGE }
      });
      setMembers(res.data.data.members);
      setPagination(res.data.data.pagination);
    } catch {
      setError("Failed to load members");
    } finally {
      setLoading(false);
    }
  };

  const fetchTrainers = async () => {
    try {
      const res = await api.get("/trainers");
      setTrainers(res.data.data.trainers);
    } catch {
      console.error("Failed to load trainers");
    }
  };

  const handleAssign = async (memberId, trainerUserId) => {
    try {
      await api.patch(`/members/${memberId}`, {
        assignedTrainerId: trainerUserId || null,
      });
      fetchMembers();
    } catch (err) {
      const isDemo = err.response?.data?.isDemo;
      setToast({ message: err.response?.data?.message || "Failed to assign trainer", type: isDemo ? 'demo' : 'error' });
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/members/${confirmDelete}`);
      setConfirmDelete(null);
      fetchMembers();
    } catch (err) {
      setConfirmDelete(null);
      const isDemo = err.response?.data?.isDemo;
      setToast({ message: err.response?.data?.message || "Failed to delete member", type: isDemo ? 'demo' : 'error' });
    }
  };

  const handlePageChange = (page) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const filtered = members.filter(
    (m) =>
      m.userId?.name?.toLowerCase().includes(search.toLowerCase()) ||
      m.userId?.email?.toLowerCase().includes(search.toLowerCase()) ||
      String(m.memberCode || '').includes(search),
  );

  const statusVariant = (s) =>
    s === "active" ? "success" : s === "expired" ? "danger" : "warning";

  if (loading) return <LoadingState message="Loading members..." />;
  if (error)
    return (
      <div className="bg-[#F8F9FA] text-[#000000] text-sm px-4 py-3 rounded-xl border border-[#E5E7EB] font-medium">
        {error}
      </div>
    );

  return (
    <div>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      {confirmDelete && (
        <ConfirmModal
          message="This will permanently delete the member and all their data."
          onConfirm={handleDelete}
          onCancel={() => setConfirmDelete(null)}
        />
      )}
      {showForm && (
        <MemberForm
          onClose={() => {
            setShowForm(false);
            setEditMember(null);
          }}
          onSuccess={() => fetchMembers(false)}
          editData={editMember}
        />
      )}

      <PageHeader
        title={isAdmin ? "Members" : "Your Assigned Members"}
        count={pagination.totalMembers}
        action={
          isAdmin ? (
            <Button onClick={() => setShowForm(true)}>
              <Plus size={14} /> Add Member
            </Button>
          ) : null
        }
      />

      <div className="relative mb-5 max-w-sm">
        <Search
          size={14}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF]"
        />
        <input
          type="text"
          placeholder="Search by name, email, or code..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-white border border-[#E5E7EB] rounded-xl pl-9 pr-4 py-2.5 text-sm text-[#000000] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 transition-all"
        />
      </div>

      <Table
        headers={[
          "Name",
          "Email",
          "Code",
          "Membership",
          "Status",
          "Expires",
          ...(isAdmin ? ["Trainer"] : []),
          "View",
          ...(isAdmin ? ["Actions"] : []),
        ]}
      >
        {filtered.length === 0 ? (
          <EmptyState message="No members found" />
        ) : (
          filtered.map((member) => (
            <tr key={member._id} className="hover:bg-[#F8F9FA] transition-colors">
              <td className="px-6 py-4 font-semibold text-[#000000] text-sm">
                {member.userId?.name}
              </td>
              <td className="px-6 py-4 text-[#6B7280] text-sm">
                {member.userId?.email}
              </td>
              <td className="px-6 py-4">
                {member.memberCode ? (
                  <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-[#000000] text-white text-sm font-black tracking-widest">
                    {member.memberCode}
                  </span>
                ) : (
                  <span className="text-[#9CA3AF] text-xs font-medium">—</span>
                )}
              </td>
              <td className="px-6 py-4 text-[#6B7280] text-sm capitalize font-medium">
                {member.membershipType}
              </td>
              <td className="px-6 py-4">
                <Badge variant={statusVariant(member.membershipStatus)}>
                  {member.membershipStatus}
                </Badge>
              </td>
              <td className="px-6 py-4 text-[#6B7280] text-sm font-medium">
                {new Date(member.subscriptionEnd).toLocaleDateString("en-GB")}
              </td>
              {isAdmin && (
                <td className="px-6 py-4">
                  <select
                    value={
                      member.assignedTrainerId?._id ||
                      member.assignedTrainerId ||
                      ""
                    }
                    onChange={(e) => handleAssign(member._id, e.target.value)}
                    className="bg-white border border-[#E5E7EB] rounded-lg px-2.5 py-1.5 text-xs text-[#000000] font-medium focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 transition-all"
                  >
                    <option value="">Unassigned</option>
                    {trainers.map((t) => (
                      <option key={t._id} value={t.userId?._id}>
                        {t.userId?.name}
                      </option>
                    ))}
                  </select>
                </td>
              )}
              <td className="px-6 py-4">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate(`/members/${member._id}`)}
                >
                  View Profile
                </Button>
              </td>
              {isAdmin && (
                <td className="px-6 py-4">
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setEditMember(member);
                        setShowForm(true);
                      }}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => setConfirmDelete(member._id)}
                    >
                      Delete
                    </Button>
                  </div>
                </td>
              )}
            </tr>
          ))
        )}
      </Table>

      {/* Pagination Controls */}
      <Pagination
        currentPage={currentPage}
        totalPages={pagination.totalPages}
        totalItems={pagination.totalMembers}
        itemsPerPage={ITEMS_PER_PAGE}
        onPageChange={handlePageChange}
      />
    </div>
  );
}

export default MembersPage;
