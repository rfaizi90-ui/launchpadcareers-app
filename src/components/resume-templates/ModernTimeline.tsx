import { memo } from "react";
import type { ResumeData } from "@/lib/resume-types";
import { Mail, Phone, MapPin, Globe } from "lucide-react";

function ModernTimelineImpl({ data }: { data: ResumeData }) {
  return (
    <div data-resume-template className="bg-white text-[#1a1a1a] w-[816px] min-h-[1056px] px-14 py-12 font-sans text-[12px] leading-relaxed">
      <header className="flex items-center gap-6 mb-8">
        {data.photo && (
          <img src={data.photo} alt={data.name} className="w-[120px] h-[120px] rounded-full object-cover border border-gray-200" />
        )}
        <div className="flex-1">
          <h1 className="text-[34px] font-bold leading-tight">{data.name || "Your Name"}</h1>
          <p className="tracking-[0.25em] text-[11px] text-gray-600 mt-1">{(data.title || "").toUpperCase()}</p>
          <div className="grid grid-cols-2 gap-x-6 gap-y-1 mt-3 text-[11px]">
            {data.phone && <span className="flex items-center gap-2"><Phone className="size-3" />{data.phone}</span>}
            {data.location && <span className="flex items-center gap-2"><MapPin className="size-3" />{data.location}</span>}
            {data.website && <span className="flex items-center gap-2"><Globe className="size-3" />{data.website}</span>}
            {data.email && <span className="flex items-center gap-2"><Mail className="size-3" />{data.email}</span>}
          </div>
        </div>
      </header>

      {data.experience.length > 0 && (
        <TimelineSection title="WORK EXPERIENCE">
          {data.experience.map((e, i) => (
            <TimelineRow key={i} left={<><div className="font-bold">{e.company}</div><div className="text-gray-600">{e.start} - {e.end}</div></>}>
              <div className="font-semibold">{e.role}</div>
              <ul className="list-disc pl-4 mt-1 space-y-0.5 text-gray-700">
                {e.bullets.map((b, j) => <li key={j}>{b}</li>)}
              </ul>
            </TimelineRow>
          ))}
        </TimelineSection>
      )}

      {data.education.length > 0 && (
        <TimelineSection title="EDUCATION">
          {data.education.map((e, i) => (
            <TimelineRow key={i} left={<><div className="font-bold">{e.school}</div><div className="text-gray-600">{e.start}-{e.end}</div></>}>
              <div className="font-semibold">{e.degree}</div>
              {e.details && <div className="text-gray-700">{e.details}</div>}
            </TimelineRow>
          ))}
        </TimelineSection>
      )}

      {data.skills.length > 0 && (
        <TimelineSection title="SKILLS">
          <div className="grid grid-cols-2 gap-x-8 gap-y-1 ml-[180px]">
            {data.skills.map((s, i) => <div key={i}>• {s}</div>)}
          </div>
        </TimelineSection>
      )}
    </div>
  );
}

function TimelineSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-8">
      <h2 className="text-center text-[15px] font-bold tracking-widest mb-4">{title}</h2>
      <div className="space-y-5">{children}</div>
    </section>
  );
}

function TimelineRow({ left, children }: { left: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[140px_24px_1fr] gap-3">
      <div className="text-right text-[11px]">{left}</div>
      <div className="relative flex justify-center">
        <div className="absolute top-1.5 w-2 h-2 rounded-full border border-gray-700 bg-white" />
        <div className="w-px bg-gray-300 mt-3" />
      </div>
      <div>{children}</div>
    </div>
  );
}

export const ModernTimeline = memo(ModernTimelineImpl);
