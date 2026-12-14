import { useEffect, useRef, useState } from "react";
import {
  ScanSearch,
  Eraser,
  FileText,
  RotateCcw,
  TriangleAlert,
  ShieldCheck,
  ListChecks,
  Highlighter,
  FileSearch,
  Calculator,
  AtSign,
} from "lucide-react";

import PageHeader from "../components/PageHeader.jsx";
import Card from "../components/Card.jsx";
import RiskGauge from "../components/RiskGauge.jsx";
import RiskBadge from "../components/RiskBadge.jsx";
import WarningCard from "../components/WarningCard.jsx";
import TransparencyCheck from "../components/TransparencyCheck.jsx";
import SampleContentBadge from "../components/SampleContentBadge.jsx";
import ScoreBreakdown from "../components/ScoreBreakdown.jsx";
import SenderObservations from "../components/SenderObservations.jsx";
import { validateCompanyWebsite, validateRecruiterEmail } from "../utils/validateSenderFields.js";
import { NO_INDICATORS_TEXT, NO_INDICATORS_TITLE } from "../utils/scoreBreakdown.js";
import HighlightedText from "../components/HighlightedText.jsx";
import RecommendationsList from "../components/RecommendationsList.jsx";
import Disclaimer from "../components/Disclaimer.jsx";
import ErrorMessage from "../components/ErrorMessage.jsx";
import LoadingSpinner from "../components/LoadingSpinner.jsx";
import { Button } from "../components/Button.jsx";
import { useToast } from "../components/Toast.jsx";
import { analyzeOffer } from "../services/api.js";
import { SAMPLE_OFFER } from "../data/sampleOffer.js";

const MAX_DESCRIPTION = 10000;
const MAX_FIELD = 200;
const EMPTY_FORM = {
  companyName: "",
  jobTitle: "",
  jobDescription: "",
  recruiterEmail: "",
  companyWebsite: "",
};
const NO_SENDER_ERRORS = { recruiterEmail: "", companyWebsite: "" };

