import { useState } from "react";
import type { KeyboardEvent } from "react";
import Editor from "@monaco-editor/react";
import { submitAnswer } from "../api";
import { t, useLocale } from "../i18n";
import type { Exercise, SubmitResult } from "../types";
import { MarkdownView } from "./MarkdownView";

type Props = {
  exercise: Exercise;
  index: number;
  onSolved: (exerciseId: string) => void;
};

export function ExerciseCard({ exercise, index, onSolved }: Props) {
  const { locale } = useLocale();
  return (
    <article className="card shadow-sm" id={exercise.id}>
      <header className="card-header bg-white d-flex justify-content-between align-items-center">
        <span className="fw-semibold">{t(locale, "task", { n: index })}</span>
        {exercise.solved && <span className="badge text-bg-success">{t(locale, "solvedBadge")}</span>}
      </header>
      <div className="card-body">
        <MarkdownView text={exercise.prompt} />
        {exercise.type === "CHOICE" && <ChoiceTask exercise={exercise} onSolved={onSolved} />}
        {exercise.type === "PREDICT" && <PredictTask exercise={exercise} onSolved={onSolved} />}
        {exercise.type === "FILL" && <FillTask exercise={exercise} onSolved={onSolved} />}
        {exercise.type === "CODE" && <CodeTask exercise={exercise} onSolved={onSolved} />}
      </div>
    </article>
  );
}

function ChoiceTask({ exercise, onSolved }: Omit<Props, "index">) {
  const { locale } = useLocale();
  const [choiceId, setChoiceId] = useState("");
  const feedback = useFeedback(exercise, onSolved);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void feedback.send({ choiceId });
      }}
    >
      <fieldset className="list-group mt-3">
        <legend className="visually-hidden">{t(locale, "choices")}</legend>
        {exercise.choices?.map((choice) => (
          <label
            key={choice.id}
            className={`list-group-item list-group-item-action d-flex align-items-start gap-2 ${
              choiceId === choice.id ? "list-group-item-primary" : ""
            }`}
          >
            <input
              className="form-check-input mt-1"
              type="radio"
              name={exercise.id}
              value={choice.id}
              checked={choiceId === choice.id}
              onChange={() => setChoiceId(choice.id)}
            />
            {looksLikeCode(choice.text) ? <code>{choice.text}</code> : <span>{choice.text}</span>}
          </label>
        ))}
      </fieldset>
      <Actions busy={feedback.busy} disabled={!choiceId} label={t(locale, "check")} />
      <Feedback state={feedback} />
    </form>
  );
}

function PredictTask({ exercise, onSolved }: Omit<Props, "index">) {
  const { locale } = useLocale();
  const [text, setText] = useState("");
  const feedback = useFeedback(exercise, onSolved);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void feedback.send({ text });
      }}
    >
      {exercise.code && <pre className="snippet mt-3 mb-3">{exercise.code.replace(/\n$/, "")}</pre>}
      <label className="form-label w-100">
        <span className="d-block mb-1 text-secondary">{t(locale, "programOutput")}</span>
        <textarea
          className="form-control font-monospace"
          value={text}
          rows={3}
          spellCheck={false}
          placeholder={t(locale, "outputPlaceholder")}
          onChange={(event) => setText(event.target.value)}
        />
      </label>
      <Actions busy={feedback.busy} disabled={text.trim() === ""} label={t(locale, "check")} />
      <Feedback state={feedback} />
    </form>
  );
}

function FillTask({ exercise, onSolved }: Omit<Props, "index">) {
  const { locale } = useLocale();
  const parts = (exercise.template ?? "").split("___");
  const [blanks, setBlanks] = useState<string[]>(() => parts.slice(1).map(() => ""));
  const feedback = useFeedback(exercise, onSolved);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void feedback.send({ blanks });
      }}
    >
      <pre className="snippet fill mt-3">
        {parts.map((part, index) => (
          <span key={`${exercise.id}-${index}`}>
            {part}
            {index < parts.length - 1 && (
              <input
                className="blank"
                aria-label={t(locale, "blank", { n: index + 1 })}
                value={blanks[index] ?? ""}
                spellCheck={false}
                onChange={(event) => {
                  const next = [...blanks];
                  next[index] = event.target.value;
                  setBlanks(next);
                }}
              />
            )}
          </span>
        ))}
      </pre>
      <Actions busy={feedback.busy} disabled={blanks.some((blank) => blank.trim() === "")} label={t(locale, "check")} />
      <Feedback state={feedback} />
    </form>
  );
}

