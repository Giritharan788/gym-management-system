import { useState, useRef, useEffect } from "react";
import api from "../../api/axios";
import { useAuth } from "../../context/AuthContext";
import { Maximize, Minimize, ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

const RESET_DELAY = 4000;

function KioskPage() {
  const [mode, setMode] = useState("members"); // "members" | "trainers"
  const [code, setCode] = useState("");
  const [status, setStatus] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const inputRef = useRef(null);
  const resetTimer = useRef(null);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    inputRef.current?.focus();
  }, [status, mode]);

  useEffect(() => {
    return () => clearTimeout(resetTimer.current);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  useEffect(() => {
    const handleChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", handleChange);
    return () => document.removeEventListener("fullscreenchange", handleChange);
  }, []);

  useEffect(() => {
    const handleClick = () => inputRef.current?.focus();
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, []);

  // ── Unified code submit ──
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (code.length !== 4 || loading) return;

    setLoading(true);
    try {
      const endpoint = mode === "trainers" ? "/attendance/trainer/kiosk" : "/attendance/kiosk";
      const body = mode === "trainers"
        ? { trainerCode: parseInt(code), orgId: user.orgId }
        : { memberCode: parseInt(code), orgId: user.orgId };

      const res = await api.post(endpoint, body);
      setStatus("success");
      setResult(res.data);
    } catch (err) {
      setStatus("error");
      setResult({ message: err.response?.data?.message || "Something went wrong" });
    } finally {
      setLoading(false);
      resetTimer.current = setTimeout(handleReset, RESET_DELAY);
    }
  };

  const handleReset = () => {
    clearTimeout(resetTimer.current);
    setCode("");
    setStatus(null);
    setResult(null);
  };

  const handleModeSwitch = (newMode) => {
    handleReset();
    setMode(newMode);
  };

  const isCheckIn = result?.action === "check-in";
  const personName = result?.data?.memberName || result?.data?.trainerName;
  const codeLabel = mode === "trainers" ? "Trainer Code" : "Member Code";

  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6">

      <button
        onClick={toggleFullscreen}
        className="fixed top-4 left-4 w-9 h-9 rounded-xl bg-white border border-[#E5E7EB] hover:bg-[#F8F9FA] flex items-center justify-center text-[#6B7280] hover:text-[#000000] transition-all shadow-sm z-50"
        title={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
      >
        {isFullscreen ? <Minimize size={15} /> : <Maximize size={15} />}
      </button>

      <button
        onClick={() => navigate("/dashboard")}
        className="fixed top-4 left-16 w-9 h-9 rounded-xl bg-white border border-[#E5E7EB] hover:bg-[#F8F9FA] flex items-center justify-center text-[#6B7280] hover:text-[#000000] transition-all shadow-sm z-50"
        title="Back to dashboard"
      >
        <ArrowLeft size={15} />
      </button>

      <div className="w-full max-w-sm">

        <div className="text-center mb-6">
          <div className="w-14 h-14 bg-[#000000] text-white border border-[#000000] rounded-2xl flex items-center justify-center mx-auto mb-4">
            <span className="text-white text-2xl font-black">G</span>
          </div>
          <h1 className="text-2xl font-black text-[#000000] tracking-tight">Welcome</h1>
          <p className="text-sm text-[#6B7280] font-medium mt-1">
            Enter your {mode === "trainers" ? "trainer" : "member"} code to check in or check out
          </p>
        </div>

        {/* Mode toggle */}
        <div className="flex items-center gap-1 mb-6 bg-[#F8F9FA] rounded-full p-1 w-full">
          <button
            onClick={() => handleModeSwitch("members")}
            className={`flex-1 px-4 py-2 text-sm font-semibold rounded-full transition-all duration-150
              ${mode === "members"
                ? "bg-[#000000] text-white border border-[#000000] shadow-sm"
                : "text-[#6B7280] hover:text-[#000000] hover:bg-[#F8F9FA]"
              }`}
          >
            Members
          </button>
          <button
            onClick={() => handleModeSwitch("trainers")}
            className={`flex-1 px-4 py-2 text-sm font-semibold rounded-full transition-all duration-150
              ${mode === "trainers"
                ? "bg-[#000000] text-white border border-[#000000] shadow-sm"
                : "text-[#6B7280] hover:text-[#000000] hover:bg-[#F8F9FA]"
              }`}
          >
            Trainers
          </button>
        </div>

        {/* Result screen */}
        {status && result && (
          <div
            className={`rounded-2xl p-6 mb-6 text-center border ${
              status === "error"
                ? "bg-[#FEF2F2] border-[#FECACA]"
                : isCheckIn
                ? "bg-[#EFF6FF] border-[#BFDBFE]"
                : "bg-[#F0FDF4] border-[#BBF7D0]"
            }`}
          >
            <p className="text-4xl mb-2">
              {status === "error" ? "❌" : isCheckIn ? "👋" : "✅"}
            </p>

            <p
              className={`text-lg font-black ${
                status === "error"
                  ? "text-[#DC2626]"
                  : isCheckIn
                  ? "text-[#2563EB]"
                  : "text-[#16A34A]"
              }`}
            >
              {status === "error" ? "Oops!" : isCheckIn ? "Checked In!" : "Checked Out!"}
            </p>

            {status === "success" && (
              <>
                <p className="text-[#000000] font-bold text-base mt-1">
                  {personName}
                </p>
                <p className="text-[#6B7280] text-sm mt-0.5">
                  {isCheckIn
                    ? `at ${result.data?.checkInTime}`
                    : `Session: ${
                        result.data?.sessionDuration != null
                          ? result.data.sessionDuration >= 60
                            ? `${Math.floor(result.data.sessionDuration / 60)}h ${result.data.sessionDuration % 60}m`
                            : `${result.data.sessionDuration}m`
                          : "N/A"
                      }`
                  }
                </p>
              </>
            )}

            {status === "error" && (
              <p className="text-[#DC2626] text-sm mt-1">{result.message}</p>
            )}
          </div>
        )}

        {/* Code entry — same UI for both members and trainers */}
        {!status && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#6B7280] uppercase tracking-wider mb-2">
                {codeLabel}
              </label>
              <input
                ref={inputRef}
                type="number"
                value={code}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val.length <= 4) setCode(val);
                }}
                placeholder="e.g. 1001"
                maxLength={4}
                className="w-full bg-white border-2 border-[#E5E7EB] focus:border-[#2563EB] rounded-xl px-4 py-4 text-3xl font-black text-[#000000] text-center tracking-widest focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 transition-all placeholder:text-[#9CA3AF] placeholder:text-2xl placeholder:font-normal"
              />
              <p className="text-xs text-[#6B7280] font-medium mt-2 text-center">
                Enter your 4-digit code and press Enter
              </p>
            </div>

            <button
              type="submit"
              disabled={code.length !== 4 || loading}
              className="w-full bg-[#000000] text-white border border-[#000000] hover:bg-[#2D3139] disabled:bg-[#E5E7EB] disabled:text-[#9CA3AF]  font-bold py-3.5 rounded-xl transition-all active:scale-[0.98] text-sm"
            >
              {loading ? "Checking..." : "Check In / Check Out"}
            </button>
          </form>
        )}

        {status && (
          <button
            onClick={handleReset}
            className="w-full mt-4 text-sm font-semibold text-[#6B7280] hover:text-[#000000] py-3 rounded-xl border border-[#E5E7EB] hover:bg-[#F8F9FA] transition-all"
          >
            Next Person
          </button>
        )}

        <p className="text-center text-xs text-[#6B7280] font-medium mt-8">
          Reception Desk · Contact admin for your code
        </p>
      </div>
    </div>
  );
}

export default KioskPage;