function AnalyzePage() {
  const { showToast } = useToast();

  const [form, setForm] = useState(EMPTY_FORM);
  const [fieldError, setFieldError] = useState("");
  const [senderErrors, setSenderErrors] = useState(NO_SENDER_ERRORS);
  const [submitError, setSubmitError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [submittedText, setSubmittedText] = useState("");

  // A ref changes immediately, so a fast double-click can't send two requests
  const isSubmittingRef = useRef(false);
  const descriptionRef = useRef(null);
  const resultHeadingRef = useRef(null);
  const hasShownResultRef = useRef(false);

  // Keyboard / screen-reader focus: when the result appears, move focus to its
  // heading; when "Analyze Another Offer" brings the form back, focus the textarea.
  useEffect(() => {
    if (result) {
      hasShownResultRef.current = true;
      resultHeadingRef.current?.focus();
    } else if (hasShownResultRef.current) {
      descriptionRef.current?.focus();
    }
  }, [result]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    if (name === "jobDescription") setFieldError("");
    if (name in NO_SENDER_ERRORS) setSenderErrors((current) => ({ ...current, [name]: "" }));
  };

  const handleClear = () => {
    setForm(EMPTY_FORM);
    setFieldError("");
    setSenderErrors(NO_SENDER_ERRORS);
    setSubmitError("");
  };

  const handleLoadSample = () => {
    setForm({ ...EMPTY_FORM, ...SAMPLE_OFFER });
    setFieldError("");
    setSenderErrors(NO_SENDER_ERRORS);
    setSubmitError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmittingRef.current) return;

    // Check the form before calling the backend
    const description = form.jobDescription.trim();
    if (!description) {
      setFieldError("Please paste the job description or recruitment message.");
      descriptionRef.current?.focus();
      return;
    }
    if (description.length > MAX_DESCRIPTION) {
      setFieldError(`The job description must be at most ${MAX_DESCRIPTION.toLocaleString()} characters.`);
      descriptionRef.current?.focus();
      return;
    }

    // Optional sender fields: checked here for quick feedback, and again by the server
    const newSenderErrors = {
      recruiterEmail: validateRecruiterEmail(form.recruiterEmail),
      companyWebsite: validateCompanyWebsite(form.companyWebsite),
    };
    if (newSenderErrors.recruiterEmail || newSenderErrors.companyWebsite) {
      setSenderErrors(newSenderErrors);
      document
        .getElementById(newSenderErrors.recruiterEmail ? "recruiterEmail" : "companyWebsite")
        ?.focus();
      return;
    }

    isSubmittingRef.current = true;
    setIsLoading(true);
    setSubmitError("");

    try {
      const analysis = await analyzeOffer({
        companyName: form.companyName.trim(),
        jobTitle: form.jobTitle.trim(),
        jobDescription: description,
        recruiterEmail: form.recruiterEmail.trim(),
        companyWebsite: form.companyWebsite.trim(),
      });
      setResult(analysis);
      setSubmittedText(description);
      showToast("Analysis complete and saved to history", "success");
      window.scrollTo({ top: 0 });
    } catch (error) {
      // Backend validation errors (400): description, email and website errors go
      // under their fields, anything else (company / job title) in the banner.
      if (error.status === 400 && error.errors?.length) {
        const forField = (field) => error.errors.filter((message) => message.includes(field));
        const descriptionErrors = forField("jobDescription");
        const otherErrors = error.errors.filter(
          (message) => !/jobDescription|recruiterEmail|companyWebsite/.test(message)
        );
        if (descriptionErrors.length) setFieldError(descriptionErrors.join(" "));
        setSenderErrors({
          recruiterEmail: forField("recruiterEmail").join(" "),
          companyWebsite: forField("companyWebsite").join(" "),
        });
        if (otherErrors.length) setSubmitError(otherErrors.join(" "));
      } else {
        setSubmitError(error.message);
      }
    } finally {
      isSubmittingRef.current = false;
      setIsLoading(false);
    }
  };

  const handleAnalyzeAnother = () => {
    setResult(null);
    setSubmittedText("");
    setForm(EMPTY_FORM);
    window.scrollTo({ top: 0 });
  };

  return (
    <>
      <PageHeader
        title={result ? "Analysis Result" : "Analyze Offer"}
        subtitle={
          result
            ? "Here is what ScamSense found in the job offer."
            : "Paste a job offer or recruitment message to check it for common scam warning signs."
        }
      />

      {result ? (
        <AnalysisResult
          result={result}
          text={submittedText}
          headingRef={resultHeadingRef}
          onAnalyzeAnother={handleAnalyzeAnother}
        />
      ) : (
        <AnalyzeForm
          form={form}
          fieldError={fieldError}
          senderErrors={senderErrors}
          submitError={submitError}
          isLoading={isLoading}
          descriptionRef={descriptionRef}
          onChange={handleChange}
          onSubmit={handleSubmit}
          onClear={handleClear}
          onLoadSample={handleLoadSample}
        />
      )}
    </>
  );
}

/* ---------------------------------- Form ---------------------------------- */

