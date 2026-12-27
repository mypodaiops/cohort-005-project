import { db } from "~/db";
import { getLandingPage, type Db } from "./lib/landing-page";

export type { LandingPage, LeadCourse, RecentCourse } from "./lib/landing-page";

/**
 * The landing page's courses, bound to a database. The app uses `landingPage`;
 * tests build their own against a test database.
 */
export function createLandingPage(database: Db) {
  return {
    /**
     * The newest published course that has lessons, with its opening lessons,
     * and the newest published courses other than that one. `leadCourse` is
     * null when no published course has a lesson yet.
     */
    get() {
      return getLandingPage(database);
    },
  };
}

// Pure so a route importing this only for its loader doesn't pull the
// database into the client bundle (see `~/db`).
export const landingPage = /* @__PURE__ */ createLandingPage(db);
