import React, { useState } from "react";
import { Send } from "lucide-react";
import { useNotification, NotificationType } from "../context/NotificationContext";
import { Modal } from "./ui/EnterpriseUI";

interface ComposeNotificationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ComposeNotificationModal({ isOpen, onClose }: ComposeNotificationModalProps) {
  const { showNotification, broadcastNotification } = useNotification();
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [type, setType] = useState<NotificationType>("info");
  const [isSending, setIsSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSending(true);
    try {
      await broadcastNotification(type, title, message);
      onClose();
      showNotification("success", "Broadcast Sent", "Notification has been published to all users.");
      setTitle("");
      setMessage("");
      setType("info");
    } catch {
      showNotification("error", "Broadcast Failed", "Unable to send the broadcast notification.");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Compose System Broadcast"
      subtitle="Publish a notification to all authenticated workspace users"
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Severity
          </label>
          <div className="grid grid-cols-3 gap-2">
            {(["info", "success", "error"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setType(t)}
                className={`py-2 px-3 rounded-md text-xs font-medium border transition-colors ${
                  type === t
                    ? "bg-slate-900 dark:bg-[#3B82F6] text-white border-slate-900 dark:border-[#3B82F6]"
                    : "bg-white dark:bg-[#182235] border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                }`}
              >
                {t === "info" ? "Information" : t === "success" ? "Confirmation" : "Alert"}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Title
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Scheduled maintenance window"
            className="w-full px-3 py-2 bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Message
          </label>
          <textarea
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Provide clear context and any action required..."
            rows={4}
            className="w-full px-3 py-2 bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6] resize-none"
          />
        </div>

        <div className="pt-2 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-[#182235] border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSending}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#3B82F6] hover:bg-blue-600 disabled:opacity-50 text-white text-xs font-medium rounded-md transition-colors"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{isSending ? "Sending..." : "Send Broadcast"}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
