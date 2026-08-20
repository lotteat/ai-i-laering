"use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";

type Stage = "start" | "before" | "workshop" | "after" | "done";
type Phase = "before" | "after";
type Answer = number | "";

const questions = [
  {
    id: "q1",
    number: 1,
    text: "Which best describes your current view of AI in learning?",
    options: [
      "Mostly useful",
      "More useful than problematic",
      "Both useful and problematic",
      "More problematic than useful",
      "Mostly problematic",
      "Not sure",
    ],
  },
  {
    id: "q2",
    number: 2,
    text: "When you use AI for a study task, what usually happens to your own thinking?",
    options: [
      "I think much less myself",
      "I think somewhat less",
      "It makes little difference",
      "I think somewhat more",
      "I think much more",
      "It depends on the task",
    ],
  },
  {
    id: "q3",
    number: 3,
    text: "How easy or difficult is it for you to start using an AI tool you have not tried before?",
    options: [
      "Very difficult",
      "Difficult",
      "Neither difficult nor easy",
      "Easy",
      "Very easy",
      "I have not tried this",
    ],
  },
  {
    id: "q4",
    number: 4,
    text: "What do you usually do when an AI tool does not give you a useful result?",
    options: [
      "Use the result anyway",
      "Ask the same question again",
      "Change my approach",
      "Try another tool",
      "Ask someone for help",
      "Stop using the tool",
      "Something else",
    ],
  },
  {
    id: "q5",
    number: 5,
    text: "At what point do you usually involve AI when developing ideas?",
    options: [
      "Before developing my own ideas",
      "While developing my ideas",
      "After developing my own ideas",
      "It depends on the task",
      "I do not use AI for developing ideas",
    ],
  },
  {
    id: "q6",
    number: 6,
    text: "What effect does AI usually have on the range of ideas you consider?",
    options: [
      "It narrows the range",
      "It makes little difference",
      "It broadens the range",
      "It depends on the task",
      "Not sure",
    ],
  },
  {
    id: "q7",
    number: 7,
    text: "What do you usually do when an AI response appears convincing?",
    options: [
      "Use it as it is",
      "Edit it",
      "Check it against other sources",
      "Compare it with other possible answers",
      "Decide not to use it",
      "It depends on the task",
    ],
  },
  {
    id: "q8",
    number: 8,
    text: "How often can you explain why you accepted, changed or rejected an AI suggestion?",
    options: ["Never", "Rarely", "Sometimes", "Often", "Always"],
  },
  {
    id: "q9",
    number: 9,
    text: "After using AI for a task, how much of the result could you explain without the tool?",
    options: ["None of it", "Some of it", "Most of it", "All of it", "Not sure"],
  },
  {
    id: "q10",
    number: 10,
    text: "What effect does AI usually have on your understanding of a subject?",
    options: [
      "My understanding becomes weaker",
      "It makes little difference",
      "My understanding becomes deeper",
      "It depends on how I use AI",
      "Not sure",
    ],
  },
] as const;

const toolOptions = [
  "Browser-based chat tools, e.g. ChatGPT, Copilot or Claude",
  "AI in PowerPoint, Word, Excel or other work applications",
  "Vibe coding or coding assistants",
  "Tools for images, music or video",
  "Other online AI tools",
  "I have not used AI tools",
];

const frequencyOptions = [
  "Never",
  "Less than once a month",
  "A few times a month",
  "About once a week",
  "Several times a week",
  "Daily or almost daily",
];

const usefulnessAreas = [
  { id: "literatureReview", label: "Finding and reviewing literature" },
  { id: "brainstorming", label: "Brainstorming and developing ideas" },
  { id: "feedback", label: "Receiving feedback on my work" },
  { id: "examPreparation", label: "Preparing for exams" },
  { id: "languageEditing", label: "Editing language and improving clarity" },
  { id: "realWorldProblems", label: "Connecting a project to real-world problems" },
  { id: "efficiency", label: "Completing project tasks more efficiently" },
  { id: "deeperUnderstanding", label: "Developing a deeper understanding of the subject" },
] as const;

const usefulnessScale = [
  "Not at all helpful",
  "Slightly helpful",
  "Moderately helpful",
  "Very helpful",
  "Extremely helpful",
  "I have not used AI for this",
];

const roleOptions = [
  "An additional supervisor",
  "An additional team member",
  "A tutor or teacher",
  "A critical reviewer",
  "A technical assistant",
  "An answer generator",
  "Another role",
  "I do not use AI in this way",
];

