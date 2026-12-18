"use client";

import { useId, useState, type FormEvent } from "react";
import { ArrowUpRight } from "lucide-react";
import {
  inquiryFields,
  inquiryLimits,
  inquiryTypes,
  type InquiryErrors,
  type InquiryField,
} from "@/lib/contact";
import { whatsappLink } from "@/lib/portfolio";

export function ContactForm({ email, whatsapp }: { email: string; whatsapp: string }) {
  const id = useId();
  const [errors, setErrors] = useState<InquiryErrors>({});

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("name") ?? "").trim();
    const emailAddress = String(data.get("email") ?? "").trim();
    const type = String(data.get("type") ?? "");
    const message = String(data.get("message") ?? "").trim();

    const fields: InquiryErrors = {};
    if (!name) fields.name = "Enter your full name.";
    if (!(form.elements.namedItem("email") as HTMLInputElement).validity.valid)
      fields.email = "Enter a valid email address.";
    if (!type) fields.type = "Select an inquiry type.";
    if (!message) fields.message = "Enter a message.";
    setErrors(fields);
    const first = inquiryFields.find((field) => fields[field]);
    if (first) {
      (form.elements.namedItem(first) as HTMLElement | null)?.focus();
      return;
    }

    const draft = [
      "Hi Parth! I’m reaching out through your portfolio.",
      "",
      `Full name: ${name}`,
      `Email address: ${emailAddress}`,
      `Inquiry type: ${type}`,
      "",
      "Message:",
      message,
    ].join("\n");
    window.location.assign(whatsappLink(draft));
  }

  const attributes = (field: InquiryField) => ({
    name: field,
    id: `${id}-${field}`,
    required: true,
    "aria-invalid": errors[field] ? true : undefined,
    "aria-describedby": errors[field] ? `${id}-${field}-error` : undefined,
    onChange: () => {
      if (errors[field]) {
        setErrors((current) => {
          const next = { ...current };
          delete next[field];
          return next;
        });
      }
    },
  });
  const error = (field: InquiryField) =>
    errors[field] && (
      <span className="inquiry-field-error" id={`${id}-${field}-error`}>
        {errors[field]}
      </span>
    );

  return (
    <form
      className="inquiry-form"
      method="post"
      noValidate
      onSubmit={submit}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-intro`}
    >
      <header>
        <h3 id={`${id}-title`}>Let’s start a conversation.</h3>
        <p id={`${id}-intro`}>
          Have a project, professional opportunity or an idea worth exploring? I’d love to hear from
          you.
        </p>
      </header>
      <div className="inquiry-fields">
        <div className="inquiry-field">
          <label htmlFor={`${id}-name`}>Full name</label>
          <input {...attributes("name")} autoComplete="name" maxLength={inquiryLimits.name} />
          {error("name")}
        </div>
        <div className="inquiry-field">
          <label htmlFor={`${id}-email`}>Email address</label>
          <input
            {...attributes("email")}
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            maxLength={inquiryLimits.email}
          />
          {error("email")}
        </div>
        <div className="inquiry-field inquiry-wide">
          <label htmlFor={`${id}-type`}>Inquiry type</label>
          <select {...attributes("type")} defaultValue="">
            <option value="" disabled>
              Select an inquiry type
            </option>
            {inquiryTypes.map((type) => (
              <option key={type}>{type}</option>
            ))}
          </select>
          {error("type")}
        </div>
        <div className="inquiry-field inquiry-wide">
          <label htmlFor={`${id}-message`}>Message</label>
          <textarea {...attributes("message")} rows={4} maxLength={inquiryLimits.message} />
          {error("message")}
        </div>
      </div>
      <p className="inquiry-privacy" id={`${id}-whatsapp`}>
        Your details will open in a WhatsApp draft for you to review and send.
      </p>
      <div className="inquiry-actions">
        <button className="button button-primary" type="submit" aria-describedby={`${id}-whatsapp`}>
          Send Inquiry <ArrowUpRight size={17} aria-hidden="true" />
        </button>
      </div>
      <p className="inquiry-notice" data-kind="error" role="status">
        {Object.keys(errors).length ? "Check the highlighted fields and try again." : ""}
      </p>
      <noscript>
        <style>{".inquiry-fields, .inquiry-privacy, .inquiry-actions { display: none; }"}</style>
        <p className="inquiry-notice">
          Send an inquiry by <a href={`mailto:${email}`}>email</a> or{" "}
          <a href={whatsapp}>WhatsApp</a>.
        </p>
      </noscript>
    </form>
  );
}
