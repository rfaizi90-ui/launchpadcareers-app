import { memo } from "react";
import type { ResumeData } from "@/lib/resume-types";
import { Mail, Phone, MapPin, Globe, User, Briefcase, GraduationCap } from "lucide-react";

function ClassicSidebarImpl({ data }: { data: ResumeData }) {
  return (
    <div data-resume-template className="w-[816px] min-h-[1056px] flex font-sans text-[12px] leading-snug" style={{ background: "#ffffff", color: "#1f2937" }}>
      <aside className="w-[260px] shrink-0 p-6 flex flex-col gap-6" style={{ background: "#e9edf2" }}>
        <div className="-mt-6 -mx-6 h-[160px] relative" style={{ background: "#2c3e50" }}>
          {data.photo && (
            <img
              src={data.photo}
              alt={data.name}
              className="absolute left-1/2 -translate-x-1/2 top-6 w-[140px] h-[140px] rounded-full object-cover border-4 border-white"
            />
          )}
        </div>
        <div className={data.photo ? "mt-[90px]" : ""} />
        <div>
          <h3 className="text-[13px] font-bold tracking-widest pb-1 mb-2" style={{ color: "#2c3e50", borderBottom: "1px solid #2c3e50" }}>CONTACT</h3>
          <ul className="space-y-1.5">
            {data.phone && <li className="flex items-center gap-2"><Phone className="size-3" />{data.phone}</li>}
            {data.email && <li className="flex items-center gap-2"><Mail className="size-3" />{data.email}</li>}
            {data.location && <li className="flex items-center gap-2"><MapPin className="size-3" />{data.location}</li>}
            {data.website && <li className="flex items-center gap-2"><Globe className="size-3" />{data.website}</li>}
          </ul>
        </div>
        {data.skills.length > 0 && (
          <div>
            <h3 className="text-[13px] font-bold tracking-widest pb-1 mb-2" style={{ color: "#2c3e50", borderBottom: "1px solid #2c3e50" }}>SKILLS</h3>
            <ul className="list-disc pl-4 space-y-1">{data.skills.map((s, i) => <li key={i}>{s}</li>)}</ul>
          </div>
        )}
        {data.languages && data.languages.length > 0 && (
          <div>
            <h3 className="text-[13px] font-bold tracking-widest pb-1 mb-2" style={{ color: "#2c3e50", borderBottom: "1px solid #2c3e50" }}>LANGUAGES</h3>
            <ul className="list-disc pl-4 space-y-1">{data.languages.map((s, i) => <li key={i}>{s}</li>)}</ul>
          </div>
        )}
      </aside>
      <main className="flex-1 min-w-0 flex flex-col">
        <div className="px-8 py-8" style={{ background: "#2c3e50", color: "#ffffff" }}>
          <h1 className="text-[34px] font-extrabold tracking-wide leading-tight">{data.name || "YOUR NAME"}</h1>
          <p className="tracking-[0.3em] text-[12px] mt-1" style={{ color: "rgba(255,255,255,0.9)" }}>{(data.title || "").toUpperCase()}</p>
        </div>
        <div className="px-8 py-6 space-y-6">
          {data.profile && (
            <Section icon={<User className="size-3.5" />} title="PROFILE">
              <p>{data.profile}</p>
            </Section>
          )}
          {data.experience.length > 0 && (
            <Section icon={<Briefcase className="size-3.5" />} title="WORK EXPERIENCE">
              <div className="space-y-4">
                {data.experience.map((e, i) => (
                  <div key={i}>
                    <div className="flex justify-between"><strong>{e.company}</strong><span>{e.start} - {e.end}</span></div>
                    <div className="italic mb-1">{e.role}</div>
                    <ul className="list-disc pl-5 space-y-1">{e.bullets.map((b, j) => <li key={j}>{b}</li>)}</ul>
                  </div>
                ))}
              </div>
            </Section>
          )}
          {data.education.length > 0 && (
            <Section icon={<GraduationCap className="size-3.5" />} title="EDUCATION">
              <div className="space-y-3">
                {data.education.map((e, i) => (
                  <div key={i}>
                    <div className="flex justify-between"><strong>{e.degree}</strong><span>{e.start} - {e.end}</span></div>
                    <div>{e.school}</div>
                    {e.details && <div className="text-[11px]">{e.details}</div>}
                  </div>
                ))}
              </div>
            </Section>
          )}
        </div>
      </main>
    </div>
  );
}

function Section({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <section>
      <div className="flex items-center gap-2 pb-1 mb-2" style={{ borderBottom: "1px solid #2c3e50" }}>
        <span className="rounded-full p-1" style={{ background: "#2c3e50", color: "#ffffff" }}>{icon}</span>
        <h2 className="text-[14px] font-bold tracking-widest" style={{ color: "#2c3e50" }}>{title}</h2>
      </div>
      <div>{children}</div>
    </section>
  );
}

export const ClassicSidebar = memo(ClassicSidebarImpl);
