// Global qatlamlar: bildirishnomalar va tasdiqlash oynasi
import { CheckCircle2, AlertTriangle, Info, X } from "lucide-react";
import { useApp } from "../context/AppContext";
import Modal from "./Modal";

export function Toasts() {
  const { toasts, dismissToast } = useApp();
  return (
    <div className="toasts" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast toast-${t.type}`}>
          {t.type === "error" || t.type === "warning" ? <AlertTriangle size={18} /> : t.type === "info" ? <Info size={18} /> : <CheckCircle2 size={18} />}
          <span>{t.message}</span>
          <button className="icon-btn sm" onClick={() => dismissToast(t.id)} aria-label="Yopish">
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}

export function ConfirmDialog() {
  const { confirmState } = useApp();
  if (!confirmState) return null;
  const { title, message, confirmText = "Tasdiqlash", danger, onClose } = confirmState;
  return (
    <Modal
      title={title || "Tasdiqlang"}
      onClose={() => onClose(false)}
      width={420}
      footer={
        <>
          <button className="btn ghost" onClick={() => onClose(false)}>Bekor qilish</button>
          <button className={`btn ${danger ? "danger" : "primary"}`} onClick={() => onClose(true)} autoFocus>
            {confirmText}
          </button>
        </>
      }
    >
      <p className="confirm-text">{message}</p>
    </Modal>
  );
}
