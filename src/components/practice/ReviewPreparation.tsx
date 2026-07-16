"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { PreparationStatusGlyph } from "@/components/practice/PracticePreparation";

interface ReviewPreparationProps {
  count?: number;
}

type ReviewPreparationStage = "initial" | "checking" | "long";

export function ReviewPreparation({ count }: ReviewPreparationProps) {
  const t = useTranslations("mistakes.similar");
  const [stage, setStage] = useState<ReviewPreparationStage>("initial");
  const hasKnownCount = typeof count === "number" && count > 0;

  useEffect(() => {
    const checkingTimer = window.setTimeout(() => setStage("checking"), 6500);
    const longTimer = window.setTimeout(() => setStage("long"), 16000);

    return () => {
      window.clearTimeout(checkingTimer);
      window.clearTimeout(longTimer);
    };
  }, []);

  return (
    <section
      className="review-preparation"
      aria-labelledby="review-preparation-title"
      aria-busy="true"
    >
      <div className="review-preparation__summary">
        <PreparationStatusGlyph />
        <div className="review-preparation__copy">
          <h2 id="review-preparation-title">{t("preparationTitle")}</h2>
          <div role="status" aria-live="polite" aria-atomic="true">
            <p
              key={stage}
              className="review-preparation__status practice-preparation__status-update"
            >
              {t(`preparationStatus.${stage}`)}
            </p>
            <p className="review-preparation__next">{t("preparationNext")}</p>
          </div>
        </div>
      </div>

      <div className="review-preparation__preview" aria-hidden="true">
        <div className="review-preparation__preview-header">
          <span className="practice-preparation__skeleton review-preparation__skeleton-label" />
          {hasKnownCount ? (
            <span className="review-preparation__preview-count">
              {t("freshCount", { count })}
            </span>
          ) : (
            <span className="practice-preparation__skeleton review-preparation__skeleton-count" />
          )}
        </div>

        <div className="review-preparation__question">
          <div className="review-preparation__prompt">
            <span className="practice-preparation__skeleton review-preparation__skeleton-meta" />
            <span className="practice-preparation__skeleton review-preparation__skeleton-prompt" />
            <span className="practice-preparation__skeleton review-preparation__skeleton-prompt-short" />
          </div>
          <div className="review-preparation__choices">
            {[0, 1, 2].map((choice) => (
              <span key={choice} className="review-preparation__choice">
                <i />
                <b className="practice-preparation__skeleton" />
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
