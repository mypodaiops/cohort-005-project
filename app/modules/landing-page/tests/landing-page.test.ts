import { beforeEach, describe, expect, it } from "vitest";
import * as schema from "~/db/schema";
import { CourseStatus } from "~/db/schema";
import { markdown } from "~/lib/text";
import { createTestDb, seedBaseData, type TestDb } from "~/test/setup";
import { createLandingPage } from "../index.server";

let db: TestDb;
let base: ReturnType<typeof seedBaseData>;

beforeEach(() => {
  db = createTestDb();
  base = seedBaseData(db);
  db.delete(schema.courses).run();
});

// ─── Fixtures ───
// No module writes courses, modules or lessons yet, so rows go in directly.

function addCourse(
  title: string,
  day: number,
  status = CourseStatus.Published
) {
  return db
    .insert(schema.courses)
    .values({
      title,
      slug: title.toLowerCase().replaceAll(" ", "-"),
      description: `About ${title}`,
      salesCopy: markdown(title),
      instructorId: base.instructor.id,
      categoryId: base.category.id,
      status,
      createdAt: new Date(Date.UTC(2026, 0, day)).toISOString(),
    })
    .returning()
    .get().id;
}

/** Adds a module whose lessons are named after it; a lesson per duration. */
function addModule(
  courseId: number,
  { title = "M", position = 1, minutes = [10] as (number | null)[] } = {}
) {
  const { id: moduleId } = db
    .insert(schema.modules)
    .values({ courseId, title, position })
    .returning()
    .get();
  if (minutes.length === 0) return;
  // Inserted last lesson first, so insertion order never passes for position.
  const rows = minutes.map((durationMinutes, index) => ({
    moduleId,
    title: `${title}${index + 1}`,
    position: index + 1,
    durationMinutes,
  }));
  db.insert(schema.lessons)
    .values([...rows].reverse())
    .run();
}

function get() {
  return createLandingPage(db).get();
}

describe("leadCourse", () => {
  it("is the newest published course", () => {
    addModule(addCourse("Newest", 3));
    addModule(addCourse("Oldest", 1));
    addModule(addCourse("Draft", 4, CourseStatus.Draft));
    addModule(addCourse("Archived", 5, CourseStatus.Archived));

    expect(get().leadCourse).toMatchObject({
      title: "Newest",
      slug: "newest",
      instructorName: "Test Instructor",
    });
  });

  it("skips a newer course that has no lessons", () => {
    addModule(addCourse("Ready", 1));
    addModule(addCourse("Empty module", 2), { minutes: [] });
    addCourse("No modules", 3);

    expect(get().leadCourse?.title).toBe("Ready");
  });

  it("is null when no published course has a lesson", () => {
    addCourse("Empty", 1);

    const page = get();

    expect(page.leadCourse).toBeNull();
    expect(page.recentCourses.map((course) => course.title)).toEqual(["Empty"]);
  });

  it("opens with the first six lessons in course order", () => {
    const id = addCourse("Long", 1);
    addModule(id, { title: "B", position: 2, minutes: [5, 6, 7, 8] });
    addModule(id, { title: "A", position: 1, minutes: [1, null, 3, 4] });
    addModule(addCourse("Older", 0), { title: "Other" });

    const lead = get().leadCourse;

    expect(
      lead?.openingLessons.map(({ title, minutes }) => [title, minutes])
    ).toEqual([
      ["A1", 1],
      ["A2", null],
      ["A3", 3],
      ["A4", 4],
      ["B1", 5],
      ["B2", 6],
    ]);
  });

  it("counts and times every lesson, not only the opening ones", () => {
    const id = addCourse("Long", 1);
    addModule(id, { position: 1, minutes: [1, null, 3, 4] });
    addModule(id, { position: 2, minutes: [5, 6, 7, 8] });

    expect(get().leadCourse).toMatchObject({
      lessonCount: 8,
      totalMinutes: 34,
    });
  });

  it("totals zero minutes when no lesson has a duration", () => {
    addModule(addCourse("Untimed", 1), { minutes: [null] });

    expect(get().leadCourse?.totalMinutes).toBe(0);
  });
});

describe("recentCourses", () => {
  it("lists the three newest published courses after the lead course", () => {
    for (const [title, day] of [
      ["Second", 4],
      ["Lead", 5],
      ["Fifth", 1],
      ["Third", 3],
      ["Fourth", 2],
    ] as const) {
      addModule(addCourse(title, day));
    }
    addModule(addCourse("Draft", 6, CourseStatus.Draft));

    expect(get().recentCourses.map((course) => course.title)).toEqual([
      "Second",
      "Third",
      "Fourth",
    ]);
  });

  it("puts the later course first when two share a creation time", () => {
    addModule(addCourse("Lead", 2));
    addCourse("Earlier", 1);
    addCourse("Later", 1);

    expect(get().recentCourses.map((course) => course.title)).toEqual([
      "Later",
      "Earlier",
    ]);
  });

  it("counts lessons across modules, and zero for a course without any", () => {
    addModule(addCourse("Lead", 3));
    const id = addCourse("Two modules", 2);
    addModule(id, { position: 1, minutes: [1, 2] });
    addModule(id, { position: 2, minutes: [3] });
    addCourse("Empty", 1);

    expect(
      get().recentCourses.map(({ title, lessonCount }) => [title, lessonCount])
    ).toEqual([
      ["Two modules", 3],
      ["Empty", 0],
    ]);
  });
});
