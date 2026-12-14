import { FlaskConical } from "lucide-react";

/**
 * Informational badge for messages that say they are fictional or a sample.
 * It does not change the risk score.
 */
function SampleContentBadge() {
  return (
    <span
      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-violet-50 px-3 py-1.5 text-sm font-semibold text-violet-800 ring-1 ring-inset ring-violet-200"
      title="This message states it is fictional or a sample."
    >
      <FlaskConical className="h-4 w-4" aria-hidden="true" />
      Sample Content
      <span className="sr-only">: this message states it is fictional or a sample.</span>
    </span>
  );
}

export default SampleContentBadge;
