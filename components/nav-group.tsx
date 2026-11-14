import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
	SidebarGroup,
	SidebarGroupLabel,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarMenuSub,
	SidebarMenuSubButton,
	SidebarMenuSubItem,
} from "@/components/ui/sidebar";
import type { SidebarNavGroup } from "@/components/app-shared";
import { ChevronRightIcon } from "lucide-react";
import {
	animate,
	motion,
	useMotionValue,
	useReducedMotion,
	type MotionValue,
} from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef } from "react";
import { motionTokens } from "@/components/arc/lib/motion-tokens";

const enter = [...motionTokens.ease.enter] as [number, number, number, number];

/** Row that last showed the highlight, remembered across rows so the next one knows where to start the glide. */
export type HighlightTracker = { current: { key: string; top: number } | null };

/** Shared by every row's highlight: one travel/fade pair, so an in-flight glide survives the row swap (as in the ExpandingSearch listbox). */
export type HighlightMotion = {
	tracker: HighlightTracker;
	travel: MotionValue<number>;
	fade: MotionValue<number>;
};

/** Creates the shared highlight motion state; lives in the sidebar so values persist across rows. */
export function useHighlightMotion(): HighlightMotion {
	const trackerRef = useRef<HighlightTracker["current"]>(null);
	const travel = useMotionValue(0);
	const fade = useMotionValue(1);
	return { tracker: trackerRef, travel, fade };
}

/**
 * One highlight glides between the sidebar buttons: only the hovered row shows it, or the active
 * row while nothing is hovered. Same motion as the Arc ExpandingSearch listbox — jump to the
 * previous row's offset, spring to zero carrying velocity, and fade in when there is nothing to
 * travel from.
 */
export function NavHighlight({
	show,
	rowKey,
	highlight,
}: {
	show: boolean;
	rowKey: string;
	highlight: HighlightMotion;
}) {
	const reduced = useReducedMotion();
	const { tracker: trackerRef, travel, fade } = highlight;
	const rowRef = useRef<HTMLSpanElement>(null);

	useLayoutEffect(() => {
		if (!show) return;
		const node = rowRef.current;
		if (!node) return;
		const rect = node.getBoundingClientRect();
		const previous = trackerRef.current;
		trackerRef.current = { key: rowKey, top: rect.top };
		// Same row: its highlight is already in place, and any travel still in flight stays relative to it.
		if (previous?.key === rowKey) return;
		if (previous && !reduced && Math.abs(previous.top - rect.top) <= 300) {
			const velocity = travel.getVelocity();
			travel.jump(previous.top + travel.get() - rect.top);
			animate(travel, 0, { ...motionTokens.spring.snappy, velocity });
			fade.jump(1);
		} else {
			// Nothing was highlighted, a long jump, or reduced motion: it fades in on its row, without travel.
			travel.jump(0);
			if (reduced) fade.jump(1);
			else {
				fade.jump(0);
				animate(fade, 1, { duration: motionTokens.duration.instant, ease: enter });
			}
		}
	}, [show, rowKey, reduced, trackerRef, travel, fade]);

	if (!show) return null;
	return (
		<motion.span
			ref={rowRef}
			className="nav-highlight"
			style={{ y: travel, opacity: fade }}
			aria-hidden="true"
		/>
	);
}

export function NavGroup({
	label,
	items,
	hovered,
	onHoverChange,
	highlight,
}: SidebarNavGroup & {
	hovered: string | null;
	onHoverChange: (key: string | null) => void;
	highlight: HighlightMotion;
}) {
	const pathname = usePathname();

	return (
		<SidebarGroup>
			{label && <SidebarGroupLabel>{label}</SidebarGroupLabel>}
			<SidebarMenu>
				{items.map((item) => {
					const isActive = item.path
						? pathname === item.path || pathname.startsWith(item.path + "/")
						: false;
					const key = item.path || item.title;
					const showHighlight = hovered === key || (hovered === null && isActive);
					const hasActiveSub = item.subItems?.some(
						(sub) => sub.path && (pathname === sub.path || pathname.startsWith(sub.path + "/"))
					);

					if (!item.subItems?.length) {
						return (
							<SidebarMenuItem
								key={item.title}
								onMouseEnter={() => onHoverChange(key)}
								onMouseLeave={() => onHoverChange(null)}
							>
								<SidebarMenuButton
									className="relative nav-item-btn"
									isActive={isActive}
									tooltip={item.title}
									render={<Link href={item.path || "#"} />}
								>
									<NavHighlight show={showHighlight} rowKey={key} highlight={highlight} />
									{item.icon && (
										<span className="hidden group-data-[collapsible=icon]:inline-flex shrink-0">
											{item.icon}
										</span>
									)}
									<span>{item.title}</span>
								</SidebarMenuButton>
							</SidebarMenuItem>
						);
					}

					return (
						<Collapsible
							className="group/collapsible"
							defaultOpen={isActive || !!hasActiveSub}
							key={`${item.title}-${pathname}`}
							render={
								<SidebarMenuItem
									onMouseEnter={() => onHoverChange(key)}
									onMouseLeave={() => onHoverChange(null)}
								/>
							}
						>
							<CollapsibleTrigger render={<SidebarMenuButton isActive={isActive} tooltip={item.title} className="relative nav-item-btn" />}>
								<NavHighlight show={showHighlight} rowKey={key} highlight={highlight} />
								{item.icon && (
									<span className="hidden group-data-[collapsible=icon]:inline-flex shrink-0">
										{item.icon}
									</span>
								)}
								<span>{item.title}</span>
								<ChevronRightIcon className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90 group-data-[collapsible=icon]:hidden" />
							</CollapsibleTrigger>
							<CollapsibleContent>
								<SidebarMenuSub>
									{item.subItems.map((subItem) => {
										const subActive = subItem.path ? pathname === subItem.path : false;
										return (
											<SidebarMenuSubItem key={subItem.title}>
												<SidebarMenuSubButton
													isActive={subActive}
													render={<Link href={subItem.path || "#"} />}
												>
													{subItem.icon}
													<span>{subItem.title}</span>
												</SidebarMenuSubButton>
											</SidebarMenuSubItem>
										);
									})}
								</SidebarMenuSub>
							</CollapsibleContent>
						</Collapsible>
					);
				})}
			</SidebarMenu>
		</SidebarGroup>
	);
}