function CodeTask({ exercise, onSolved }: Omit<Props, "index">) {
  const { locale } = useLocale();
  const [code, setCode] = useState(exercise.starter ?? "");
  const feedback = useFeedback(exercise, onSolved);

  function onKeyDown(event: KeyboardEvent) {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      void feedback.send({ code });
    }
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void feedback.send({ code });
      }}
      onKeyDown={onKeyDown}
    >
      <div className="d-flex justify-content-between align-items-center gap-2 mt-3 mb-2">
        <span className="badge text-bg-light border font-monospace">{exercise.fileName}</span>
        <button type="button" className="btn btn-link btn-sm" onClick={() => setCode(exercise.starter ?? "")}>
          {t(locale, "restoreStarter")}
        </button>
      </div>
      <div className="editor">
        <Editor
          height="400px"
          defaultLanguage="java"
          theme="vs-dark"
          value={code}
          onChange={(value) => setCode(value ?? "")}
          onMount={(editor, monaco) => {
            editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
              void feedback.send({ code: editor.getValue() });
            });
          }}
          options={{
            fontSize: 18,
            minimap: { enabled: false },
            scrollBeyondLastLine: false,
            tabSize: 4,
            fontFamily: "JetBrains Mono, ui-monospace, monospace",
            padding: { top: 12, bottom: 12 },
          }}
        />
      </div>
      <p className="form-text">{t(locale, "codeHint")}</p>
      <Actions
        busy={feedback.busy}
        disabled={code.trim() === ""}
        label={feedback.busy ? t(locale, "checking") : t(locale, "checkCode")}
      />
      <Feedback state={feedback} />
    </form>
  );
}

function useFeedback(exercise: Exercise, onSolved: (exerciseId: string) => void) {
  const { locale } = useLocale();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SubmitResult | null>(null);

  async function send(answer: unknown) {
    setBusy(true);
    setError(null);
    try {
      const next = await submitAnswer(exercise.id, answer, locale);
      setResult(next);
      if (next.solved) {
        onSolved(exercise.id);
      }
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : t(locale, "checkFailed"));
    } finally {
      setBusy(false);
    }
  }

  const explanation = result?.explanation ?? exercise.explanation;
  return { busy, error, result, explanation, send };
}

function Actions({ busy, disabled, label }: { busy: boolean; disabled: boolean; label: string }) {
  return (
    <div className="mt-3">
      <button className="btn btn-primary" type="submit" disabled={busy || disabled}>
        {busy && <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true" />}
        {label}
      </button>
    </div>
  );
}

function Feedback({
  state,
}: {
  state: { error: string | null; result: SubmitResult | null; explanation?: string };
}) {
  const { locale } = useLocale();
  if (state.error) {
    return (
      <div className="alert alert-danger mt-3 mb-0" role="alert">
        {state.error}
      </div>
    );
  }
  if (!state.result) {
    return state.explanation ? <Explanation text={state.explanation} /> : null;
  }
  return (
    <div className={`alert ${state.result.correct ? "alert-success" : "alert-danger"} mt-3 mb-0`} role="status">
      <h3 className="alert-heading h6 mb-1">{state.result.correct ? t(locale, "correct") : t(locale, "notYet")}</h3>
      <p className="mb-0">{state.result.message}</p>
      {state.explanation && <Explanation text={state.explanation} />}
    </div>
  );
}

function Explanation({ text }: { text: string }) {
  const { locale } = useLocale();
  return (
    <div className="mt-3 pt-3 border-top">
      <div className="small text-uppercase fw-semibold mb-1">{t(locale, "explanation")}</div>
      <MarkdownView text={text} />
    </div>
  );
}

function looksLikeCode(text: string): boolean {
  return /[;{}()=]/.test(text) || /^(int|double|boolean|String|void|new)\b/.test(text);
}
