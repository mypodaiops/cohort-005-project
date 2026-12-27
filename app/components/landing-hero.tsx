import { ArrowRight } from "lucide-react";
import { Link } from "react-router";
import { Button } from "~/components/ui/button";
import { formatDuration } from "~/lib/utils";
import type { LeadCourse } from "~/modules/landing-page/index.server";

export function LandingHero({ leadCourse }: { leadCourse: LeadCourse | null }) {
  return (
    <section className="bg-amber-400 text-neutral-950 dark:bg-background dark:text-foreground">
      <div className="mx-auto grid max-w-6xl gap-14 px-6 py-16 sm:py-24 lg:grid-cols-[3fr_2fr] lg:items-end lg:gap-12">
        <div>
          <h1 className="text-[2.5rem] font-bold leading-none tracking-tighter sm:text-7xl xl:text-[5.25rem]">
            Learn to code,{" "}
            <span className="block dark:text-amber-400">at your own pace</span>
          </h1>
          <p className="mt-8 max-w-md text-lg">
            Structured courses built by experienced instructors. Track your
            progress, take quizzes, and build real-world skills.
          </p>
          <Button
            asChild
            size="lg"
            className="mt-8 bg-neutral-950 text-white hover:bg-neutral-800 dark:bg-amber-400 dark:text-neutral-950 dark:hover:bg-amber-300"
          >
            <Link to="/courses">
              Browse Courses
              <ArrowRight className="ml-2 size-4" />
            </Link>
          </Button>
        </div>
        {leadCourse && <LeadCourseOutline course={leadCourse} />}
      </div>
    </section>
  );
}

function LeadCourseOutline({ course }: { course: LeadCourse }) {
  const longest = Math.max(
    ...course.openingLessons.map((lesson) => lesson.minutes ?? 0)
  );

  return (
    <div className="min-w-0">
      <p className="text-sm">Look inside a course by {course.instructorName}</p>
      <h2 className="mt-1 text-2xl font-bold tracking-tight">{course.title}</h2>
      <ol className="mt-6 space-y-4">
        {course.openingLessons.map((lesson) => (
          <LessonBar key={lesson.id} lesson={lesson} longest={longest} />
        ))}
      </ol>
      <Link
        to={`/courses/${course.slug}`}
        className="mt-6 inline-flex items-center gap-2 text-sm font-semibold underline underline-offset-4 hover:no-underline"
      >
        {courseLength(course)}
        <ArrowRight className="size-4" />
      </Link>
    </div>
  );
}

function LessonBar({
  lesson,
  longest,
}: {
  lesson: LeadCourse["openingLessons"][number];
  longest: number;
}) {
  return (
    <li>
      <div className="flex items-baseline justify-between gap-4 text-sm">
        <span className="truncate font-medium">{lesson.title}</span>
        {lesson.minutes ? (
          <span className="shrink-0 tabular-nums">
            {formatDuration(lesson.minutes, true, false, false)}
          </span>
        ) : null}
      </div>
      {lesson.minutes ? (
        <div
          aria-hidden
          className="mt-1.5 h-2 rounded-r bg-neutral-950 dark:bg-amber-400"
          style={{ width: `${(lesson.minutes / longest) * 100}%` }}
        />
      ) : null}
    </li>
  );
}

function courseLength({ lessonCount, totalMinutes }: LeadCourse) {
  const label =
    lessonCount === 1 ? "See the lesson" : `See all ${lessonCount} lessons`;
  if (totalMinutes === 0) return label;
  return `${label}, ${formatDuration(totalMinutes, true, false, false)}`;
}
