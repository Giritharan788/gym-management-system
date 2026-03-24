import { useState, useRef, useEffect } from "react";
import api from "../../api/axios";
import { useAuth } from "../../context/AuthContext";
import { Maximize, Minimize, ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

const RESET_DELAY = 4000;

function KioskPage() {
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
  }, [status]);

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (code.length !== 4 || loading) return;

    setLoading(true);
    try {
      const res = await api.post("/attendance/kiosk", {
        memberCode: parseInt(code),
        orgId: user.orgId,
      });

      // res.data is the FULL response body.
      // Its shape is: { status, action, message, data: { memberName, ... } }
      // We store the whole thing so we can read both result.action and result.data.memberName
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

  // THE ROOT CAUSE FIX:
  // OLD code used:  result.data?.action  — looks INSIDE the `data` object → always undefined
  // NEW code uses:  result?.action       — reads from the TOP LEVEL of the response → correct
  //
  // API response structure:
  //   { status: "success", action: "check-in",  ← TOP LEVEL
  //     data: { memberName: "...", checkInTime: "..." } }  ← memberName is inside data (correct)
  //
  // Because result.data?.action was always undefined, the ternary
  //   undefined === "check-in"  →  false  →  always showed "Checked Out!"
  // even on the very first check-in of the day. That was the bug.
  const isCheckIn = result?.action === "check-in";

  return (
    <div className="min-h-screen bg-zinc-50 flex flex-col items-center justify-center p-6">

      <button
        onClick={toggleFullscreen}
        className="fixed top-4 left-4 w-9 h-9 rounded-xl bg-white border border-zinc-200 hover:bg-zinc-100 flex items-center justify-center text-zinc-500 hover:text-zinc-800 transition-all shadow-sm z-50"
        title={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
      >
        {isFullscreen ? <Minimize size={15} /> : <Maximize size={15} />}
      </button>

      <button
        onClick={() => navigate("/dashboard")}
        className="fixed top-4 left-16 w-9 h-9 rounded-xl bg-white border border-zinc-200 hover:bg-zinc-100 flex items-center justify-center text-zinc-500 hover:text-zinc-800 transition-all shadow-sm z-50"
        title="Back to dashboard"
      >
        <ArrowLeft size={15} />
      </button>

      <div className="w-full max-w-sm">

        <div className="text-center mb-10">
          <div className="w-14 h-14 bg-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <span className="text-white text-2xl font-black">G</span>
          </div>
          <h1 className="text-2xl font-black text-zinc-900 tracking-tight">Welcome</h1>
          <p className="text-sm text-zinc-500 font-medium mt-1">
            Enter your member code to check in or check out
          </p>
        </div>

        {/* Result screen */}
        {status && result && (
          <div
            className={`rounded-2xl p-6 mb-6 text-center border ${
              status === "error"
                ? "bg-red-50 border-red-200"
                : isCheckIn
                ? "bg-emerald-50 border-emerald-200"
                : "bg-indigo-50 border-indigo-200"
            }`}
          >
            {/* FIXED: was result.data?.action === "check-in", now uses isCheckIn */}
            <p className="text-4xl mb-2">
              {status === "error" ? "❌" : isCheckIn ? "👋" : "✅"}
            </p>

            <p
              className={`text-lg font-black ${
                status === "error"
                  ? "text-red-700"
                  : isCheckIn
                  ? "text-emerald-700"
                  : "text-indigo-700"
              }`}
            >
              {status === "error" ? "Oops!" : isCheckIn ? "Checked In!" : "Checked Out!"}
            </p>

            {status === "success" && (
              <>
                {/* result.data.memberName is correct — memberName IS inside data */}
                <p className="text-zinc-800 font-bold text-base mt-1">
                  {result.data?.memberName}
                </p>
                <p className="text-zinc-500 text-sm mt-0.5">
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
              <p className="text-red-600 text-sm mt-1">{result.message}</p>
            )}
          </div>
        )}

        {/* Code entry form */}
        {!status && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-zinc-600 uppercase tracking-wider mb-2">
                Member Code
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
                className="w-full bg-white border-2 border-zinc-200 focus:border-indigo-500 rounded-xl px-4 py-4 text-3xl font-black text-zinc-900 text-center tracking-widest focus:outline-none focus:ring-4 focus:ring-indigo-100 transition-all placeholder:text-zinc-300 placeholder:text-2xl placeholder:font-normal"
              />
              <p className="text-xs text-zinc-400 font-medium mt-2 text-center">
                Enter your 4-digit code and press Enter
              </p>
            </div>

            <button
              type="submit"
              disabled={code.length !== 4 || loading}
              className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-zinc-200 disabled:text-zinc-400 text-white font-bold py-3.5 rounded-xl transition-all active:scale-[0.98] text-sm"
            >
              {loading ? "Checking..." : "Check In / Check Out"}
            </button>
          </form>
        )}

        {status && (
          <button
            onClick={handleReset}
            className="w-full mt-4 text-sm font-semibold text-zinc-500 hover:text-zinc-800 py-3 rounded-xl border border-zinc-200 hover:bg-zinc-100 transition-all"
          >
            Next Member
          </button>
        )}

        <p className="text-center text-xs text-zinc-400 font-medium mt-8">
          Reception Kiosk · Contact admin for your member code
        </p>
      </div>
    </div>
  );
}

export default KioskPage;