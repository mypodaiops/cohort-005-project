import { Link } from "react-router";

const linkClassName =
  "text-muted-foreground transition-colors hover:text-foreground";

export function LandingFooter({ signedIn }: { signedIn: boolean }) {
  return (
    <footer className="border-t border-border py-12">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 text-sm sm:flex-row sm:gap-24">
        <div>
          <p className="text-base font-bold tracking-tight">Cadence</p>
          <p className="mt-1 text-muted-foreground">
            Learn to code, at your own pace.
          </p>
        </div>
        <nav aria-label="Footer" className="flex gap-6 sm:pt-0.5">
          <Link to="/courses" className={linkClassName}>
            Courses
          </Link>
          {signedIn ? (
            <Link to="/dashboard" className={linkClassName}>
              Dashboard
            </Link>
          ) : (
            <>
              <Link to="/login" className={linkClassName}>
                Log In
              </Link>
              <Link to="/signup" className={linkClassName}>
                Sign Up
              </Link>
            </>
          )}
        </nav>
      </div>
    </footer>
  );
}
