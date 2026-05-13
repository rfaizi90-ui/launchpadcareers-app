import { memo } from "react";
import type { ResumeData } from "@/lib/resume-types";
import { Mail, Phone, MapPin } from "lucide-react";

function ElegantHeaderImpl({ data }: { data: ResumeData }) {
  return (
    <div data-resume-template className="bg-white text-[#1f2937] w-[816px] min-h-[1056px] font-sans text-[12px] leading-relaxed">
      <header className="bg-[#2c3e50] text-white px-12 py-10 flex items-center gap-8">
        {data.photo && (
          <img src={data.photo} alt={data.name} className="w-[140px] h-[140px] rounded-full object-cover border-4 border-white" />
        )}
        <div className="flex-1 text-center">
          <h1 className="text-[40px] font-extrabold tracking-[0.2em]">{(data.name || "YOUR NAME").toUpperCase()}</h1>
          <p className="tracking-[0.3em] text-[13px] mt-1 text-white/90">{data.title}</p>
        </div>
      </header>
      <div className="bg-[#2c3e50] h-1" />
      <div className="bg-[#2c3e50] text-white grid grid-cols-[260px_1fr]">
        <div className="px-8 py-6">
          <h3 className="text-[13px] font-bold tracking-widest mb-2">CONTACT</h3>
          <ul className="space-y-1.5 text-[11px]">
            {data.phone && <li className="flex items-center gap-2"><Phone className="size-3" />{data.phone}</li>}
            {data.email && <li className="flex items-center gap-2"><Mail className="size-3" />{data.email}</li>}
            {data.location && <li className="flex items-center gap-2"><MapPin className="size-3" />{data.location}</li>}
          </ul>
        </div>
        <div className="px-8 py-6 bg-[#2c3e50]">
          <h3 className="text-[13px] font-bold tracking-widest mb-2">PROFILE</h3>
          <p className="text-[11px]">{data.profile}</p>
        </div>
      </div>
      <div className="grid grid-cols-[260px_1fr] bg-white">
        <aside className="px-8 py-6 space-y-6 border-r border-gray-200">
          {data.education.length > 0 && (
            <div>
              <h3 className="text-[13px] font-bold tracking-widest mb-2">EDUCATION</h3>
              <ul className="space-y-3">
                {data.education.map((e, i) => (
                  <li key={i}>
                    <div className="font-bold">{e.school}</div>
                    <div className="italic">{e.degree}</div>
                    <div className="text-[11px] text-gray-600">{e.start} - {e.end}</div>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {data.skills.length > 0 && (
            <div>
              <h3 className="text-[13px] font-bold tracking-widest mb-2">SKILL</h3>
              <ul className="list-disc pl-4 space-y-0.5">{data.skills.map((s, i) => <li key={i}>{s}</li>)}</ul>
            </div>
          )}
        </aside>
        <main className="px-10 py-6">
          <h3 className="text-[13px] font-bold tracking-widest mb-3">WORK EXPERIENCE</h3>
          <div className="space-y-4">
            {data.experience.map((e, i) => (
              <div key={i}>
                <div className="font-bold">{e.company} | {e.role}</div>
                <div className="italic text-[11px] text-gray-600">{e.start} – {e.end}</div>
                <ul className="list-disc pl-5 mt-1 space-y-0.5 text-gray-700">
                  {e.bullets.map((b, j) => <li key={j}>{b}</li>)}
                </ul>
              </div>
            ))}
          </div>
        </main>
      </div>
    </div>
  );
}

export const ElegantHeader = memo(ElegantHeaderImpl);