function AnalyzeForm({
  form,
  fieldError,
  senderErrors,
  submitError,
  isLoading,
  descriptionRef,
  onChange,
  onSubmit,
  onClear,
  onLoadSample,
}) {
  const length = form.jobDescription.length;
  const counterClass =
    length >= MAX_DESCRIPTION
      ? "text-red-700 font-semibold"
      : length >= MAX_DESCRIPTION * 0.9
        ? "text-amber-700 font-medium"
        : "text-slate-500";

  return (
    <Card>
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        {submitError && <ErrorMessage title="Analysis failed" message={submitError} />}

        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            id="companyName"
            label="Company name"
            value={form.companyName}
            onChange={onChange}
            placeholder="e.g. Acme Technologies"
            disabled={isLoading}
          />
          <TextField
            id="jobTitle"
            label="Job title"
            value={form.jobTitle}
            onChange={onChange}
            placeholder="e.g. Software Developer Intern"
            disabled={isLoading}
          />
          <TextField
            id="recruiterEmail"
            label="Recruiter email"
            value={form.recruiterEmail}
            onChange={onChange}
            placeholder="e.g. priya@acme.com"
            disabled={isLoading}
            type="email"
            inputMode="email"
            maxLength={254}
            error={senderErrors.recruiterEmail}
            hint="Compared with the website domain. Not stored."
          />
          <TextField
            id="companyWebsite"
            label="Company website"
            value={form.companyWebsite}
            onChange={onChange}
            placeholder="e.g. https://acme.com"
            disabled={isLoading}
            inputMode="url"
            error={senderErrors.companyWebsite}
            hint="Checked offline only; it is never opened. Not stored."
          />
        </div>

        <div>
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor="jobDescription" className="text-sm font-medium text-slate-800">
              Job description <span className="text-red-600">*</span>
              <span className="sr-only"> (required)</span>
            </label>
            <span id="description-counter" className={`text-xs tabular-nums ${counterClass}`}>
              {length.toLocaleString()} / {MAX_DESCRIPTION.toLocaleString()}
            </span>
          </div>
          <textarea
            ref={descriptionRef}
            id="jobDescription"
            name="jobDescription"
            value={form.jobDescription}
            onChange={onChange}
            maxLength={MAX_DESCRIPTION}
            rows={12}
            required
            disabled={isLoading}
            aria-invalid={Boolean(fieldError)}
            aria-describedby={`description-counter${fieldError ? " description-error" : ""}`}
            placeholder="Paste the full recruitment message, email or job post here…"
            className={`mt-1.5 block w-full resize-y rounded-lg border bg-white px-3.5 py-3 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 disabled:bg-slate-50 ${
              fieldError
                ? "border-red-400 focus:border-red-500 focus:ring-red-200"
                : "border-slate-300 focus:border-primary focus:ring-indigo-200"
            }`}
          />
          {fieldError && (
            <p id="description-error" className="mt-1.5 flex items-center gap-1.5 text-sm text-red-700">
              <TriangleAlert className="h-4 w-4" aria-hidden="true" />
              {fieldError}
            </p>
          )}
        </div>

        <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button variant="secondary" onClick={onLoadSample} disabled={isLoading}>
              <FileText className="h-4 w-4" aria-hidden="true" />
              Load Sample Offer
            </Button>
            <Button variant="ghost" onClick={onClear} disabled={isLoading}>
              <Eraser className="h-4 w-4" aria-hidden="true" />
              Clear
            </Button>
          </div>

          <Button type="submit" disabled={isLoading} aria-busy={isLoading}>
            {isLoading ? (
              <LoadingSpinner size="sm" />
            ) : (
              <ScanSearch className="h-5 w-5" aria-hidden="true" />
            )}
            {isLoading ? "Analyzing…" : "Analyze Offer"}
          </Button>
        </div>
      </form>
    </Card>
  );
}

function TextField({
  id,
  label,
  value,
  onChange,
  placeholder,
  disabled,
  type = "text",
  inputMode,
  maxLength = MAX_FIELD,
  error = "",
  hint = "",
}) {
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ");

  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium text-slate-800">
        {label} <span className="font-normal text-slate-500">(optional)</span>
      </label>
      <input
        id={id}
        name={id}
        type={type}
        inputMode={inputMode}
        value={value}
        onChange={onChange}
        maxLength={maxLength}
        placeholder={placeholder}
        disabled={disabled}
        autoComplete="off"
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy || undefined}
        className={`mt-1.5 block w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 disabled:bg-slate-50 ${
          error
            ? "border-red-400 focus:border-red-500 focus:ring-red-200"
            : "border-slate-300 focus:border-primary focus:ring-indigo-200"
        }`}
      />
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-xs text-slate-500">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 flex items-center gap-1.5 text-sm text-red-700">
          <TriangleAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  );
}

/* --------------------------------- Result --------------------------------- */

