import { memo } from "react";
import type { ResumeData } from "@/lib/resume-types";

function TwoColumnLeftImpl({ data }: { data: ResumeData }) {
  return (
    <div data-resume-template className="bg-white text-[#1a1a1a] w-[816px] min-h-[1056px] font-sans text-[12px] leading-relaxed">
      <header className="px-12 pt-10 pb-6 border-b border-gray-300">
        <h1 className="text-[42px] font-bold leading-tight">{data.name || "Your Name"}</h1>
        <p className="text-[18px] text-gray-700">{data.title}</p>
        <p className="text-[11px] text-gray-600 mt-2">
          {[data.location, data.email, data.website].filter(Boolean).join(" | ")}
        </p>
      </header>
      <div className="grid grid-cols-[260px_1fr]">
        <aside className="bg-gray-50 px-8 py-8 space-y-6">
          {data.education.length > 0 && (
            <Block title="EDUCATION:">
              {data.education.map((e, i) => (
                <div key={i} className="mb-3">
                  <div className="font-bold uppercase text-[11px]">{e.school}</div>
                  <div className="text-[11px] text-gray-600">{e.start} - {e.end}</div>
                  <div className="text-[11px] mt-0.5">{e.degree}</div>
                </div>
              ))}
            </Block>
          )}
          {data.skills.length > 0 && (
            <Block title="SKILLS:">
              <ul className="list-disc pl-4 space-y-0.5">{data.skills.map((s, i) => <li key={i}>{s}</li>)}</ul>
            </Block>
          )}
          {data.languages && data.languages.length > 0 && (
            <Block title="LANGUAGE:">
              <ul className="list-disc pl-4 space-y-0.5">{data.languages.map((s, i) => <li key={i}>{s}</li>)}</ul>
            </Block>
          )}
        </aside>
        <main className="px-10 py-8 space-y-6">
          {data.profile && (
            <Block title="SUMMARY:">
              <p>{data.profile}</p>
            </Block>
          )}
          {data.experience.length > 0 && (
            <Block title="EXPERIENCE:">
              <div className="space-y-4">
                {data.experience.map((e, i) => (
                  <div key={i}>
                    <div className="flex justify-between"><span className="font-bold uppercase">{e.role}</span><span className="text-[11px]">{e.start} - {e.end}</span></div>
                    <div className="font-semibold">{e.company}</div>
                    <ul className="list-disc pl-5 mt-1 space-y-0.5 text-gray-700">
                      {e.bullets.map((b, j) => <li key={j}>{b}</li>)}
                    </ul>
                  </div>
                ))}
              </div>
            </Block>
          )}
        </main>
      </div>
    </div>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-[13px] font-bold tracking-[0.2em] mb-2">{title}</h2>
      <div>{children}</div>
    </section>
  );
}

export const TwoColumnLeft = memo(TwoColumnLeftImpl);
