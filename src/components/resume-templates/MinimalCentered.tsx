import { memo } from "react";
import type { ResumeData } from "@/lib/resume-types";
import { Mail, Phone, MapPin } from "lucide-react";

function MinimalCenteredImpl({ data }: { data: ResumeData }) {
  return (
    <div data-resume-template className="bg-white text-[#222] w-[816px] min-h-[1056px] px-16 py-14 font-serif text-[12px] leading-relaxed">
      <header className="text-center">
        <h1 className="text-[36px] font-extrabold tracking-wide">{(data.name || "YOUR NAME").toUpperCase()}</h1>
        <p className="text-[16px] mt-1">{data.title}</p>
        <div className="flex justify-center gap-8 mt-4 text-[11px] border-b pb-3">
          {data.phone && <span className="flex items-center gap-1"><Phone className="size-3" />{data.phone}</span>}
          {data.email && <span className="flex items-center gap-1"><Mail className="size-3" />{data.email}</span>}
          {data.location && <span className="flex items-center gap-1"><MapPin className="size-3" />{data.location}</span>}
        </div>
      </header>

      {data.profile && (
        <Section title="ABOUT ME"><p>{data.profile}</p></Section>
      )}

      {data.experience.length > 0 && (
        <Section title="WORK EXPERIENCE">
          <div className="space-y-4">
            {data.experience.map((e, i) => (
              <div key={i}>
                <div className="text-[11px] text-[#666]">{e.company} | {e.start} - {e.end}</div>
                <div className="font-bold">{e.role}</div>
                {e.bullets.length > 0 && (
                  <ul className="list-disc pl-5 mt-1 space-y-0.5">{e.bullets.map((b, j) => <li key={j}>{b}</li>)}</ul>
                )}
              </div>
            ))}
          </div>
        </Section>
      )}

      {data.education.length > 0 && (
        <Section title="EDUCATION">
          <div className="space-y-3">
            {data.education.map((e, i) => (
              <div key={i}>
                <div className="text-[11px] text-[#666]">{e.school} | {e.start}-{e.end}</div>
                <div className="font-bold">{e.degree}</div>
                {e.details && <div>{e.details}</div>}
              </div>
            ))}
          </div>
        </Section>
      )}

      {data.skills.length > 0 && (
        <Section title="SKILLS">
          <ul className="grid grid-cols-3 gap-x-6 gap-y-1 list-disc pl-5">
            {data.skills.map((s, i) => <li key={i}>{s}</li>)}
          </ul>
        </Section>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-6">
      <h2 className="text-[16px] font-extrabold tracking-wider mb-2">{title}</h2>
      <div>{children}</div>
      <div className="border-b mt-4" />
    </section>
  );
}

export const MinimalCentered = memo(MinimalCenteredImpl);
