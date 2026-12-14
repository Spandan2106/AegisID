import React, { useState } from "react";
import { FileText, Image as ImageIcon, File as FileIcon } from "lucide-react";

interface FilePreviewProps {
  fileName?: string | null;
  fileFormat?: string | null;
  fileUrl?: string | null;
  className?: string;
}

export const FilePreview: React.FC<FilePreviewProps> = ({
  fileName,
  fileFormat,
  fileUrl,
  className = "",
}) => {
  const [imgError, setImgError] = useState(false);

  const fmt = (fileFormat || "").toUpperCase();
  const nameParts = (fileName || "").split(".");
  const ext = nameParts.length > 1 ? nameParts[nameParts.length - 1].toUpperCase() : "";
  const detectedFormat = fmt || ext;

  const isPdf = detectedFormat === "PDF" || (fileUrl || "").toLowerCase().endsWith(".pdf");
  const isImage =
    ["JPG", "JPEG", "PNG", "GIF", "WEBP", "SVG"].includes(detectedFormat) ||
    (!isPdf && Boolean(fileUrl));

  if (fileUrl && isPdf) {
    return (
      <div
        className={`bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden flex flex-col ${className}`}
      >
        <iframe
          src={fileUrl}
          title={fileName || "PDF Document Preview"}
          className="w-full h-full min-h-[260px] border-0"
        />
      </div>
    );
  }

  if (fileUrl && isImage && !imgError) {
    return (
      <div
        className={`relative bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden flex items-center justify-center ${className}`}
      >
        <img
          src={fileUrl}
          alt={fileName || "Document preview"}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-contain max-h-[360px]"
        />
      </div>
    );
  }

  if (isPdf) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-800 rounded-lg p-6 text-center ${className}`}
      >
        <FileText className="w-8 h-8 text-[#DC2626] dark:text-red-400 mb-2" />
        <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
          PDF Document
        </span>
        {fileName && (
          <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate max-w-full">
            {fileName}
          </span>
        )}
      </div>
    );
  }

  if (["JPG", "JPEG", "PNG", "GIF", "WEBP", "SVG"].includes(detectedFormat)) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-800 rounded-lg p-6 text-center ${className}`}
      >
        <ImageIcon className="w-8 h-8 text-[#3B82F6] dark:text-blue-400 mb-2" />
        <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
          {detectedFormat} Image
        </span>
        {fileName && (
          <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate max-w-full">
            {fileName}
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      className={`flex flex-col items-center justify-center bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-800 rounded-lg p-6 text-center ${className}`}
    >
      <FileIcon className="w-8 h-8 text-slate-400 mb-2" />
      <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
        {detectedFormat ? `${detectedFormat} Document` : "Digital Record"}
      </span>
      {fileName && (
        <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate max-w-full">
          {fileName}
        </span>
      )}
    </div>
  );
};
