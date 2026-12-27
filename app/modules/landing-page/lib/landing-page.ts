import { and, asc, count, desc, eq, ne, sql } from "drizzle-orm";
import type { BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import * as schema from "~/db/schema";
import { CourseStatus, courses, lessons, modules, users } from "~/db/schema";

export type Db = BetterSQLite3Database<typeof schema>;

const OPENING_LESSONS = 6;
const RECENT_COURSES = 3;

export type LandingPage = ReturnType<typeof getLandingPage>;
export type LeadCourse = NonNullable<LandingPage["leadCourse"]>;
export type RecentCourse = LandingPage["recentCourses"][number];

export function getLandingPage(db: Db) {
  const leadCourse = getLeadCourse(db);
  return { leadCourse, recentCourses: getRecentCourses(db, leadCourse?.id) };
}

function getLeadCourse(db: Db) {
  const course = db
    .select({
      id: courses.id,
      title: courses.title,
      slug: courses.slug,
      instructorName: users.name,
      lessonCount: count(lessons.id),
      totalMinutes: sql<number>`coalesce(sum(${lessons.durationMinutes}), 0)`,
    })
    .from(courses)
    .innerJoin(users, eq(courses.instructorId, users.id))
    .innerJoin(modules, eq(modules.courseId, courses.id))
    .innerJoin(lessons, eq(lessons.moduleId, modules.id))
    .where(eq(courses.status, CourseStatus.Published))
    .groupBy(courses.id)
    .orderBy(desc(courses.createdAt), desc(courses.id))
    .limit(1)
    .get();

  if (!course) return null;

  const openingLessons = db
    .select({
      id: lessons.id,
      title: lessons.title,
      minutes: lessons.durationMinutes,
    })
    .from(lessons)
    .innerJoin(modules, eq(lessons.moduleId, modules.id))
    .where(eq(modules.courseId, course.id))
    .orderBy(asc(modules.position), asc(lessons.position))
    .limit(OPENING_LESSONS)
    .all();

  return { ...course, openingLessons };
}

function getRecentCourses(db: Db, leadCourseId: number | undefined) {
  return db
    .select({
      id: courses.id,
      title: courses.title,
      slug: courses.slug,
      description: courses.description,
      coverImageUrl: courses.coverImageUrl,
      instructorName: users.name,
      lessonCount: count(lessons.id),
    })
    .from(courses)
    .innerJoin(users, eq(courses.instructorId, users.id))
    .leftJoin(modules, eq(modules.courseId, courses.id))
    .leftJoin(lessons, eq(lessons.moduleId, modules.id))
    .where(
      and(
        eq(courses.status, CourseStatus.Published),
        leadCourseId === undefined ? undefined : ne(courses.id, leadCourseId)
      )
    )
    .groupBy(courses.id)
    .orderBy(desc(courses.createdAt), desc(courses.id))
    .limit(RECENT_COURSES)
    .all();
}
