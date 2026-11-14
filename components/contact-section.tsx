"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { MailIcon, PhoneIcon } from "lucide-react";

const contactInfo = [
	{
		icon: (
			<MailIcon
			/>
		),
		label: "Email",
		value: "israelfirew7@gmail.com",
	},
	{
		icon: (
			<PhoneIcon
			/>
		),
		label: "Phone",
		value: "+251 970538510",
	},
];

export function ContactSection() {
	return (
		<div className="relative mx-auto grid h-full w-full max-w-4xl rounded-2xl border md:grid-cols-[1fr_0.70fr]">
			<div className="col-span-1 flex flex-col space-y-4 p-8 lg:p-10">
				<h1 className="font-medium text-2xl tracking-wide md:text-3xl">
					Contact With Us
				</h1>
				<p className="max-w-md text-muted-foreground text-sm leading-relaxed md:text-base">
					If you have any questions regarding our Services or need help, please
					fill out the form here.
				</p>
				<p className="max-w-md text-muted-foreground text-xs leading-relaxed md:text-sm">
					We do our best to respond within 1 business day.
				</p>
				<div className="grid gap-4">
					{contactInfo?.map((info) => (
						<ContactInfo key={info.label} {...info} />
					))}
				</div>
			</div>
			<div className="col-span-1 flex items-center border-t p-8 md:border-t-0 md:border-l">
				<ContactForm />
			</div>
		</div>
	);
}

type FormStatus = "idle" | "sending" | "sent" | "error";

function ContactForm() {
	const [name, setName] = useState("");
	const [email, setEmail] = useState("");
	const [phone, setPhone] = useState("");
	const [message, setMessage] = useState("");
	const [status, setStatus] = useState<FormStatus>("idle");
	const [error, setError] = useState("");
	const send = useMutation(api.contact.send);

	async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (status === "sending") return;

		setStatus("sending");
		setError("");

		try {
			await send({ name, email, message, phone });
			setStatus("sent");
			setName("");
			setEmail("");
			setPhone("");
			setMessage("");
		} catch (cause) {
			setStatus("error");
			setError(readableError(cause));
		}
	}

	return (
		<form className="w-full" onSubmit={handleSubmit}>
			<FieldGroup>
				<Field>
					<FieldLabel htmlFor="full-name">Full name</FieldLabel>
					<Input
						autoComplete="off"
						id="full-name"
						placeholder="John Doe"
						value={name}
						onChange={(event) => setName(event.target.value)}
						required
					/>
				</Field>
				<Field>
					<FieldLabel htmlFor="email">Email</FieldLabel>
					<Input
						autoComplete="off"
						id="email"
						placeholder="johndoe@example.com"
						type="email"
						value={email}
						onChange={(event) => setEmail(event.target.value)}
						required
					/>
				</Field>
				<Field>
					<FieldLabel htmlFor="phone">Phone</FieldLabel>
					<Input
						autoComplete="off"
						id="phone"
						placeholder="+1 (555) 123-4567"
						type="tel"
						value={phone}
						onChange={(event) => setPhone(event.target.value)}
					/>
				</Field>
				<Field>
					<FieldLabel htmlFor="message">Message</FieldLabel>
					<Textarea
						autoComplete="off"
						id="message"
						placeholder="Your message"
						value={message}
						onChange={(event) => setMessage(event.target.value)}
						required
					/>
				</Field>
			</FieldGroup>
			<Button
				className="mt-8 w-full"
				type="submit"
				disabled={status === "sending"}
			>
				{status === "sending"
					? "Sending..."
					: status === "sent"
						? "Message sent"
						: "Submit"}
			</Button>
			<p
				className="mt-4 text-center text-muted-foreground text-xs"
				role="status"
				aria-live="polite"
			>
				{status === "sent"
					? "Thanks — your message reached us. We'll reply within 1 business day."
					: status === "error"
						? error
						: ""}
			</p>
		</form>
	);
}

function readableError(cause: unknown): string {
	const raw = cause instanceof Error ? cause.message : "";
	const convexMessage = raw.match(/Uncaught Error: ([^\n]*)/);
	if (convexMessage?.[1]) return convexMessage[1].trim();
	if (raw && !raw.includes("\n") && raw.length < 160) return raw;
	return "Something went wrong. Please try again.";
}

type ContactInfoProps = React.ComponentProps<"div"> & {
	icon: React.ReactNode;
	label: string;
	value: string;
};

function ContactInfo({
	icon,
	label,
	value,
	className,
	...props
}: ContactInfoProps) {
	return (
		<div className={cn("flex items-center gap-3 py-3", className)} {...props}>
			<div className="rounded-lg border bg-card p-3 shadow-xs [&_svg]:size-5">
				{icon}
			</div>
			<div>
				<p className="font-medium">{label}</p>
				<p className="text-muted-foreground text-xs">{value}</p>
			</div>
		</div>
	);
}
