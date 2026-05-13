import { memo } from "react";
import type { ResumeData } from "@/lib/resume-types";

function BannerSectionsImpl({ data }: { data: ResumeData }) {
  return (
    <div data-resume-template className="bg-white text-[#1a1a1a] w-[816px] min-h-[1056px] px-14 py-12 font-sans text-[12px] leading-relaxed">
      <header className="text-center pb-4 border-b border-gray-300">
        <h1 className="text-[34px] font-extrabold tracking-wide uppercase">{data.name || "Your Name"}</h1>
        <p className="font-semibold mt-1">{data.title}</p>
        <p className="text-[11px] text-gray-700 mt-2">
          {[data.email, data.phone, data.location].filter(Boolean).join(" | ")}
        </p>
      </header>

      {data.profile && (
        <Banner title="SUMMARY"><p>{data.profile}</p></Banner>
      )}

      {data.experience.length > 0 && (
        <Banner title="WORK EXPERIENCE">
          <div className="space-y-4">
            {data.experience.map((e, i) => (
              <div key={i}>
                <div className="flex justify-between font-bold">
                  <span>{e.role}, {e.company}</span>
                  <span>{e.start} – {e.end}</span>
                </div>
                <ul className="list-disc pl-5 mt-1 space-y-0.5">{e.bullets.map((b, j) => <li key={j}>{b}</li>)}</ul>
              </div>
            ))}
          </div>
        </Banner>
      )}

      {data.education.length > 0 && (
        <Banner title="EDUCATION">
          <div className="space-y-3">
            {data.education.map((e, i) => (
              <div key={i}>
                <div className="flex justify-between"><span className="font-bold">{e.degree}</span><span>{e.start} - {e.end}</span></div>
                <div>{e.school}</div>
                {e.details && <ul className="list-disc pl-5 mt-0.5"><li>{e.details}</li></ul>}
              </div>
            ))}
          </div>
        </Banner>
      )}

      {data.skills.length > 0 && (
        <Banner title="KEY SKILLS">
          <ul className="grid grid-cols-3 gap-x-6 gap-y-0.5 list-disc pl-5">
            {data.skills.map((s, i) => <li key={i}>{s}</li>)}
          </ul>
        </Banner>
      )}
    </div>
  );
}

function Banner({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-5">
      <div className="bg-gray-200 px-3 py-1 text-[12px] font-bold tracking-wider mb-2">{title}</div>
      <div className="px-1">{children}</div>
    </section>
  );
}

export const BannerSections = memo(BannerSectionsImpl);