const concernOptions = [
  "Not at all concerned",
  "Slightly concerned",
  "Moderately concerned",
  "Very concerned",
  "Extremely concerned",
];

function emptyAnswers(): Record<string, Answer> {
  return Object.fromEntries(questions.map((question) => [question.id, ""]));
}

function emptyUsefulnessRatings(): Record<string, Answer> {
  return Object.fromEntries(usefulnessAreas.map((area) => [area.id, ""]));
}

function makeCode() {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const values = new Uint8Array(6);
  crypto.getRandomValues(values);
  return Array.from(values, (value) => letters[value % letters.length]).join("");
}

export default function WorkshopSurvey() {
  const [stage, setStage] = useState<Stage>("start");
  const [participantCode, setParticipantCode] = useState("");
  const [cohort, setCohort] = useState("");
  const [consent, setConsent] = useState(false);
  const [tools, setTools] = useState<string[]>([]);
  const [toolPurpose, setToolPurpose] = useState("");
  const [frequency, setFrequency] = useState("");
  const [usefulnessRatings, setUsefulnessRatings] = useState<Record<string, Answer>>(emptyUsefulnessRatings);
  const [usefulnessOther, setUsefulnessOther] = useState("");
  const [usefulnessOtherRating, setUsefulnessOtherRating] = useState<Answer>("");
  const [roles, setRoles] = useState<string[]>([]);
  const [roleOther, setRoleOther] = useState("");
  const [answers, setAnswers] = useState<Record<string, Answer>>(emptyAnswers);
  const [cheatingConcern, setCheatingConcern] = useState<Answer>("");
  const [takeaway, setTakeaway] = useState("");
  const [caution, setCaution] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const saved = window.localStorage.getItem("ai-workshop-code");
    queueMicrotask(() => setParticipantCode(saved || makeCode()));
  }, []);

  useEffect(() => {
    if (participantCode) {
      window.localStorage.setItem("ai-workshop-code", participantCode);
    }
  }, [participantCode]);

  const progress = useMemo(() => {
    if (stage === "before") return 1;
    if (stage === "workshop") return 2;
    if (stage === "after" || stage === "done") return 3;
    return 0;
  }, [stage]);

  function openStage(nextStage: Stage) {
    if (!consent) {
      setError("Please confirm your consent before continuing.");
      return;
    }
    setError("");
    setAnswers(emptyAnswers());
    setCheatingConcern("");
    setStage(nextStage);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function updateCode(value: string) {
    const clean = value.toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 12);
    setParticipantCode(clean);
  }

  function toggleTool(tool: string) {
    if (tool === "I have not used AI tools") {
      setTools((current) => (current.includes(tool) ? [] : [tool]));
      return;
    }
    setTools((current) => {
      const withoutNone = current.filter(
        (item) => item !== "I have not used AI tools",
      );
      return withoutNone.includes(tool)
        ? withoutNone.filter((item) => item !== tool)
        : [...withoutNone, tool];
    });
  }

  function setAnswer(id: string, answer: Answer) {
    setAnswers((current) => ({ ...current, [id]: answer }));
  }

  function setUsefulnessRating(id: string, answer: Answer) {
    setUsefulnessRatings((current) => ({ ...current, [id]: answer }));
  }

  function toggleRole(role: string) {
    if (role === "I do not use AI in this way") {
      setRoles((current) => (current.includes(role) ? [] : [role]));
      return;
    }
    setRoles((current) => {
      const withoutNone = current.filter((item) => item !== "I do not use AI in this way");
      return withoutNone.includes(role)
        ? withoutNone.filter((item) => item !== role)
        : [...withoutNone, role];
    });
  }

  async function submitSurvey(event: FormEvent<HTMLFormElement>, phase: Phase) {
    event.preventDefault();
    setError("");

    if (participantCode.length < 4 || !cohort) {
      setError("Enter your participant code and select your student group.");
      return;
    }
    if (phase === "before") {
      const missingUsefulness = usefulnessAreas.some(
        (area) => usefulnessRatings[area.id] === "",
      );
      const incompleteOther = Boolean(usefulnessOther.trim()) !== Boolean(usefulnessOtherRating);
      if (!tools.length || !frequency || missingUsefulness || !roles.length || incompleteOther) {
        setError("Complete all background questions before continuing.");
        return;
      }
      if (roles.includes("Another role") && !roleOther.trim()) {
        setError("Describe the other role before continuing.");
        return;
      }
    }
    if (questions.some((question) => answers[question.id] === "")) {
      setError("Answer questions 1–10 before continuing.");
      return;
    }
    if (cheatingConcern === "") {
      setError("Answer question 11 before continuing.");
      return;
    }

    setPending(true);
    try {
      const response = await fetch("/api/responses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          participantCode,
          phase,
          cohort,
          tools: phase === "before" ? tools : [],
          toolPurpose: phase === "before" ? toolPurpose : "",
          frequency: phase === "before" ? frequency : "",
          usefulnessRatings: phase === "before" ? usefulnessRatings : {},
          usefulnessOther: phase === "before" ? usefulnessOther : "",
          usefulnessOtherRating: phase === "before" ? usefulnessOtherRating : "",
          roles: phase === "before" ? roles : [],
          roleOther: phase === "before" ? roleOther : "",
          answers,
          cheatingConcern,
          takeaway: phase === "after" ? takeaway : "",
          caution: phase === "after" ? caution : "",
          website: "",
        }),
      });

      if (!response.ok) {
        throw new Error("The responses could not be saved.");
      }

      setStage(phase === "before" ? "workshop" : "done");
      setAnswers(emptyAnswers());
      setCheatingConcern("");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setError("Something went wrong. Please try again in a moment.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main>
      <header className="site-header">
        <div className="shell header-inner">
          <a className="brand" href="#" onClick={() => setStage("start")}>AI and learning</a>
          {progress > 0 && (
            <ol className="progress" aria-label="Workshop progress">
              {["Before", "Workshop", "After"].map((label, index) => (
                <li className={progress >= index + 1 ? "active" : ""} key={label}>
                  <span>{index + 1}</span>{label}
                </li>
              ))}
            </ol>
          )}
        </div>
      </header>

      {stage === "start" && (
        <div className="shell narrow intro">
          <p className="eyebrow">Workshop and survey</p>
          <h1>How can we use AI without letting it take over our thinking?</h1>
          <p className="lead">
            You will answer a survey before and after the workshop. There are no
            right or wrong answers. The first takes about 7 minutes and the second about 4 minutes.
          </p>

          <section className="code-card">
            <label htmlFor="participant-code">Your anonymous participant code</label>
            <div className="code-row">
              <input
                id="participant-code"
                value={participantCode}
                onChange={(event) => updateCode(event.target.value)}
                inputMode="text"
                autoComplete="off"
                aria-describedby="code-help"
              />
              <button className="small-button" type="button" onClick={() => setParticipantCode(makeCode())}>
                New code
              </button>
            </div>
            <p id="code-help" className="help">
              Use the same code before and after. It is saved on this device.
            </p>
          </section>

          <section className="privacy-note">
            <h2>About your responses</h2>
            <p>
              No name or email address is collected. The responses are used to
              develop the teaching and as empirical material in a university
              teaching development project. Do not enter personal or sensitive
              information in the text fields.
            </p>
            <label className="consent">
              <input
                type="checkbox"
                checked={consent}
                onChange={(event) => setConsent(event.target.checked)}
              />
              <span>I have read the information and agree to participate.</span>
            </label>
          </section>

          {error && <p className="error" role="alert">{error}</p>}

          <div className="start-actions">
            <button className="primary" type="button" onClick={() => openStage("before")}>
              Answer before the workshop
            </button>
            <button className="secondary" type="button" onClick={() => openStage("workshop")}>
              Go to the workshop
            </button>
            <button className="text-button" type="button" onClick={() => openStage("after")}>
              Answer after the workshop
            </button>
          </div>
        </div>
      )}

      {(stage === "before" || stage === "after") && (
        <SurveyForm
          phase={stage}
          cohort={cohort}
          setCohort={setCohort}
          tools={tools}
          toggleTool={toggleTool}
          toolPurpose={toolPurpose}
          setToolPurpose={setToolPurpose}
          frequency={frequency}
          setFrequency={setFrequency}
          usefulnessRatings={usefulnessRatings}
          setUsefulnessRating={setUsefulnessRating}
          usefulnessOther={usefulnessOther}
          setUsefulnessOther={setUsefulnessOther}
          usefulnessOtherRating={usefulnessOtherRating}
          setUsefulnessOtherRating={setUsefulnessOtherRating}
          roles={roles}
          toggleRole={toggleRole}
          roleOther={roleOther}
          setRoleOther={setRoleOther}
          answers={answers}
          setAnswer={setAnswer}
          cheatingConcern={cheatingConcern}
          setCheatingConcern={setCheatingConcern}
          takeaway={takeaway}
          setTakeaway={setTakeaway}
          caution={caution}
          setCaution={setCaution}
          pending={pending}
          error={error}
          onSubmit={submitSurvey}
        />
      )}

      {stage === "workshop" && (
        <Workshop onAfter={() => {
          setAnswers(emptyAnswers());
          setCheatingConcern("");
          setStage("after");
          window.scrollTo({ top: 0, behavior: "smooth" });
        }} />
      )}

      {stage === "done" && (
        <div className="shell narrow done">
          <div className="done-mark" aria-hidden="true">✓</div>
          <p className="eyebrow">Responses saved</p>
          <h1>Thank you for taking part</h1>
          <p className="lead">
            Your before and after responses can be matched using the anonymous code
            <strong> {participantCode}</strong>.
          </p>
          <button className="secondary" type="button" onClick={() => setStage("start")}>
            Return to the start
          </button>
        </div>
      )}

      <footer>
        <div className="shell">AI and learning · Teaching development</div>
      </footer>
    </main>
  );
}

