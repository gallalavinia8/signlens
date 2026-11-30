import React from "react";
import { Link } from "react-router-dom";
import type { HandSignState } from "../hooks/useHandSign";
import { Notice } from "./ui";

/** One place for the shared recognition states: loading, error, no model, no hand, low confidence. */
export function RecognitionStatus({ rec, cameraOn }: { rec: HandSignState; cameraOn: boolean }) {
  if (!cameraOn) return null;
  if (rec.error) return <Notice tone="danger">{rec.error}</Notice>;
  if (rec.loading)
    return (
      <Notice>
        <span className="inline-flex items-center gap-2">
          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-muted/40 border-t-ink" /> Loading hand-tracking model…
        </span>
      </Notice>
    );
  if (rec.modelMissing)
    return (
      <Notice
        tone="warning"
        action={
          <Link to="/train" className="font-medium underline">
            Open trainer
          </Link>
        }
      >
        No trained model yet, so SignLens can’t show a match percentage. Record your signs in Train model first, then come back.
      </Notice>
    );
  if (!rec.handDetected) return <Notice>No hand detected. Hold one hand inside the frame, in good light.</Notice>;
  if (rec.lowConfidence) return <Notice tone="warning">Low confidence — hold the sign still and keep your whole hand in view.</Notice>;
  return null;
}
