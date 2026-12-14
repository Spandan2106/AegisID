import React from "react";
import { Plus, X } from "lucide-react";

export interface MetadataEntry {
  key: string;
  value: string;
}

interface AssetMetadataEditorProps {
  metadata: MetadataEntry[];
  onChange: (metadata: MetadataEntry[]) => void;
}

export const AssetMetadataEditor: React.FC<AssetMetadataEditorProps> = ({
  metadata,
  onChange,
}) => {
  const handleAdd = () => {
    onChange([...metadata, { key: "", value: "" }]);
  };

  const handleRemove = (index: number) => {
    const next = [...metadata];
    next.splice(index, 1);
    onChange(next);
  };

  const handleChange = (index: number, field: "key" | "value", value: string) => {
    const next = [...metadata];
    next[index] = { ...next[index], [field]: value };
    onChange(next);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
          Custom Metadata (Optional)
        </label>
        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex items-center gap-1 text-xs font-medium text-[#3B82F6] dark:text-blue-400 hover:underline"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add attribute</span>
        </button>
      </div>

      {metadata.length === 0 ? (
        <div className="text-xs text-slate-500 dark:text-slate-400 text-center py-3.5 border border-dashed border-slate-200 dark:border-slate-700 rounded-md">
          No custom attributes added.
        </div>
      ) : (
        <div className="space-y-2">
          {metadata.map((entry, index) => (
            <div key={index} className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Key (e.g. Jurisdiction)"
                value={entry.key}
                onChange={(e) => handleChange(index, "key", e.target.value)}
                className="w-2/5 px-2.5 py-1.5 bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6]"
              />
              <input
                type="text"
                placeholder="Value (e.g. CH-ZH)"
                value={entry.value}
                onChange={(e) => handleChange(index, "value", e.target.value)}
                className="flex-1 px-2.5 py-1.5 bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#3B82F6]"
              />
              <button
                type="button"
                onClick={() => handleRemove(index)}
                aria-label="Remove attribute"
                className="p-1.5 text-slate-400 hover:text-[#DC2626] dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-md transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
