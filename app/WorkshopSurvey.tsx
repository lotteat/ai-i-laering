"use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";

type Stage = "start" | "before" | "workshop" | "after" | "done";
type Phase = "before" | "after";
type Answer = number | "na" | "";

const questions = [
  {
    id: "q3",
    number: 3,
    text: "Jeg føler mig i stand til at finde ud af, hvordan et AI-værktøj fungerer, selv om jeg ikke har brugt det før.",
  },
  {
    id: "q4",
    number: 4,
    text: "Jeg kan tilpasse min måde at bruge et AI-værktøj på, hvis det første resultat ikke passer til min opgave.",
  },
  {
    id: "q5",
    number: 5,
    text: "AI kan åbne for perspektiver eller muligheder, som jeg ellers ikke ville have overvejet.",
  },
  {
    id: "q6",
    number: 6,
    text: "Jeg kan bearbejde og videreudvikle forslag fra AI, så resultatet bliver mit eget.",
  },
  {
    id: "q7",
    number: 7,
    text: "Jeg vurderer, om et svar fra AI er fagligt brugbart, før jeg anvender det.",
  },
  {
    id: "q8",
    number: 8,
    text: "Jeg kan begrunde, hvorfor jeg vælger at acceptere, ændre eller forkaste et forslag fra AI.",
  },
  {
    id: "q9",
    number: 9,
    text: "Jeg ville føle mig tryg ved at fortælle en underviser, hvordan jeg har brugt AI i mit arbejde.",
  },
  {
    id: "q10",
    number: 10,
    text: "Det er tydeligt for mig, hvornår brug af AI er en acceptabel hjælp, og hvornår den kan betragtes som snyd.",
  },
] as const;

const toolOptions = [
  "Chatværktøjer i browser, fx ChatGPT, Copilot eller Claude",
  "AI i PowerPoint, Word, Excel eller andre arbejdsprogrammer",
  "Vibe coding eller kodeassistenter",
  "Værktøjer til billeder, musik eller video",
  "Andre online AI-værktøjer",
  "Jeg har ikke brugt AI-værktøjer",
];

const frequencyOptions = [
  "Aldrig",
  "Sjældnere end én gang om måneden",
  "Nogle gange om måneden",
  "Cirka én gang om ugen",
  "Flere gange om ugen",
  "Dagligt eller næsten dagligt",
];

