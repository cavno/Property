import { useState } from "react";
import { weightConfig } from "../data";
import { normalize } from "../logic/scoring";
import { useApp } from "../state/AppState";
import { Card } from "./ui";

export const WEIGHT_SHORT = { edu: "学位", quiet: "静谧", commute: "通勤", space: "空间", comm: "社区", asset: "保值" } as const;

/** 六维权重：平时折叠成一行摘要，点开调节 */
export function WeightPanel({ defaultOpen = false }: { defaultOpen?: boolean }) {
  const { weights, setWeight, resetWeights } = useApp();
  const [open, setOpen] = useState(defaultOpen);
  const pct = normalize(weights);
  return (
    <Card className="p-3.5">
      <button type="button" onClick={() => setOpen(!open)} className="flex w-full items-center gap-2 text-left">
        <span className="font-serif text-[15px] font-semibold">家庭决策权重</span>
        <span className="ml-auto text-xs text-coral-deep">{open ? "收起" : "调整"}</span>
      </button>
      <div className="mt-2 flex h-2 overflow-hidden rounded-full">
        {weightConfig.map((w, i) => (
          <div key={w.key} style={{ width: `${pct[w.key] * 100}%` }} className={["bg-ink", "bg-coral", "bg-olive", "bg-ochre", "bg-ink-3", "bg-line-2"][i]} />
        ))}
      </div>
      <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-ink-2">
        {weightConfig.map((w) => (
          <span key={w.key}>
            {WEIGHT_SHORT[w.key]} {Math.round(pct[w.key] * 100)}%
          </span>
        ))}
      </div>
      {open && (
        <div className="mt-3 space-y-3 border-t border-line pt-3">
          {weightConfig.map((w) => (
            <label key={w.key} className="block">
              <div className="mb-0.5 flex justify-between gap-2 text-xs">
                <span className="text-ink-2">{w.label}</span>
                <span className="font-semibold tabular-nums text-coral-deep">{weights[w.key]}</span>
              </div>
              <input
                type="range"
                min={w.min}
                max={w.max}
                value={weights[w.key]}
                onChange={(e) => setWeight(w.key, Number(e.target.value))}
                className="w-full accent-coral"
              />
            </label>
          ))}
          <button onClick={resetWeights} className="text-xs text-ink-2 hover:text-coral-deep">
            恢复默认权重
          </button>
        </div>
      )}
    </Card>
  );
}
