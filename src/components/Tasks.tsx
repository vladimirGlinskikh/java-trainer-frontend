import { useState } from "react";
import type { KeyboardEvent } from "react";
import Editor from "@monaco-editor/react";
import { submitAnswer } from "../api";
import type { Exercise, SubmitResult } from "../types";
import { MarkdownView } from "./MarkdownView";

type Props = {
  exercise: Exercise;
  index: number;
  onSolved: (exerciseId: string) => void;
};

export function ExerciseCard({ exercise, index, onSolved }: Props) {
  return (
    <article className="card shadow-sm" id={exercise.id}>
      <header className="card-header bg-white d-flex justify-content-between align-items-center">
        <span className="fw-semibold">Задание {index}</span>
        {exercise.solved && <span className="badge text-bg-success">Решено</span>}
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
        <legend className="visually-hidden">Варианты ответа</legend>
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
      <Actions busy={feedback.busy} disabled={!choiceId} label="Проверить" />
      <Feedback state={feedback} />
    </form>
  );
}

function PredictTask({ exercise, onSolved }: Omit<Props, "index">) {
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
        <span className="d-block mb-1 text-secondary">Вывод программы</span>
        <textarea
          className="form-control font-monospace"
          value={text}
          rows={3}
          spellCheck={false}
          placeholder="Как println, каждая строка с новой строки"
          onChange={(event) => setText(event.target.value)}
        />
      </label>
      <Actions busy={feedback.busy} disabled={text.trim() === ""} label="Проверить" />
      <Feedback state={feedback} />
    </form>
  );
}

function FillTask({ exercise, onSolved }: Omit<Props, "index">) {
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
                aria-label={`Пропуск ${index + 1}`}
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
      <Actions busy={feedback.busy} disabled={blanks.some((blank) => blank.trim() === "")} label="Проверить" />
      <Feedback state={feedback} />
    </form>
  );
}

function CodeTask({ exercise, onSolved }: Omit<Props, "index">) {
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
          Вернуть заготовку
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
      <p className="form-text">Класс и сигнатуры методов оставьте как в заготовке. Ctrl+Enter тоже отправляет решение.</p>
      <Actions busy={feedback.busy} disabled={code.trim() === ""} label={feedback.busy ? "Проверяем…" : "Проверить код"} />
      <Feedback state={feedback} />
    </form>
  );
}

function useFeedback(exercise: Exercise, onSolved: (exerciseId: string) => void) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SubmitResult | null>(null);

  async function send(answer: unknown) {
    setBusy(true);
    setError(null);
    try {
      const next = await submitAnswer(exercise.id, answer);
      setResult(next);
      if (next.solved) {
        onSolved(exercise.id);
      }
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : "Не удалось проверить ответ");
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
      <h3 className="alert-heading h6 mb-1">{state.result.correct ? "Верно" : "Пока не так"}</h3>
      <p className="mb-0">{state.result.message}</p>
      {state.explanation && <Explanation text={state.explanation} />}
    </div>
  );
}

function Explanation({ text }: { text: string }) {
  return (
    <div className="mt-3 pt-3 border-top">
      <div className="small text-uppercase fw-semibold mb-1">Пояснение</div>
      <MarkdownView text={text} />
    </div>
  );
}

function looksLikeCode(text: string): boolean {
  return /[;{}()=]/.test(text) || /^(int|double|boolean|String|void|new)\b/.test(text);
}
