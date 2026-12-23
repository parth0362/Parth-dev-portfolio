"use client";

import { useRouter } from "next/navigation";
import { Terminal as TerminalIcon, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { experience, personal, projects, techGroups } from "@/lib/portfolio";
import { shreejiGrowth, shreejiPath } from "@/lib/shreeji-marketing";
import { studioNames, themeNames, themes } from "@/lib/theme";
import { useTheme } from "./theme";
import { openStudio } from "./portfolio-tools";

const projectCommands = [
  ["beige", "beige-ai"],
  ["college", "ayurved-college-management"],
  ["ayumanager", "ayumanager-pro"],
  ["shreeji", "shreeji-furniture"],
] as const;

type Entry = { id: number; command: string; output?: ReactNode };

export default function DeveloperTerminal({
  opener,
  onClose,
}: {
  opener: HTMLElement | null;
  onClose: () => void;
}) {
  const router = useRouter();
  const { preference, resolved, setPreference } = useTheme();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const output = useRef<HTMLDivElement>(null);
  const title = useId();
  const field = useId();
  const history = useRef<string[]>([]);
  const cursor = useRef<number | null>(null);
  const draft = useRef("");
  const sequence = useRef(0);
  const [value, setValue] = useState("");
  const [entries, setEntries] = useState<Entry[]>([]);

  useEffect(() => {
    const modal = dialog.current;
    if (!modal?.open) modal?.showModal();
    input.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    output.current?.scrollTo({ top: output.current.scrollHeight });
  }, [entries]);

  function close() {
    dialog.current?.close();
  }

  function navigate(path: string) {
    close();
    router.push(path);
  }

  function append(entry: Entry) {
    setEntries((current) => [...current.slice(-49), entry]);
  }

  function registry() {
    const commands = new Map<
      string,
      { description: string; run: () => ReactNode | Promise<ReactNode> | void }
    >([
      [
        "help",
        {
          description: "List commands",
          run: () => (
            <dl className="terminal-help">
              {Array.from(commands, ([name, command]) => (
                <div key={name}>
                  <dt>{name}</dt>
                  <dd>{command.description}</dd>
                </div>
              ))}
            </dl>
          ),
        },
      ],
      [
        "about",
        {
          description: "Read the introduction",
          run: () => (
            <p>
              {personal.name} · {personal.title} · {personal.location}. I build the interfaces, APIs
              and workflows behind software people use every day.
            </p>
          ),
        },
      ],
      [
        "projects",
        {
          description: "List featured projects",
          run: () => (
            <ul>
              {projectCommands.map(([alias, slug]) => (
                <li key={slug}>
                  <button type="button" onClick={() => navigate(`/projects/${slug}`)}>
                    {projects.find((project) => project.slug === slug)?.name}
                  </button>{" "}
                  <span>
                    · open {alias}
                    {alias === "shreeji" && " · Website development and digital growth"}
                  </span>
                </li>
              ))}
            </ul>
          ),
        },
      ],
      [
        "skills",
        {
          description: "List tools by category",
          run: () => (
            <ul>
              {techGroups.map(({ name, tools }) => (
                <li key={name}>
                  <strong>{name}</strong> · {Object.keys(tools).join(", ")}
                </li>
              ))}
              <li>
                <strong>Digital growth &amp; creative strategy</strong> ·{" "}
                {shreejiGrowth.capabilities.join(", ")}
              </li>
            </ul>
          ),
        },
      ],
      [
        "marketing",
        {
          description: "Show Shreeji Furniture digital growth work",
          run: () => <p>{shreejiGrowth.summary}</p>,
        },
      ],
      [
        "growth",
        {
          description: "Open the homepage creative and digital growth showcase",
          run: () => {
            navigate("/#creative");
          },
        },
      ],
      [
        "creative",
        {
          description: "Open the Shreeji Furniture campaign collection",
          run: () => {
            navigate(shreejiPath + "#creative-work");
          },
        },
      ],
      [
        "experience",
        {
          description: "Show current roles",
          run: () => (
            <ul>
              {experience.map(({ company, designation, status, projectContext }) => (
                <li key={company}>
                  <strong>{company}</strong> · {designation} · {status}
                  <br />
                  {projectContext}
                </li>
              ))}
            </ul>
          ),
        },
      ],
      [
        "education",
        {
          description: "Show education",
          run: () => "Master of Computer Applications (MCA) · Silver Oak University",
        },
      ],
      [
        "contact",
        {
          description: "Show contact details",
          run: () => (
            <p>
              <a href={`mailto:${personal.email}`}>{personal.email}</a>
              <br />
              <a href={`tel:${personal.telephone}`}>{personal.phone}</a> ·{" "}
              <a href={personal.whatsapp} target="_blank" rel="noopener noreferrer">
                WhatsApp
              </a>
            </p>
          ),
        },
      ],
      [
        "lab",
        {
          description: "Open Live Demos",
          run: () => {
            navigate("/#lab");
          },
        },
      ],
      [
        "demos",
        {
          description: "Open Live Demos",
          run: () => {
            navigate("/#lab");
          },
        },
      ],
      [
        "theme",
        {
          description: "Show the current theme",
          run: () => `${themeNames[preference]} · ${studioNames[resolved]}`,
        },
      ],
      [
        "copy email",
        {
          description: "Copy the contact email",
          run: async () => {
            try {
              await navigator.clipboard.writeText(personal.email);
              return "Email copied.";
            } catch {
              return `Clipboard unavailable. Email: ${personal.email}`;
            }
          },
        },
      ],
      [
        "studio",
        {
          description: "Open the studio explorer",
          run: () => {
            close();
            openStudio();
          },
        },
      ],
      [
        "clear",
        {
          description: "Clear output",
          run: () => {
            setEntries([]);
          },
        },
      ],
      ["exit", { description: "Close the terminal", run: close }],
    ]);

    for (const theme of themes)
      commands.set(`theme ${theme}`, {
        description: `Use the ${themeNames[theme]} preference`,
        run: () => {
          setPreference(theme);
          return `Theme preference: ${themeNames[theme]}.`;
        },
      });
    for (const [alias, slug] of projectCommands)
      commands.set(`open ${alias}`, {
        description: "Open the case study",
        run: () => {
          navigate(`/projects/${slug}`);
        },
      });

    return commands;
  }

  function run(raw: string) {
    const command = raw.trim().replace(/\s+/g, " ");
    if (!command) return;
    const name = command.toLowerCase();
    const handler = registry().get(name);
    history.current = [...history.current.slice(-49), command];
    cursor.current = null;
    draft.current = "";
    setValue("");
    input.current?.focus({ preventScroll: true });
    const id = sequence.current++;
    if (
      name === "clear" ||
      name === "exit" ||
      name === "studio" ||
      name === "lab" ||
      name === "demos" ||
      name === "creative" ||
      name === "growth" ||
      (name.startsWith("open ") && handler)
    ) {
      handler?.run();
      return;
    }
    const result = handler?.run() ?? 'Unknown command. Enter "help" for available commands.';
    if (result instanceof Promise) {
      append({ id, command });
      void result.then((response) =>
        setEntries((current) =>
          current.map((entry) => (entry.id === id ? { ...entry, output: response } : entry)),
        ),
      );
    } else {
      append({ id, command, output: result });
    }
  }

  return (
    <dialog
      ref={dialog}
      className="terminal-dialog"
      aria-labelledby={title}
      onClose={() => {
        if (!document.querySelector("dialog:modal")) opener?.focus({ preventScroll: true });
        onClose();
      }}
    >
      <header>
        <h2 id={title}>
          <TerminalIcon size={21} aria-hidden="true" /> PP Terminal
        </h2>
        <button type="button" aria-label="Close terminal" onClick={close}>
          <X size={22} />
        </button>
      </header>
      <div
        ref={output}
        className="terminal-output"
        role="log"
        aria-label="Command output"
        tabIndex={0}
      >
        <p>
          Enter{" "}
          <button type="button" onClick={() => run("help")}>
            help
          </button>{" "}
          to browse commands.
        </p>
        {entries.map((entry) => (
          <div key={entry.id} className="terminal-entry">
            <p>
              <span className="terminal-prompt" aria-hidden="true">
                $
              </span>{" "}
              {entry.command}
            </p>
            {entry.output && <div className="terminal-result">{entry.output}</div>}
          </div>
        ))}
      </div>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          run(value);
        }}
      >
        <label htmlFor={field} className="terminal-prompt">
          visitor@parth:~$<span className="sr-only"> Terminal command</span>
        </label>
        <input
          id={field}
          ref={input}
          value={value}
          onChange={(event) => {
            cursor.current = null;
            setValue(event.target.value);
          }}
          autoCapitalize="none"
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="go"
          maxLength={160}
          onKeyDown={(event) => {
            const index = cursor.current;
            if (event.key === "ArrowUp" && history.current.length) {
              event.preventDefault();
              if (index === null) draft.current = value;
              cursor.current = Math.max(0, (index ?? history.current.length) - 1);
              setValue(history.current[cursor.current]);
            }
            if (event.key === "ArrowDown" && index !== null) {
              event.preventDefault();
              cursor.current = index + 1 < history.current.length ? index + 1 : null;
              setValue(cursor.current === null ? draft.current : history.current[cursor.current]);
            }
          }}
        />
        <button type="submit" className="button button-outline">
          Run
        </button>
      </form>
      <div className="terminal-suggestions" role="group" aria-label="Suggested commands">
        {["projects", "skills", "theme", "contact"].map((command) => (
          <button type="button" key={command} onClick={() => run(command)}>
            {command}
          </button>
        ))}
      </div>
    </dialog>
  );
}
