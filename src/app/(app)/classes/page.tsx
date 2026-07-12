import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { listClassesAction, myClassesAction } from "@/actions/classes";
import { myAssignmentsAction } from "@/actions/assignments";
import { CreateClassForm } from "@/components/classroom/CreateClassForm";
import { ClassCard } from "@/components/classroom/ClassCard";
import { JoinClassForm } from "@/components/classroom/JoinClassForm";
import { LeaveClassButton } from "@/components/classroom/LeaveClassButton";
import { AssignmentList } from "@/components/classroom/AssignmentList";
import { Card } from "@/components/ui/Card";
import { Section } from "@/components/ui/Section";
import { StartTour } from "@/components/tours/StartTour";

export async function generateMetadata() {
  const t = await getTranslations("classroom");
  return { title: t("pageTitle") };
}

// Unified classroom entry: teachers manage their classes (create + roster);
// everyone can create a class (which grants the teacher role) and join classes
// by code. Role gates only the framing of the teach section.
export default async function ClassesPage() {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) redirect("/login");

  const [{ data: profile }, teacherRes, memberRes, assignmentRes] = await Promise.all([
    supabase.from("profiles").select("role").eq("id", userId).maybeSingle(),
    listClassesAction(),
    myClassesAction(),
    myAssignmentsAction(),
  ]);
  const isTeacher = profile?.role === "teacher";
  const teacherClasses = "classes" in teacherRes ? teacherRes.classes : [];
  const memberClasses = "classes" in memberRes ? memberRes.classes : [];
  const myAssignments = "assignments" in assignmentRes ? assignmentRes.assignments : [];
  const t = await getTranslations("classroom");

  const classTour =
    isTeacher && teacherClasses.length > 0
      ? "classesTeacher"
      : memberClasses.length > 0
        ? "classesStudent"
        : "classesNeutral";

  return (
    <>
      <StartTour tours={[classTour]} />
      <Section maxWidth="xl" spacing="sm">
        <p className="eyebrow mb-3">{t("pageTitle")}</p>
        <h1 className="mb-2 font-display text-4xl font-bold tracking-tight text-[#2C2C24] md:text-5xl">
          {t("pageTitle")}
        </h1>
        <p className="lede max-w-2xl">{t("pageSubtitle")}</p>
      </Section>

      {/* Teach section */}
      <Section maxWidth="xl" spacing="sm">
        <h2 className="mb-4 font-display text-2xl text-[#2C2C24]">
          {isTeacher ? t("teacherHeading") : t("createTitle")}
        </h2>

        {isTeacher && teacherClasses.length > 0 ? (
          <div className="mb-6 grid gap-5 sm:grid-cols-2">
            {teacherClasses.map((c, i) =>
              i === 0 ? (
                <div key={c.id} data-tour="cls-teachcard">
                  <ClassCard classRow={c} shapeIndex={i % 6} />
                </div>
              ) : (
                <ClassCard key={c.id} classRow={c} shapeIndex={i % 6} />
              ),
            )}
          </div>
        ) : isTeacher ? (
          <p className="mb-6 text-[#676256]">{t("teacherEmpty")}</p>
        ) : null}

        <Card shapeIndex={2} tone="stone" className="max-w-xl" data-tour="cls-create">
          <p className="mb-3 font-bold text-[#2C2C24]">{t("createTitle")}</p>
          <CreateClassForm />
        </Card>
      </Section>

      {/* Homework (student) */}
      <Section maxWidth="xl" spacing="sm">
        {/* Tour anchor on the content block, not the full-width Section. */}
        <div data-tour="cls-assignments">
          <h2 className="mb-4 font-display text-2xl text-[#2C2C24]">{t("assignmentsHeading")}</h2>
          {myAssignments.length > 0 ? (
            <AssignmentList assignments={myAssignments} />
          ) : (
            <p className="mb-6 text-[#676256]">{t("assignmentsEmpty")}</p>
          )}
        </div>
      </Section>

      {/* Student section */}
      <Section maxWidth="xl" spacing="default" tone="stone">
        <h2 className="mb-4 font-display text-2xl text-[#2C2C24]">{t("studentHeading")}</h2>

        {memberClasses.length > 0 ? (
          <div className="mb-6 grid gap-4 sm:grid-cols-2">
            {memberClasses.map((m, i) => (
              <Card
                key={m.id}
                className="flex items-center justify-between gap-3"
                data-tour={i === 0 ? "cls-mycard" : undefined}
              >
                <div>
                  <p className="font-bold text-[#2C2C24]">{m.name}</p>
                  <p className="text-xs text-[#676256]">
                    {t("joinedOn", { date: new Date(m.joinedAt).toLocaleDateString() })}
                  </p>
                </div>
                <LeaveClassButton classId={m.id} />
              </Card>
            ))}
          </div>
        ) : (
          <p className="mb-6 text-[#676256]">{t("studentEmpty")}</p>
        )}

        <Card shapeIndex={4} className="max-w-xl" data-tour="cls-join">
          <p className="mb-1 font-bold text-[#2C2C24]">{t("joinTitle")}</p>
          <p className="mb-3 text-sm text-[#676256]">{t("joinBody")}</p>
          <JoinClassForm />
        </Card>
      </Section>
    </>
  );
}