function AnalysisResult({ result, text, headingRef, onAnalyzeAnother }) {
  const warningCount = result.warnings.length;

  return (
    <div className="space-y-6">
      {/* Summary: gauge + one risk badge (the level is shown once) */}
      <Card>
        <div className="flex flex-col items-center gap-6 @2xl:flex-row">
          <RiskGauge score={result.riskScore} riskLevel={result.riskLevel} />

          <div className="min-w-0 flex-1 space-y-3 text-center @2xl:text-left">
            <h2
              ref={headingRef}
              tabIndex={-1}
              className="text-xl font-bold text-slate-900 outline-none sm:text-2xl"
            >
              Overall risk score: {result.riskScore} / 100
            </h2>
            <div className="flex flex-wrap justify-center gap-2 @2xl:justify-start">
              {result.riskLevel === "Low Risk" && result.transparency?.status === "Insufficient Information" ? (
                <strong className="rounded-lg bg-amber-50 px-3 py-1 text-amber-900">Verification required</strong>
              ) : <RiskBadge riskLevel={result.riskLevel} size="lg" />}
              {result.isSampleContent && <><SampleContentBadge /><strong>This message identifies itself as an example.</strong></>}
            </div>
            <p className="break-words text-sm text-slate-600">
              <span className="font-semibold text-slate-900">{warningCount}</span> warning{" "}
              {warningCount === 1 ? "sign" : "signs"} detected
              {result.companyName && (
                <>
                  {" "}in the submission labelled{" "}
                  <span className="font-semibold text-slate-900">{result.companyName}</span>
                </>
              )}
              {result.jobTitle && (
                <>
                  {" "}for <span className="font-semibold text-slate-900">{result.jobTitle}</span>
                </>
              )}
              .
            </p>
          </div>

          <Button onClick={onAnalyzeAnother} className="w-full @2xl:w-auto">
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Analyze Another Offer
          </Button>
        </div>
      </Card>

      {/* How the overall score was calculated */}
      <Card title="Analysis breakdown" icon={Calculator}>
        <ScoreBreakdown analysis={result} />
      </Card>

      {/* Recruitment Transparency Check: employer information completeness */}
      <Card title="Recruitment Transparency Check" icon={FileSearch}>
        <TransparencyCheck transparency={result.transparency} headingLevel={3} />
      </Card>

      {/* Offline email and URL observations */}
      <Card title="Email and URL observations" icon={AtSign}>
        <SenderObservations senderAnalysis={result.senderAnalysis} />
      </Card>

      {/* Submitted text with highlights */}
      <Card title="Submitted text" icon={Highlighter}>
        {warningCount > 0 && (
          <p className="mb-3 text-sm text-slate-600">
            <mark className="rounded-sm bg-amber-100 px-1 font-semibold text-slate-900 underline decoration-amber-600 decoration-2 underline-offset-4">
              Highlighted
            </mark>{" "}
            phrases triggered a warning. Hover over a highlight to see which rule it matched.
          </p>
        )}
        {/* tabIndex lets keyboard users scroll this box with the arrow keys */}
        <div
          tabIndex={0}
          role="region"
          aria-label="Submitted job description"
          className="max-h-[28rem] overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 p-4 sm:p-5"
        >
          <HighlightedText text={text} warnings={result.warnings} />
        </div>
      </Card>

      {/* Warnings */}
      <section aria-labelledby="warnings-heading">
        <h2 id="warnings-heading" className="mb-3 flex items-center gap-2 text-base font-semibold text-slate-900">
          <TriangleAlert className="h-5 w-5 text-amber-600" aria-hidden="true" />
          Warning signs ({warningCount})
        </h2>
        {warningCount === 0 ? (
          <Card>
            <div className="flex items-start gap-3 text-sm text-slate-700">
              <ShieldCheck className="h-6 w-6 shrink-0 text-green-600" aria-hidden="true" />
              <div>
                <p className="font-semibold text-slate-900">{NO_INDICATORS_TITLE}</p>
                <p>{NO_INDICATORS_TEXT}</p>
              </div>
            </div>
          </Card>
        ) : (
          <div className="grid gap-4 xl:grid-cols-2">
            {result.warnings.map((warning) => (
              <WarningCard key={warning.rule} warning={warning} />
            ))}
          </div>
        )}
      </section>

      {/* Recommendations */}
      <Card title="Safety recommendations" icon={ListChecks}>
        <RecommendationsList recommendations={result.recommendations} />
      </Card>

      <Disclaimer text={result.disclaimer} />

      <div className="flex justify-center">
        <Button onClick={onAnalyzeAnother}>
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Analyze Another Offer
        </Button>
      </div>
    </div>
  );
}

export default AnalyzePage;