type SurveyProps = {
  phase: Phase;
  cohort: string;
  setCohort: (value: string) => void;
  tools: string[];
  toggleTool: (tool: string) => void;
  toolPurpose: string;
  setToolPurpose: (value: string) => void;
  frequency: string;
  setFrequency: (value: string) => void;
  usefulnessRatings: Record<string, Answer>;
  setUsefulnessRating: (id: string, value: Answer) => void;
  usefulnessOther: string;
  setUsefulnessOther: (value: string) => void;
  usefulnessOtherRating: Answer;
  setUsefulnessOtherRating: (value: Answer) => void;
  roles: string[];
  toggleRole: (role: string) => void;
  roleOther: string;
  setRoleOther: (value: string) => void;
  answers: Record<string, Answer>;
  setAnswer: (id: string, value: Answer) => void;
  cheatingConcern: Answer;
  setCheatingConcern: (value: Answer) => void;
  takeaway: string;
  setTakeaway: (value: string) => void;
  caution: string;
  setCaution: (value: string) => void;
  pending: boolean;
  error: string;
  onSubmit: (event: FormEvent<HTMLFormElement>, phase: Phase) => void;
};

function SurveyForm(props: SurveyProps) {
  const isBefore = props.phase === "before";
  return (
    <div className="shell form-shell">
      <div className="form-heading">
        <p className="eyebrow">{isBefore ? "Before the workshop" : "After the workshop"}</p>
        <h1>{isBefore ? "How you use AI today" : "What do you think now?"}</h1>
        <p>
          {isBefore
            ? "Answer based on your own experience."
            : "Answer the same questions again. Think about how you intend to work in the future."}
        </p>
      </div>

      <form onSubmit={(event) => props.onSubmit(event, props.phase)}>
        <fieldset className="question-card compact">
          <legend>Which student group are you part of?</legend>
          <div className="choice-grid">
            {["First-year university student", "Master's student", "Other"].map((option) => (
              <label className="choice" key={option}>
                <input
                  type="radio"
                  name="cohort"
                  value={option}
                  checked={props.cohort === option}
                  onChange={(event) => props.setCohort(event.target.value)}
                />
                <span>{option}</span>
              </label>
            ))}
          </div>
        </fieldset>

        {isBefore && (
          <>
            <fieldset className="question-card">
              <legend><span className="number">A</span> Which AI tools have you used?</legend>
              <p className="question-help">Select all that apply.</p>
              <div className="check-list">
                {toolOptions.map((tool) => (
                  <label className="check-option" key={tool}>
                    <input
                      type="checkbox"
                      checked={props.tools.includes(tool)}
                      onChange={() => props.toggleTool(tool)}
                    />
                    <span>{tool}</span>
                  </label>
                ))}
              </div>
              <label className="field-label" htmlFor="tool-purpose">What have you mainly used them for? <span>(optional)</span></label>
              <textarea
                id="tool-purpose"
                value={props.toolPurpose}
                onChange={(event) => props.setToolPurpose(event.target.value)}
                maxLength={600}
                rows={3}
              />
            </fieldset>

            <fieldset className="question-card">
              <legend><span className="number">B</span> How often do you use AI tools?</legend>
              <div className="choice-grid two-columns">
                {frequencyOptions.map((option) => (
                  <label className="choice" key={option}>
                    <input
                      type="radio"
                      name="frequency"
                      value={option}
                      checked={props.frequency === option}
                      onChange={(event) => props.setFrequency(event.target.value)}
                    />
                    <span>{option}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset className="question-card usefulness-card">
              <legend>
                <span className="number">C</span> How helpful do you find AI in each of the following parts of your study work?
              </legend>
              <p className="question-help">Rate each activity from 1 to 5, or select “Not used”.</p>
              {usefulnessAreas.map((area) => (
                <div className="matrix-row" key={area.id}>
                  <h3>{area.label}</h3>
                  <div className="scale" role="radiogroup" aria-label={area.label}>
                    {usefulnessScale.map((label, index) => {
                      const value = index + 1;
                      return (
                        <label className={value === 6 ? "not-applicable" : ""} key={label} title={label}>
                          <input
                            type="radio"
                            name={`usefulness-${area.id}`}
                            value={value}
                            checked={props.usefulnessRatings[area.id] === value}
                            onChange={() => props.setUsefulnessRating(area.id, value)}
                          />
                          <span>{value === 6 ? "Not used" : value}</span>
                        </label>
                      );
                    })}
                  </div>
                  <div className="scale-labels" aria-hidden="true">
                    <span>Not at all helpful</span><span>Extremely helpful</span>
                  </div>
                </div>
              ))}

              <div className="matrix-row optional-matrix-row">
                <label className="field-label" htmlFor="usefulness-other">
                  Another study activity <span>(optional)</span>
                </label>
                <input
                  className="text-input"
                  id="usefulness-other"
                  value={props.usefulnessOther}
                  onChange={(event) => {
                    props.setUsefulnessOther(event.target.value);
                    if (!event.target.value.trim()) props.setUsefulnessOtherRating("");
                  }}
                  maxLength={120}
                />
                {props.usefulnessOther.trim() && (
                  <div className="scale" role="radiogroup" aria-label="Helpfulness for another study activity">
                    {usefulnessScale.map((label, index) => {
                      const value = index + 1;
                      return (
                        <label className={value === 6 ? "not-applicable" : ""} key={label} title={label}>
                          <input
                            type="radio"
                            name="usefulness-other-rating"
                            value={value}
                            checked={props.usefulnessOtherRating === value}
                            onChange={() => props.setUsefulnessOtherRating(value)}
                          />
                          <span>{value === 6 ? "Not used" : value}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            </fieldset>

            <fieldset className="question-card">
              <legend>
                <span className="number">D</span> When you use AI, which roles does it most often play in your work?
              </legend>
              <p className="question-help">Select all that apply.</p>
              <div className="check-list">
                {roleOptions.map((role) => (
                  <label className="check-option" key={role}>
                    <input
                      type="checkbox"
                      checked={props.roles.includes(role)}
                      onChange={() => props.toggleRole(role)}
                    />
                    <span>{role}</span>
                  </label>
                ))}
              </div>
              {props.roles.includes("Another role") && (
                <>
                  <label className="field-label" htmlFor="role-other">Describe the other role</label>
                  <input
                    className="text-input"
                    id="role-other"
                    value={props.roleOther}
                    onChange={(event) => props.setRoleOther(event.target.value)}
                    maxLength={160}
                  />
                </>
              )}
            </fieldset>
          </>
        )}

        <div className="scale-intro">
          <h2>Your experience with AI</h2>
          <p>Choose the answer that comes closest to your experience.</p>
        </div>

        {questions.map((question) => (
          <fieldset className="question-card" key={question.id}>
            <legend><span className="number">{question.number}</span> {question.text}</legend>
            <div className="choice-grid two-columns response-options">
              {question.options.map((option, index) => {
                const value = index + 1;
                return (
                <label className="choice" key={option}>
                  <input
                    type="radio"
                    name={`${props.phase}-${question.id}`}
                    value={value}
                    checked={props.answers[question.id] === value}
                    onChange={() => props.setAnswer(question.id, value)}
                  />
                  <span>{option}</span>
                </label>
                );
              })}
            </div>
          </fieldset>
        ))}

        <fieldset className="question-card">
          <legend>
            <span className="number">11</span> How concerned are you that your use of AI could be perceived as cheating, even when that is not your intention?
          </legend>
          <div className="choice-grid two-columns response-options">
            {concernOptions.map((option, index) => {
              const value = index + 1;
              return (
                <label className="choice" key={option}>
                  <input
                    type="radio"
                    name={`${props.phase}-cheating-concern`}
                    value={value}
                    checked={props.cheatingConcern === value}
                    onChange={() => props.setCheatingConcern(value)}
                  />
                  <span>{option}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        {!isBefore && (
          <fieldset className="question-card reflections">
            <legend>After the workshop</legend>
            <label className="field-label" htmlFor="takeaway">
              <span className="number">12</span> What, if anything, became clearer to you during the workshop?
            </label>
            <textarea
              id="takeaway"
              value={props.takeaway}
              onChange={(event) => props.setTakeaway(event.target.value)}
              maxLength={800}
              rows={3}
            />
            <label className="field-label" htmlFor="caution">
              <span className="number">13</span> What is your biggest remaining concern about using AI in your studies?
            </label>
            <textarea
              id="caution"
              value={props.caution}
              onChange={(event) => props.setCaution(event.target.value)}
              maxLength={800}
              rows={3}
            />
          </fieldset>
        )}

        <input className="honeypot" name="website" tabIndex={-1} autoComplete="off" />
        {props.error && <p className="error" role="alert">{props.error}</p>}
        <button className="primary submit" type="submit" disabled={props.pending}>
          {props.pending ? "Saving…" : isBefore ? "Save responses and go to the workshop" : "Save my responses"}
        </button>
      </form>
    </div>
  );
}

function Workshop({ onAfter }: { onAfter: () => void }) {
  return (
    <div className="shell workshop-shell">
      <div className="workshop-hero">
        <p className="eyebrow">Workshop</p>
        <h1>Use AI as a thinking partner—not as an answer machine</h1>
        <p className="lead">
          The goal is not simply to work faster. The goal is to generate more
          ideas, ask better questions and explain your choices.
        </p>
      </div>

      <section className="tool-overview">
        <h2>AI tools can support different parts of your work</h2>
        <div className="three-cards">
          <article>
            <span>Ideas</span>
            <h3>Chat in the browser</h3>
            <p>ChatGPT, Copilot or Claude can suggest alternatives, counterarguments and other perspectives.</p>
          </article>
          <article>
            <span>Production</span>
            <h3>Inside your applications</h3>
            <p>AI in PowerPoint, Word, Excel and coding tools can help you draft and test ideas.</p>
          </article>
          <article>
            <span>Form</span>
            <h3>Image, audio and video</h3>
            <p>Generative tools can help you sketch, vary and visualise an idea.</p>
          </article>
        </div>
      </section>

      <section className="exercise">
        <p className="eyebrow">Exercise · about 20 minutes</p>
        <h2>Think first. Open up the problem. Take a position.</h2>
        <ol>
          <li>
            <span>1</span>
            <div><h3>Start without AI</h3><p>Write down two of your own ideas or possible solutions to an academic problem.</p></div>
          </li>
          <li>
            <span>2</span>
            <div><h3>Use AI to open up the problem</h3><p>Ask for three other possibilities, including their differences, advantages and weaknesses.</p></div>
          </li>
          <li>
            <span>3</span>
            <div><h3>Push back</h3><p>Identify a questionable assumption, a possible error or a claim that lacks evidence.</p></div>
          </li>
          <li>
            <span>4</span>
            <div><h3>Choose and explain</h3><p>What will you accept, change or reject—and why?</p></div>
          </li>
        </ol>
      </section>

      <div className="workshop-columns">
        <section className="remember">
          <p className="eyebrow">Learn more</p>
          <h2>Useful questions to ask yourself</h2>
          <ul>
            <li>What did I think before I asked AI?</li>
            <li>What new possibilities did the response offer?</li>
            <li>What have I checked academically?</li>
            <li>Can I explain my final choice?</li>
          </ul>
        </section>
        <section className="careful">
          <p className="eyebrow">Be careful</p>
          <h2>AI can also close down your thinking</h2>
          <ul>
            <li>Responses and sources may be wrong.</li>
            <li>The first suggestion is rarely the only option.</li>
            <li>Do not share confidential or personal information.</li>
            <li>Check the rules for the specific assignment.</li>
          </ul>
        </section>
      </div>

      <section className="discussion">
        <p className="eyebrow">Discuss</p>
        <h2>Which shared principles will you work by?</h2>
        <p>Write three short rules for how AI can support learning without taking it over.</p>
      </section>

      <button className="primary after-button" type="button" onClick={onAfter}>
        Answer after the workshop
      </button>
    </div>
  );
}
