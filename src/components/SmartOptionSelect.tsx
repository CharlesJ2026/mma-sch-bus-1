import React, { useState } from 'react';
import { ChevronDown, Check, Plus, X, Trash2 } from 'lucide-react';

export interface SelectOptionItem {
  value: string;
  label: string;
  sublabel?: string;
}

interface SmartOptionSelectProps {
  label: string;
  placeholder?: string;
  value: string;
  options: SelectOptionItem[];
  onChange: (newValue: string) => void;
  allowAdd?: boolean;
  addButtonLabel?: string;
  addInputPlaceholder?: string;
  onAddOption?: (inputText: string) => Promise<string | void>;
  onDeleteOption?: (optionValue: string, optionLabel: string) => Promise<void>;
  required?: boolean;
  compact?: boolean;
}

export const SmartOptionSelect: React.FC<SmartOptionSelectProps> = ({
  label,
  placeholder,
  value,
  options,
  onChange,
  allowAdd = false,
  addButtonLabel = 'Add New Option',
  addInputPlaceholder = 'Enter new option name...',
  onAddOption,
  onDeleteOption,
  required = false,
  compact = false,
}) => {
  const [open, setOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const [newText, setNewText] = useState('');
  const [saving, setSaving] = useState(false);
  const [deletingVal, setDeletingVal] = useState<string | null>(null);
  const [err, setErr] = useState('');

  const selectedObj = options.find((o) => String(o.value) === String(value));
  const promptText = placeholder || `-- Tap to Choose ${label} --`;

  const handleSaveCustom = async () => {
    const trimmed = newText.trim();
    if (!trimmed || !onAddOption) return;
    setSaving(true);
    setErr('');
    try {
      const returnedVal = await onAddOption(trimmed);
      if (returnedVal) {
        onChange(String(returnedVal));
      } else {
        onChange(trimmed);
      }
      setNewText('');
      setAdding(false);
      setOpen(false);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : 'Could not add option');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full">
      {label && (
        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
          {label} {required && <span className="text-rose-600">*</span>}
        </label>
      )}

      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`w-full flex items-center justify-between text-left rounded-xl border transition-all active:scale-[0.99] ${
          compact ? 'px-3 py-2 text-sm' : 'px-3.5 py-3 text-sm'
        } ${
          selectedObj
            ? 'bg-white border-emerald-500/70 text-slate-900 shadow-xs'
            : 'bg-amber-50/50 border-slate-300 border-dashed text-slate-500 hover:border-emerald-500'
        }`}
      >
        <div className="min-w-0 pr-2">
          {selectedObj ? (
            <div>
              <div className="font-semibold text-slate-900 truncate">{selectedObj.label}</div>
              {selectedObj.sublabel && (
                <div className="text-xs text-slate-500 truncate">{selectedObj.sublabel}</div>
              )}
            </div>
          ) : (
            <span className="font-medium text-slate-500">{promptText}</span>
          )}
        </div>
        <ChevronDown className="w-4 h-4 shrink-0 text-slate-400" />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => {
            setOpen(false);
            setAdding(false);
            setDeletingVal(null);
          }}
        >
          <div
            className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl shadow-2xl max-h-[82vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Sheet Header */}
            <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div>
                <h4 className="font-bold text-slate-900 text-base">Choose {label || 'Option'}</h4>
                <p className="text-xs text-slate-500">
                  Tap to select{allowAdd ? ' • Add (+)' : ''}{onDeleteOption ? ' or Remove (🗑️)' : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setAdding(false);
                  setDeletingVal(null);
                }}
                className="p-2 rounded-full bg-slate-200/70 text-slate-600 hover:bg-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Option List */}
            <div className="overflow-y-auto p-3 space-y-2 flex-1">
              {value !== '' && !required && (
                <button
                  type="button"
                  onClick={() => {
                    onChange('');
                    setOpen(false);
                  }}
                  className="w-full text-left px-3.5 py-2.5 rounded-xl border border-dashed border-slate-200 text-xs font-medium text-slate-500 hover:bg-slate-50"
                >
                  Clear Selection (Leave Unassigned)
                </button>
              )}

              {options.length === 0 && (
                <div className="text-center py-6 text-sm text-slate-400">
                  No options yet. Add one below!
                </div>
              )}

              {options.map((opt) => {
                const isSelected = String(opt.value) === String(value);
                const isConfirmingDel = deletingVal === opt.value;
                return (
                  <div
                    key={opt.value}
                    className={`w-full flex items-center justify-between rounded-xl border transition-all ${
                      isSelected
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-950 ring-1 ring-emerald-500'
                        : 'bg-white border-slate-200 text-slate-800 hover:border-emerald-300'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onChange(opt.value);
                        setOpen(false);
                      }}
                      className="flex-1 flex items-center justify-between text-left px-3.5 py-3 min-w-0"
                    >
                      <div className="min-w-0 pr-2">
                        <div className="font-semibold text-sm truncate">{opt.label}</div>
                        {opt.sublabel && (
                          <div className="text-xs text-slate-500 mt-0.5 truncate">{opt.sublabel}</div>
                        )}
                      </div>
                      <div
                        className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border ${
                          isSelected
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5" />}
                      </div>
                    </button>

                    {onDeleteOption && (
                      <div className="pr-2.5 pl-1 border-l border-slate-100 shrink-0">
                        {isConfirmingDel ? (
                          <button
                            type="button"
                            onClick={async () => {
                              await onDeleteOption(opt.value, opt.label);
                              if (String(value) === String(opt.value)) {
                                onChange('');
                              }
                              setDeletingVal(null);
                            }}
                            className="px-2 py-1.5 rounded-lg bg-rose-600 text-white text-[11px] font-extrabold"
                          >
                            Delete?
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setDeletingVal(opt.value)}
                            title={`Remove ${opt.label}`}
                            className="p-2 rounded-lg text-rose-500 hover:bg-rose-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Inline "+ Add New Option" Footer */}
            {allowAdd && onAddOption && (
              <div className="p-3 border-t border-slate-200 bg-slate-50">
                {!adding ? (
                  <button
                    type="button"
                    onClick={() => setAdding(true)}
                    className="w-full py-3 px-4 rounded-xl bg-emerald-600 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-xs hover:bg-emerald-700 active:scale-[0.99]"
                  >
                    <Plus className="w-4 h-4" />
                    {addButtonLabel}
                  </button>
                ) : (
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-emerald-800">{addButtonLabel}</div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        autoFocus
                        value={newText}
                        onChange={(e) => setNewText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleSaveCustom();
                          }
                        }}
                        placeholder={addInputPlaceholder}
                        className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:border-emerald-600"
                      />
                      <button
                        type="button"
                        disabled={saving || !newText.trim()}
                        onClick={handleSaveCustom}
                        className="px-4 py-2.5 rounded-xl bg-emerald-600 text-white font-semibold text-sm disabled:opacity-50"
                      >
                        {saving ? '...' : 'Add'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAdding(false);
                          setNewText('');
                        }}
                        className="px-3 py-2.5 rounded-xl bg-slate-200 text-slate-700 text-sm font-medium"
                      >
                        Cancel
                      </button>
                    </div>
                    {err && <p className="text-xs text-rose-600">{err}</p>}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
