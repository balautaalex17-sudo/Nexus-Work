import type { ReactNode } from "react";

interface ExerciseFooterProps {
  actions?: ReactNode;
  children: ReactNode;
}

/** Keeps shared navigation actions visually secondary to the submit CTA. */
export function ExerciseFooter({ actions, children }: ExerciseFooterProps) {
  return (
    <div className="exercise-submit-row">
      {actions ? <div className="exercise-footer-actions">{actions}</div> : null}
      <div className="exercise-footer-submit">{children}</div>
    </div>
  );
}
