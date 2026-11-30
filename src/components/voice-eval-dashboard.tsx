import { useCallback, useEffect, useMemo, useState } from "react";
import { CheckCircle2, Play, RotateCcw, Search, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useDemoStore } from "@/lib/demo-store";
import { createInitialContext } from "@/lib/voice/action-router";
import {
  CONVERSATION_TEST_LIBRARY,
  EXTENDED_UTTERANCE_BANK,
  RESPONSE_TEMPLATES,
} from "@/lib/voice/conversation-library";
import { detectIntent, extractEntities } from "@/lib/voice/nlu";
import {
  evaluateCsvDataset,
  parseQuestionsCsv,
  type CsvQuestionRecord,
  type EvaluationSummary,
  type QuestionEvalResult,
} from "@/lib/voice/routeEvaluator";

export function VoiceEvalDashboard() {
  const { vehicles } = useDemoStore();
  const [records, setRecords] = useState<CsvQuestionRecord[]>([]);
  const [summary, setSummary] = useState<EvaluationSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [languageFilter, setLanguageFilter] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [showAllResults, setShowAllResults] = useState(false);
  const [librarySection, setLibrarySection] = useState<string>("All");

  const libraryResults = useMemo(() => {
    const baseCtx = createInitialContext();
    return CONVERSATION_TEST_LIBRARY.map((tc) => {
      const entities = extractEntities(tc.utterance);
      const intent = detectIntent(tc.utterance, entities, baseCtx);
      const intentOk = tc.expectedIntents.includes(intent);
      const fromOk = !tc.expectedEntities?.from || entities.from === tc.expectedEntities.from;
      const toOk = !tc.expectedEntities?.to || entities.to === tc.expectedEntities.to;
      const weightOk = tc.expectedEntities?.weightKg === undefined || entities.weightKg === tc.expectedEntities.weightKg;
      const passed = intentOk && fromOk && toOk && weightOk;
      return { tc, intent, entities, passed };
    });
  }, []);

  const librarySections = useMemo(
    () => Array.from(new Set(CONVERSATION_TEST_LIBRARY.map((c) => c.section))),
    [],
  );

  const filteredLibrary = useMemo(
    () =>
      librarySection === "All"
        ? libraryResults
        : libraryResults.filter((r) => r.tc.section === librarySection),
    [libraryResults, librarySection],
  );

  const runEvaluation = useCallback(
    (subset: CsvQuestionRecord[], totalCount?: number) => {
      const next = evaluateCsvDataset(subset, vehicles);
      if (totalCount !== undefined && totalCount !== next.totalQuestions) {
        setSummary({ ...next, totalQuestions: totalCount });
      } else {
        setSummary(next);
      }
    },
    [vehicles],
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetch("/data/capacitylink-1000-questions.csv")
      .then((res) => {
        if (!res.ok) throw new Error(`Failed to load CSV (${res.status})`);
        return res.text();
      })
      .then((csvText) => {
        if (cancelled) return;
        const parsed = parseQuestionsCsv(csvText);
        setRecords(parsed);
        const evaluated = evaluateCsvDataset(parsed, vehicles);
        setSummary(evaluated);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Failed to load evaluation dataset.");
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [vehicles]);

  const handleRetryFailed = () => {
    if (!summary) return;
    const failedRecords = summary.results.filter((r) => !r.passed).map((r) => r.record);
    if (failedRecords.length === 0) {
      runEvaluation(records);
      return;
    }
    const retried = evaluateCsvDataset(failedRecords, vehicles);
    const retriedMap = new Map<string, QuestionEvalResult>(
      retried.results.map((r) => [r.record.question_id, r]),
    );
    const mergedResults = summary.results.map((r) => retriedMap.get(r.record.question_id) ?? r);
    const mergedRecords = mergedResults.map((r) => r.record);
    setSummary(evaluateCsvDataset(mergedRecords, vehicles));
  };

  const filteredResults = useMemo(() => {
    if (!summary) return [];
    const q = searchQuery.trim().toLowerCase();
    return summary.results.filter((item) => {
      if (!showAllResults && item.passed) return false;
      if (languageFilter !== "All" && item.record.language !== languageFilter) return false;
      if (q) {
        const hay = `${item.record.question_id} ${item.record.question} ${item.record.origin} ${item.record.destination}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [summary, showAllResults, languageFilter, searchQuery]);

  const failedCount = summary?.failedTests ?? 0;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Badge variant="outline" className="mb-2">
            Internal Voice Assistant QA &amp; Route Intelligence
          </Badge>
          <h1 className="font-display text-2xl font-extrabold text-navy md:text-3xl">
            Multilingual 1,000-Question Evaluation Dashboard
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Evaluates real NLU route extraction, language detection, capacity validation, and availability matching
            against the live {vehicles.length}-vehicle demo dataset (never hardcodes CSV flags).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={loading || !summary}
            onClick={handleRetryFailed}
          >
            <RotateCcw size={15} className="mr-1.5" />
            Retry Failed Tests ({failedCount})
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={loading || records.length === 0}
            onClick={() => runEvaluation(records)}
          >
            <Play size={15} className="mr-1.5" />
            Re-run All {records.length || 1000} Tests
          </Button>
        </div>
      </div>

      {error ? (
        <Card className="border-destructive/40">
          <CardContent className="p-6 text-sm text-destructive">{error}</CardContent>
        </Card>
      ) : null}

      {loading || !summary ? (
        <Card>
          <CardContent className="p-6 text-sm text-muted-foreground">
            Running 1,000 multilingual route-availability tests against live vehicle listings...
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Total Questions</CardDescription>
                <CardTitle className="text-2xl font-extrabold text-navy">{summary.totalQuestions}</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                Questions tested: {summary.questionsTested}
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Passed Tests</CardDescription>
                <CardTitle className="flex items-center gap-2 text-2xl font-extrabold text-emerald-700">
                  <CheckCircle2 size={20} />
                  {summary.passedTests}
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                Pass rate: {((summary.passedTests / Math.max(1, summary.questionsTested)) * 100).toFixed(1)}%
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Failed Tests</CardDescription>
                <CardTitle className="flex items-center gap-2 text-2xl font-extrabold text-rose-700">
                  <XCircle size={20} />
                  {summary.failedTests}
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                {summary.failedTests === 0 ? "All routes & languages passing" : "Review failed items below"}
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Accuracy Breakdown</CardDescription>
                <CardTitle className="text-2xl font-extrabold text-navy">
                  {summary.availabilityDetectionAccuracy}%
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                Availability detection accuracy
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Accuracy Metrics</CardTitle>
              <CardDescription>Core NLU and real-data matching metrics across all {summary.questionsTested} questions</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2">
              {[
                { label: "Route Extraction Accuracy", value: summary.routeExtractionAccuracy },
                { label: "Language Recognition Accuracy", value: summary.languageRecognitionAccuracy },
                { label: "Capacity Validation Accuracy", value: summary.capacityValidationAccuracy },
                { label: "Availability Detection Accuracy", value: summary.availabilityDetectionAccuracy },
              ].map((metric) => (
                <div key={metric.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm font-medium">
                    <span>{metric.label}</span>
                    <span>{metric.value}%</span>
                  </div>
                  <Progress value={metric.value} />
                </div>
              ))}
            </CardContent>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Results Grouped by Language</CardTitle>
                <CardDescription>7-language coverage across English, Telugu, Hindi, Tamil, Kannada, Malayalam, Marathi</CardDescription>
              </CardHeader>
              <CardContent className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-border text-xs text-muted-foreground">
                      <th className="py-2 pr-3">Language</th>
                      <th className="py-2 pr-3">Total</th>
                      <th className="py-2 pr-3">Passed</th>
                      <th className="py-2 pr-3">Failed</th>
                      <th className="py-2 text-right">Accuracy</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.byLanguage.map((row) => (
                      <tr key={row.language} className="border-b border-border/60 last:border-0">
                        <td className="py-2 pr-3 font-medium">{row.language}</td>
                        <td className="py-2 pr-3">{row.total}</td>
                        <td className="py-2 pr-3 text-emerald-700">{row.passed}</td>
                        <td className="py-2 pr-3 text-rose-700">{row.failed}</td>
                        <td className="py-2 text-right font-semibold">{row.accuracy}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Results Grouped by Route</CardTitle>
                <CardDescription>
                  Forward &amp; reverse routes evaluated dynamically against the {vehicles.length}-vehicle dataset
                </CardDescription>
              </CardHeader>
              <CardContent className="max-h-80 overflow-y-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-border text-xs text-muted-foreground">
                      <th className="py-2 pr-3">Route</th>
                      <th className="py-2 pr-3">DB Status</th>
                      <th className="py-2 pr-3">Passed</th>
                      <th className="py-2 text-right">Failed</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.byRoute.map((row) => (
                      <tr key={row.route} className="border-b border-border/60 last:border-0">
                        <td className="py-2 pr-3 font-medium">{row.route}</td>
                        <td className="py-2 pr-3">
                          <Badge variant={row.expectedAvailable ? "default" : "secondary"}>
                            {row.expectedAvailable ? "Available" : "Unavailable"}
                          </Badge>
                        </td>
                        <td className="py-2 pr-3 text-emerald-700">
                          {row.passed}/{row.total}
                        </td>
                        <td className="py-2 text-right text-rose-700">{row.failed}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-lg">
                    {showAllResults ? "All Test Results" : "Failed-Question Review"}
                  </CardTitle>
                  <CardDescription>
                    {summary.failedTests === 0 && !showAllResults
                      ? "0 failed questions! Toggle 'Show All' to inspect individual responses."
                      : `Showing ${Math.min(filteredResults.length, 50)} of ${filteredResults.length} matching records`}
                  </CardDescription>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search size={14} className="absolute top-2.5 left-2.5 text-muted-foreground" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Filter ID, route, text..."
                      className="h-9 rounded-md border border-border bg-background pr-3 pl-8 text-xs"
                    />
                  </div>
                  <select
                    aria-label="Filter by language"
                    value={languageFilter}
                    onChange={(e) => setLanguageFilter(e.target.value)}
                    className="h-9 rounded-md border border-border bg-background px-2.5 text-xs"
                  >
                    <option value="All">All Languages</option>
                    {summary.byLanguage.map((lang) => (
                      <option key={lang.language} value={lang.language}>
                        {lang.language}
                      </option>
                    ))}
                  </select>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShowAllResults((prev) => !prev)}
                  >
                    {showAllResults ? "Show Failed Only" : "Show All Results"}
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {filteredResults.length === 0 ? (
                <p className="rounded-md border border-border/70 bg-muted/30 p-4 text-sm text-muted-foreground">
                  {summary.failedTests === 0
                    ? "All 1,000 multilingual route-availability tests passed with 0 failures."
                    : "No records match the current filter."}
                </p>
              ) : (
                filteredResults.slice(0, 50).map((item) => (
                  <div
                    key={item.record.question_id}
                    className="rounded-md border border-border p-3 text-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline">{item.record.question_id}</Badge>
                        <Badge variant="secondary">{item.record.language}</Badge>
                        <span className="text-xs font-medium text-muted-foreground">
                          {item.record.origin} → {item.record.destination}
                          {item.record.requestedWeightKg ? ` · ${item.record.requestedWeightKg} kg` : ""}
                        </span>
                      </div>
                      <Badge variant={item.passed ? "default" : "destructive"}>
                        {item.passed ? "PASS" : "FAIL"}
                      </Badge>
                    </div>
                    <p className="mt-2 font-medium text-navy">{item.record.question}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Assistant reply: {item.replyText}
                    </p>
                    {item.matchedVehicleIds.length > 0 ? (
                      <p className="mt-1 text-xs text-emerald-700">
                        Matched DEMO vehicles: {item.matchedVehicleIds.join(", ")}
                      </p>
                    ) : null}
                    {item.failureReasons.length > 0 ? (
                      <ul className="mt-1.5 list-disc pl-5 text-xs text-rose-700">
                        {item.failureReasons.map((reason) => (
                          <li key={reason}>{reason}</li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-lg">
                    Conversation &amp; Response Test Library ({libraryResults.filter((r) => r.passed).length}/
                    {libraryResults.length} Passing)
                  </CardTitle>
                  <CardDescription>
                    Structured test cases (Sections A–K), extended natural utterances (Section L), and response templates (Section M).
                  </CardDescription>
                </div>
                <select
                  aria-label="Filter library section"
                  value={librarySection}
                  onChange={(e) => setLibrarySection(e.target.value)}
                  className="h-9 rounded-md border border-border bg-background px-2.5 text-xs"
                >
                  <option value="All">All Sections</option>
                  {librarySections.map((sec) => (
                    <option key={sec} value={sec}>
                      {sec}
                    </option>
                  ))}
                </select>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="max-h-96 space-y-2.5 overflow-y-auto pr-1">
                {filteredLibrary.map(({ tc, intent, passed }) => (
                  <div key={tc.id} className="rounded-md border border-border p-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline">{tc.id}</Badge>
                        <Badge variant="secondary">{tc.section}</Badge>
                        <span className="font-mono text-muted-foreground">Detected: {intent}</span>
                      </div>
                      <Badge variant={passed ? "default" : "destructive"}>{passed ? "PASS" : "FAIL"}</Badge>
                    </div>
                    <p className="mt-1.5 font-semibold text-navy">User: &ldquo;{tc.utterance}&rdquo;</p>
                    <p className="mt-1 text-muted-foreground">Expected reply: {tc.expectedAssistantReply}</p>
                    <p className="mt-0.5 text-muted-foreground">
                      UI/backend: {tc.expectedUiBackendResult} · Note: {tc.implementationNote}
                    </p>
                  </div>
                ))}
              </div>

              <div className="grid gap-4 border-t border-border pt-4 lg:grid-cols-2">
                <div>
                  <h4 className="mb-2 text-xs font-bold uppercase text-muted-foreground">
                    Section L — Extended Natural-Utterance Question Bank
                  </h4>
                  <div className="max-h-56 space-y-2 overflow-y-auto text-xs">
                    {Object.entries(EXTENDED_UTTERANCE_BANK).map(([group, items]) => (
                      <div key={group} className="rounded border border-border/70 p-2.5">
                        <p className="font-bold text-navy">{group} ({items.length})</p>
                        <p className="mt-1 text-muted-foreground">{items.join(" · ")}</p>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <h4 className="mb-2 text-xs font-bold uppercase text-muted-foreground">
                    Section M — Grounded Response Templates
                  </h4>
                  <div className="max-h-56 space-y-2 overflow-y-auto text-xs">
                    {RESPONSE_TEMPLATES.map((tpl) => (
                      <div key={tpl.scenario} className="rounded border border-border/70 p-2.5">
                        <p className="font-bold text-navy">{tpl.scenario}</p>
                        <p className="mt-0.5 text-foreground/80">{tpl.spokenTemplate}</p>
                        <p className="mt-0.5 text-muted-foreground">{tpl.uiBackendResult}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