function emptyAnswers(): Record<string, Answer> {
  return Object.fromEntries(questions.map((question) => [question.id, ""]));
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
  const [answers, setAnswers] = useState<Record<string, Answer>>(emptyAnswers);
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
      setError("Sæt kryds ved samtykke, før du fortsætter.");
      return;
    }
    setError("");
    setAnswers(emptyAnswers());
    setStage(nextStage);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function updateCode(value: string) {
    const clean = value.toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 12);
    setParticipantCode(clean);
  }

  function toggleTool(tool: string) {
    if (tool === "Jeg har ikke brugt AI-værktøjer") {
      setTools((current) => (current.includes(tool) ? [] : [tool]));
      return;
    }
    setTools((current) => {
      const withoutNone = current.filter(
        (item) => item !== "Jeg har ikke brugt AI-værktøjer",
      );
      return withoutNone.includes(tool)
        ? withoutNone.filter((item) => item !== tool)
        : [...withoutNone, tool];
    });
  }

  function setAnswer(id: string, answer: Answer) {
    setAnswers((current) => ({ ...current, [id]: answer }));
  }

  async function submitSurvey(event: FormEvent<HTMLFormElement>, phase: Phase) {
    event.preventDefault();
    setError("");

    if (participantCode.length < 4 || !cohort) {
      setError("Udfyld deltagerkode og vælg din studiegruppe.");
      return;
    }
    if (phase === "before" && (!tools.length || !frequency)) {
      setError("Besvar spørgsmål 1 og 2, før du fortsætter.");
      return;
    }
    if (questions.some((question) => answers[question.id] === "")) {
      setError("Besvar alle udsagn. Du kan vælge “Ved ikke”.");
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
          answers: Object.fromEntries(
            Object.entries(answers).map(([key, value]) => [
              key,
              value === "na" ? null : value,
            ]),
          ),
          takeaway: phase === "after" ? takeaway : "",
          caution: phase === "after" ? caution : "",
          website: "",
        }),
      });

      if (!response.ok) {
        throw new Error("Svarene kunne ikke gemmes.");
      }

      setStage(phase === "before" ? "workshop" : "done");
      setAnswers(emptyAnswers());
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setError("Der opstod en fejl. Prøv igen om et øjeblik.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main>
      <header className="site-header">
        <div className="shell header-inner">
          <a className="brand" href="#" onClick={() => setStage("start")}>AI i læring</a>
          {progress > 0 && (
            <ol className="progress" aria-label="Workshopforløb">
              {["Før", "Workshop", "Efter"].map((label, index) => (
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
          <p className="eyebrow">Workshop og spørgeskema</p>
          <h1>Hvordan bruger vi AI uden at lade det overtage tænkningen?</h1>
          <p className="lead">
            Du skal svare kort før og efter workshoppen. Der er ingen rigtige eller
            forkerte svar. Det tager cirka 3–4 minutter hver gang.
          </p>

          <section className="code-card">
            <label htmlFor="participant-code">Din anonyme deltagerkode</label>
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
                Ny kode
              </button>
            </div>
            <p id="code-help" className="help">
              Brug den samme kode før og efter. Den gemmes på denne enhed.
            </p>
          </section>

          <section className="privacy-note">
            <h2>Om svarene</h2>
            <p>
              Der indsamles ikke navn eller e-mail. Svarene bruges til udvikling af
              undervisningen og i en pædagogikumopgave. Skriv ikke personlige eller
              følsomme oplysninger i tekstfelterne.
            </p>
            <label className="consent">
              <input
                type="checkbox"
                checked={consent}
                onChange={(event) => setConsent(event.target.checked)}
              />
              <span>Jeg har læst informationen og vil gerne deltage.</span>
            </label>
          </section>

          {error && <p className="error" role="alert">{error}</p>}

          <div className="start-actions">
            <button className="primary" type="button" onClick={() => openStage("before")}>
              Svar før workshop
            </button>
            <button className="secondary" type="button" onClick={() => openStage("workshop")}>
              Gå til workshop
            </button>
            <button className="text-button" type="button" onClick={() => openStage("after")}>
              Svar efter workshop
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
          answers={answers}
          setAnswer={setAnswer}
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
          setStage("after");
          window.scrollTo({ top: 0, behavior: "smooth" });
        }} />
      )}

      {stage === "done" && (
        <div className="shell narrow done">
          <div className="done-mark" aria-hidden="true">✓</div>
          <p className="eyebrow">Svar gemt</p>
          <h1>Tak for din hjælp</h1>
          <p className="lead">
            Dine før- og eftersvar kan sammenlignes via den anonyme kode
            <strong> {participantCode}</strong>.
          </p>
          <button className="secondary" type="button" onClick={() => setStage("start")}>
            Til forsiden
          </button>
        </div>
      )}

      <footer>
        <div className="shell">AI i læring · Undervisningsudvikling</div>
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
  answers: Record<string, Answer>;
  setAnswer: (id: string, value: Answer) => void;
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
        <p className="eyebrow">{isBefore ? "Før workshop" : "Efter workshop"}</p>
        <h1>{isBefore ? "Din brug af AI lige nu" : "Hvad tænker du nu?"}</h1>
        <p>
          {isBefore
            ? "Svar ud fra din egen erfaring."
            : "Svar igen på de samme udsagn. Tænk på, hvordan du vil arbejde fremover."}
        </p>
      </div>

      <form onSubmit={(event) => props.onSubmit(event, props.phase)}>
        <fieldset className="question-card compact">
          <legend>Hvilken gruppe deltager du med?</legend>
          <div className="choice-grid">
            {["Ny universitetsstuderende", "Kandidatstuderende", "Andet"].map((option) => (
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
              <legend><span className="number">1</span> Hvilke AI-værktøjer har du anvendt?</legend>
              <p className="question-help">Vælg gerne flere.</p>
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
              <label className="field-label" htmlFor="tool-purpose">Hvad har du især brugt dem til? <span>(valgfrit)</span></label>
              <textarea
                id="tool-purpose"
                value={props.toolPurpose}
                onChange={(event) => props.setToolPurpose(event.target.value)}
                maxLength={600}
                rows={3}
              />
            </fieldset>

            <fieldset className="question-card">
              <legend><span className="number">2</span> Hvor ofte bruger du AI-værktøjer?</legend>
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
          </>
        )}

        <div className="scale-intro">
          <h2>Hvor enig er du?</h2>
          <p>1 = helt uenig · 5 = helt enig</p>
        </div>

        {questions.map((question) => (
          <fieldset className="question-card scale-card" key={question.id}>
            <legend><span className="number">{question.number}</span> {question.text}</legend>
            <div className="scale" role="radiogroup" aria-label={`Svar på spørgsmål ${question.number}`}>
              {[1, 2, 3, 4, 5].map((value) => (
                <label key={value}>
                  <input
                    type="radio"
                    name={`${props.phase}-${question.id}`}
                    value={value}
                    checked={props.answers[question.id] === value}
                    onChange={() => props.setAnswer(question.id, value)}
                  />
                  <span>{value}</span>
                </label>
              ))}
              <label className="not-applicable">
                <input
                  type="radio"
                  name={`${props.phase}-${question.id}`}
                  value="na"
                  checked={props.answers[question.id] === "na"}
                  onChange={() => props.setAnswer(question.id, "na")}
                />
                <span>Ved ikke</span>
              </label>
            </div>
            <div className="scale-labels" aria-hidden="true"><span>Helt uenig</span><span>Helt enig</span></div>
          </fieldset>
        ))}

        {!isBefore && (
          <fieldset className="question-card reflections">
            <legend>Til sidst</legend>
            <label className="field-label" htmlFor="takeaway">Hvad vil du gøre anderledes, næste gang du bruger AI?</label>
            <textarea
              id="takeaway"
              value={props.takeaway}
              onChange={(event) => props.setTakeaway(event.target.value)}
              maxLength={800}
              rows={3}
            />
            <label className="field-label" htmlFor="caution">Hvad skal du især være kritisk overfor?</label>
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
          {props.pending ? "Gemmer …" : isBefore ? "Gem svar og gå til workshop" : "Gem mine svar"}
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
        <h1>Brug AI som sparringspartner – ikke som svarmaskine</h1>
        <p className="lead">
          Målet er ikke bare at blive hurtigere. Målet er at få flere idéer,
          stille bedre spørgsmål og kunne forklare sine valg.
        </p>
      </div>

      <section className="tool-overview">
        <h2>AI-værktøjer kan bruges på flere måder</h2>
        <div className="three-cards">
          <article>
            <span>Idéer</span>
            <h3>Chat i browseren</h3>
            <p>ChatGPT, Copilot eller Claude kan give forslag, modargumenter og andre perspektiver.</p>
          </article>
          <article>
            <span>Produktion</span>
            <h3>I dine programmer</h3>
            <p>AI i fx PowerPoint, Word, Excel og kodeværktøjer kan hjælpe med udkast og afprøvning.</p>
          </article>
          <article>
            <span>Form</span>
            <h3>Billede, lyd og video</h3>
            <p>Generative værktøjer kan bruges til at skitsere, variere og visualisere en idé.</p>
          </article>
        </div>
      </section>

      <section className="exercise">
        <p className="eyebrow">Øvelse · cirka 20 minutter</p>
        <h2>Tænk først. Åbn problemet. Tag stilling.</h2>
        <ol>
          <li>
            <span>1</span>
            <div><h3>Start uden AI</h3><p>Skriv to egne idéer eller mulige løsninger på et fagligt problem.</p></div>
          </li>
          <li>
            <span>2</span>
            <div><h3>Brug AI til at åbne problemet</h3><p>Bed om tre andre muligheder. Bed også om forskelle, fordele og svagheder.</p></div>
          </li>
          <li>
            <span>3</span>
            <div><h3>Gør modstand</h3><p>Find en tvivlsom antagelse, en mulig fejl eller noget, der mangler belæg.</p></div>
          </li>
          <li>
            <span>4</span>
            <div><h3>Vælg og begrund</h3><p>Hvad accepterer, ændrer eller forkaster du – og hvorfor?</p></div>
          </li>
        </ol>
      </section>

      <div className="workshop-columns">
        <section className="remember">
          <p className="eyebrow">Bliv klogere</p>
          <h2>Gode spørgsmål til dig selv</h2>
          <ul>
            <li>Hvad tænkte jeg selv, før jeg spurgte AI?</li>
            <li>Hvilke nye muligheder gav svaret?</li>
            <li>Hvad har jeg kontrolleret fagligt?</li>
            <li>Kan jeg forklare det endelige valg?</li>
          </ul>
        </section>
        <section className="careful">
          <p className="eyebrow">Vær opmærksom</p>
          <h2>AI kan også lukke tænkningen</h2>
          <ul>
            <li>Svar og kilder kan være forkerte.</li>
            <li>Det første forslag er sjældent det eneste.</li>
            <li>Del ikke fortrolige eller personlige oplysninger.</li>
            <li>Tjek reglerne for den konkrete opgave.</li>
          </ul>
        </section>
      </div>

      <section className="discussion">
        <p className="eyebrow">Tal sammen</p>
        <h2>Hvilke fælles principper vil I arbejde efter?</h2>
        <p>Formulér tre korte regler for, hvordan AI kan støtte læring uden at overtage den.</p>
      </section>

      <button className="primary after-button" type="button" onClick={onAfter}>
        Svar efter workshoppen
      </button>
    </div>
  );
}
