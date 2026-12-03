import * as React from "react";
import { Check, AlertTriangle, ArrowLeft, Info, FlaskConical, ChevronRight } from "lucide-react";
import { Badge, BadgeVariant } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { WorkspaceData, meetsCriterion } from "@/lib/api/dummy/lab-testing";
import { TreatmentTimeline } from "@/components/farmer/TreatmentTimeline";
import { useRouter } from "next/navigation";

// OPEN QUESTION: Do these microbiological safety fields (plateCount, coliform, pathogen) map directly to the `lab_assay` / `mrl.lab_result_ppm` fields mentioned in docs/api-contract.md Section 5? The API contract focuses heavily on antimicrobial MRLs, which conceptually align more with "Test 03: Antimicrobial Residue" rather than this microbiological safety test. If these results need to be persisted to the blockchain/central DB, we might need to expand the `lab_assay` schema to include pathogen flags and CFU limits.

interface FormViewProps {
  data: WorkspaceData;
  onNext: (payload: any) => void;
  onBack: () => void;
}

export function WorkspaceFormView({ data, onNext, onBack }: FormViewProps) {
  const [showContext, setShowContext] = React.useState(false);
  const activeTest =
    data.assessments.find((a) => a.state === "active") ||
    data.assessments.find((a) => a.state === "pending") ||
    data.assessments[0];
  const completedCount = data.assessments.filter((a) => a.state === "done").length;
  const totalTests = data.assessments.length || 3;
  const testNumber = String(activeTest?.num ?? completedCount + 1).padStart(2, "0");
  const testTitle = activeTest?.label
    ? (activeTest.label.toLowerCase().includes("residue") ? "Antimicrobial Residue (MRL)" : activeTest.label)
    : "Laboratory Test";

  // Form State
  const [mrlValue, setMrlValue] = React.useState("");
  const criterion = activeTest?.criterion;
  // Unit follows the active test unless the technician picks another one for it.
  const [unitChoice, setUnitChoice] = React.useState<{ testId?: string; unit: string } | null>(null);
  const unit = unitChoice && unitChoice.testId === activeTest?.id ? unitChoice.unit : (criterion?.unit ?? "ppm");
  const setUnit = (next: string) => setUnitChoice({ testId: activeTest?.id, unit: next });
  const [notes, setNotes] = React.useState("");
  const [draftSaved, setDraftSaved] = React.useState(false);
  const [testMethod, setTestMethod] = React.useState("HPLC");

  const handleComplete = () => {
    if (!activeTest) return;
    onNext({
      test_id: activeTest.id,
      test_name: activeTest.label || testTitle,
      criterion,
      mrlValue,
      unit,
      notes
    });
  };

  const handleSaveDraft = () => {
    setDraftSaved(true);
    setTimeout(() => setDraftSaved(false), 3000);
  };

  const timelineSteps = data.assessments.map(a => ({
    label: a.label,
    status: (a.state === "done" ? "complete" : a.state === "active" ? "current" : "upcoming") as "complete" | "current" | "upcoming"
  }));

  return (
    <div className="flex flex-col h-full bg-[var(--color-bg)]">
      {/* Header */}
      <header className="bg-[var(--color-surface)] border-b border-[var(--color-border)] px-4 md:px-8 py-4 shrink-0 shadow-sm sticky top-0 z-20">
        <div className="flex items-center justify-between mb-3">
          <button onClick={onBack} className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors">
            <ArrowLeft size={14} />
            Testing Queue
          </button>
          <button onClick={() => setShowContext(!showContext)} className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--color-primary)] transition-colors">
            <Info size={14} />
            Sample Details
          </button>
        </div>
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[10px] font-bold tracking-widest text-[var(--color-text-muted)] uppercase mb-1">Laboratory Testing</p>
            <h1 className="font-display text-2xl font-semibold text-[var(--color-text)] leading-tight">{data.dispatchId}</h1>
            <p className="text-sm text-[var(--color-text-muted)] mt-1">{data.product} · <span className="text-[var(--color-primary)] font-semibold">{data.sampleId}</span></p>
          </div>
          <Badge variant="amber" className="mt-1">READY FOR TESTING</Badge>
        </div>
      </header>

      {/* Context Panel (Mobile Collapsible, Desktop Sticky Right if we wanted, but doing collapsible for both for consistency with spec) */}
      {showContext && (
        <div className="bg-slate-50 border-b border-[var(--color-border)] px-4 md:px-8 py-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
            {[
              { l: "Dispatch", v: data.dispatchId, primary: true },
              { l: "Sample", v: data.sampleId, primary: true },
              { l: "Product", v: data.product },
              { l: "Source", v: data.source },
              { l: "Linked Animal", v: data.sourceSub },
              { l: "Condition", v: data.condition },
              { l: "Received Temp", v: data.temperature },
              { l: "Risk Level", v: data.riskLevel, isBadge: true },
            ].map(({ l, v, primary, isBadge }) => (
              <div key={l}>
                <p className="text-[10px] font-bold tracking-wider text-[var(--color-text-muted)] uppercase mb-1">{l}</p>
                {isBadge ? (
                  <Badge variant="amber">{v}</Badge>
                ) : (
                  <p className={`text-sm font-semibold ${primary ? "text-[var(--color-primary)]" : "text-[var(--color-text)]"}`}>{v}</p>
                )}
              </div>
            ))}
          </div>
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
            <p className="text-xs font-bold text-amber-800 mb-1">Antimicrobial Context</p>
            <p className="text-sm font-medium text-amber-900 mb-1">{data.antimicrobialContext}</p>
            <p className="text-xs text-amber-700">{data.antimicrobialStatus}</p>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto px-4 md:px-8 py-6 pb-32 max-w-3xl mx-auto w-full space-y-6">
        
        {/* Progress */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-[var(--color-text)]">Required Assessments</h2>
            <p className="text-xs font-bold text-[var(--color-primary)]">{completedCount} of {totalTests} Complete</p>
          </div>
          <div className="overflow-x-auto hide-scrollbar pb-2">
            <div className="min-w-[400px]">
              <TreatmentTimeline steps={timelineSteps} />
            </div>
          </div>
        </Card>

        {draftSaved && (
          <div className="animate-in fade-in slide-in-from-top-2 flex items-center gap-2 px-4 py-3 bg-[var(--status-good-bg)] border border-[var(--status-good-border)] rounded-xl">
            <Check size={16} className="text-[var(--status-good-text)]" />
            <p className="text-sm font-semibold text-[var(--status-good-text)]">Draft saved · <span className="font-normal opacity-80">Just now</span></p>
          </div>
        )}

        {/* Active Test Card */}
        <Card className="overflow-hidden border-l-4 border-l-[var(--color-primary)]">
          <div className="p-5 border-b border-[var(--color-border)] flex items-start justify-between bg-[var(--color-surface)]">
            <div>
              <p className="text-[10px] font-bold tracking-widest text-[var(--color-text-muted)] uppercase mb-1">TEST {testNumber} OF {String(totalTests).padStart(2, "0")}</p>
              <h2 className="font-display text-2xl font-semibold text-[var(--color-text)]">{testTitle}</h2>
              <p className="text-sm text-[var(--color-text-muted)] mt-1">Record the laboratory findings for this sample.</p>
            </div>
            <Badge variant="amber">IN PROGRESS</Badge>
          </div>

          <div className="p-5 space-y-6 bg-[var(--color-bg)]">
            
            {/* Antimicrobial MRL */}
            <div>
              <label className="block text-[10px] font-bold tracking-wider text-[var(--color-text-muted)] uppercase mb-1">
                {criterion ? criterion.parameter : "Measured Result / Value"}
              </label>
              {criterion && (
                <p className="text-xs text-[var(--color-text-muted)] mb-3">Acceptance limit: {criterion.limitLabel}</p>
              )}
              <div className="flex max-w-sm gap-2">
                <Input 
                  type="number" 
                  step="0.01"
                  value={mrlValue} 
                  onChange={(e) => setMrlValue(e.target.value)}
                  placeholder="0.00" 
                  className="text-lg font-mono bg-white flex-1" 
                />
                <select 
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="px-3 border border-[var(--color-border)] rounded-md bg-[var(--color-surface)] text-sm font-semibold text-[var(--color-text-muted)] focus:outline-none"
                >
                  {criterion && !["ppm", "%", "cfu/ml"].includes(criterion.unit) && (
                    <option value={criterion.unit}>{criterion.unit}</option>
                  )}
                  <option value="ppm">ppm</option>
                  <option value="%">%</option>
                  <option value="cfu/ml">cfu/ml</option>
                  <option value="cfu/g">cfu/g</option>
                  <option value="unit">unit</option>
                </select>
              </div>
            </div>

            <div className="h-px bg-[var(--color-border)]" />

            {/* Test Method */}
            <div>
              <div className="flex items-baseline justify-between mb-3">
                <label className="text-sm font-bold text-[var(--color-text)]">Testing Method</label>
              </div>
              <div className="flex bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg p-1">
                {["LC-MS/MS", "ELISA", "Rapid Test"].map(opt => (
                  <button
                    key={opt}
                    onClick={() => setTestMethod(opt)}
                    className={`flex-1 py-2 text-sm font-semibold rounded-md transition-colors ${
                      testMethod === opt 
                        ? "bg-[var(--color-bg)] text-[var(--color-text)] shadow-sm border border-[var(--color-border)]" 
                        : "text-[var(--color-text-muted)]"
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-px bg-[var(--color-border)]" />

            {/* Notes */}
            <div>
              <label className="block text-sm font-bold text-[var(--color-text)] mb-2">
                Laboratory Notes <span className="font-normal text-[var(--color-text-muted)]">(optional)</span>
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add observations or testing notes..."
                rows={3}
                className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl px-4 py-3 text-sm text-[var(--color-text)] focus:outline-none focus:border-[var(--color-primary)] focus:ring-1 focus:ring-[var(--color-primary)] resize-none placeholder:text-[var(--color-text-muted)]"
              />
            </div>

          </div>
        </Card>
      </div>

      {/* Bottom Actions */}
      <div className="fixed bottom-16 left-0 right-0 bg-[var(--color-surface)] border-t border-[var(--color-border)] p-4 flex gap-3 z-30 pb-safe md:relative md:bottom-auto shadow-[0_-4px_10px_rgb(0,0,0,0.05)] md:shadow-none">
        <Button variant="outline" className="px-6" onClick={handleSaveDraft}>Save Draft</Button>
        <Button className="flex-1" onClick={handleComplete} disabled={!activeTest}>Complete Test &rarr;</Button>
      </div>
    </div>
  );
}

// Result Badge helper
function ResultBadge({ ok }: { ok: boolean }) {
  if (ok) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--status-good-text)]">
        <span className="w-4 h-4 rounded-full bg-[var(--status-good-bg)] flex items-center justify-center">
          <Check size={10} strokeWidth={4} />
        </span>
        Within Range
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700">
      <span className="w-4 h-4 rounded-full bg-amber-100 flex items-center justify-center">
        <AlertTriangle size={10} strokeWidth={3} />
      </span>
      Requires Review
    </span>
  );
}

// ----------------------------------------------------------------------
// REVIEW VIEW
// ----------------------------------------------------------------------

export function WorkspaceReviewView({ payload, activeTest, onBack, onConfirm }: { payload: any, activeTest: any, onBack: () => void, onConfirm: () => void }) {
  const { mrlValue, unit, notes, test_name, criterion } = payload;
  const isCompliant = mrlValue !== "" && meetsCriterion(criterion, Number(mrlValue));

  return (
    <div className="flex flex-col h-full bg-[var(--color-bg)]">
      <header className="bg-[var(--color-surface)] border-b border-[var(--color-border)] px-4 md:px-8 py-4 shrink-0 shadow-sm sticky top-0 z-20">
        <button onClick={onBack} className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors">
          <ArrowLeft size={14} />
          Continue Editing
        </button>
      </header>
      
      <div className="flex-1 overflow-y-auto px-4 md:px-8 py-6 pb-32 max-w-2xl mx-auto w-full space-y-6">
        <div>
          <p className="text-[10px] font-bold tracking-widest text-[var(--color-text-muted)] uppercase mb-1">Review</p>
          <h2 className="font-display text-3xl font-semibold text-[var(--color-text)] mb-2">{test_name} Results</h2>
          <p className="text-sm text-[var(--color-text-muted)]">Confirm findings before marking this test complete.</p>
        </div>

        <Card className="divide-y divide-[var(--color-border)] p-0 overflow-hidden">
          <div className="p-4 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[var(--color-text-muted)] mb-1">Recorded Value</p>
              <p className="text-sm font-bold text-[var(--color-text)]">{mrlValue ? `${mrlValue} ${unit}` : "—"}</p>
              {criterion && (
                <p className="text-xs text-[var(--color-text-muted)] mt-1">{criterion.parameter} · limit {criterion.limitLabel}</p>
              )}
            </div>
            <ResultBadge ok={isCompliant} />
          </div>
          {notes && (
            <div className="p-4">
              <p className="text-xs font-semibold text-[var(--color-text-muted)] mb-2">Laboratory Notes</p>
              <p className="text-sm text-[var(--color-text)] leading-relaxed">{notes}</p>
            </div>
          )}
        </Card>

        <div className={`border rounded-xl px-5 py-4 flex items-center justify-between ${isCompliant ? 'bg-[var(--status-good-bg)] border-[var(--status-good-border)]' : 'bg-amber-50 border-amber-200'}`}>
          <p className={`text-sm font-bold ${isCompliant ? 'text-[var(--status-good-text)]' : 'text-amber-800'}`}>Overall Test Assessment</p>
          <Badge variant={isCompliant ? 'good' : 'amber'}>{isCompliant ? 'COMPLIANT' : 'REVIEW REQUIRED'}</Badge>
        </div>
      </div>

      <div className="fixed bottom-16 left-0 right-0 bg-[var(--color-surface)] border-t border-[var(--color-border)] p-4 flex gap-3 z-30 pb-safe md:relative md:bottom-auto shadow-[0_-4px_10px_rgb(0,0,0,0.05)] md:shadow-none">
        <Button variant="outline" className="px-6" onClick={onBack}>Edit</Button>
        <Button className="flex-1" onClick={onConfirm}>Confirm & Complete &rarr;</Button>
      </div>
    </div>
  );
}

// ----------------------------------------------------------------------
// NEXT VIEW
// ----------------------------------------------------------------------

export function WorkspaceNextView({ data, onFinalize }: { data: WorkspaceData, onFinalize?: () => void }) {
  const router = useRouter();
  
  const timelineSteps = data.assessments.map(a => ({
    label: a.label,
    status: (a.state === "done" ? "complete" : a.state === "active" ? "current" : "upcoming") as "complete" | "current" | "upcoming"
  }));
  const completedCount = data.assessments.filter(a => a.state === "done").length;
  const allComplete = data.assessments.length > 0 && completedCount === data.assessments.length;

  return (
    <div className="flex flex-col h-full bg-[var(--color-bg)]">
      <header className="bg-[var(--color-surface)] border-b border-[var(--color-border)] px-4 md:px-8 py-4 shrink-0 shadow-sm sticky top-0 z-20">
        <button onClick={() => router.push("/lab/testing-queue")} className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors">
          <ArrowLeft size={14} />
          Back to Testing Queue
        </button>
      </header>

      <div className="flex-1 overflow-y-auto px-4 md:px-8 py-6 pb-32 max-w-2xl mx-auto w-full space-y-6">
        
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-[var(--color-text)]">Required Assessments</h2>
            <p className="text-xs font-bold text-[var(--color-primary)]">{completedCount} of {data.assessments.length} Complete</p>
          </div>
          <div className="overflow-x-auto hide-scrollbar pb-2">
            <div className="min-w-[400px]">
              <TreatmentTimeline steps={timelineSteps} />
            </div>
          </div>
        </Card>

        {allComplete ? (
          <div className="bg-[var(--status-good-bg)] border border-[var(--status-good-border)] rounded-xl px-5 py-4 flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-[var(--status-good-text)] flex items-center justify-center shrink-0 mt-0.5">
              <Check size={16} strokeWidth={3} className="text-white" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[var(--status-good-text)] mb-1">Testing Complete</h3>
              <p className="text-xs font-medium text-[var(--status-good-text)] opacity-90">All findings recorded and marked compliant.</p>
            </div>
          </div>
        ) : (
          <div className="bg-amber-50 border border-amber-200 rounded-xl px-5 py-4 flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-amber-600 flex items-center justify-center shrink-0 mt-0.5">
              <span className="text-white text-sm font-bold">{completedCount + 1}</span>
            </div>
            <div>
              <h3 className="text-sm font-bold text-amber-800 mb-1">Testing In Progress</h3>
              <p className="text-xs font-medium text-amber-800 opacity-90">Proceed to the next required test.</p>
            </div>
          </div>
        )}

        {allComplete && (
          <div>
            <p className="text-[10px] font-bold tracking-widest text-[var(--color-text-muted)] uppercase mb-3 px-1">Recorded Results</p>
            <div className="space-y-3">
              {data.assessments.map(a => (
                <Card key={a.id} className="p-4 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-[var(--color-text)]">{a.label}</p>
                    <p className="text-xs text-[var(--color-text-muted)] mt-1">Result: {a.result || "N/A"}</p>
                  </div>
                  <Badge variant={a.ok ? "good" : "amber"}>{a.ok ? "COMPLIANT" : "FAILED"}</Badge>
                </Card>
              ))}
            </div>
          </div>
        )}

        {allComplete && (
          <div className="mt-8">
            <Button className="w-full" onClick={() => onFinalize && onFinalize()}>
              Review Final Assessment &rarr;
            </Button>
          </div>
        )}
      </div>

      <div className="fixed bottom-16 left-0 right-0 bg-[var(--color-surface)] border-t border-[var(--color-border)] p-4 flex gap-3 z-30 pb-safe md:relative md:bottom-auto shadow-[0_-4px_10px_rgb(0,0,0,0.05)] md:shadow-none">
        <Button variant="outline" className="px-6" onClick={() => router.push("/lab/testing-queue")}>Queue</Button>
      </div>
    </div>
  );
}
