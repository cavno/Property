import { glossary } from "../data";
import { Card, PageHeader } from "../components/ui";

export default function Glossary() {
  return (
    <>
      <PageHeader back eyebrow="Glossary · 看房百科" title="看房百科" subtitle="厅型 · 建筑新规 · 隐性指标 · 回迁房 · 城中村 · 底商配套" />
      <div className="space-y-3 lg:grid lg:grid-cols-2 lg:items-start lg:gap-4 lg:space-y-0">
        {glossary.map((sec) => (
          <details key={sec.order} className="group" open={sec.order === 1}>
            <summary className="cursor-pointer list-none">
              <Card className="flex items-center justify-between p-4 group-open:rounded-b-none">
                <span className="font-serif font-semibold">{"①②③④⑤⑥"[sec.order - 1]} {sec.title}</span>
                <span className="text-ink-3 transition group-open:rotate-90">›</span>
              </Card>
            </summary>
            <div className="space-y-2.5 rounded-b-2xl border border-t-0 border-line bg-card p-4 text-sm leading-relaxed">
              {sec.items.map((it) => (
                <p key={it.label}>
                  <b>{it.label}：</b>
                  <span className="text-ink-2">{it.text}</span>
                </p>
              ))}
            </div>
          </details>
        ))}
      </div>
    </>
  );
}
