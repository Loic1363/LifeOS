import { AddIcon } from "@solar-icons/react/linear/add";
import { AltArrowRightIcon } from "@solar-icons/react/linear/alt-arrow-right";
import {
  useId,
  useLayoutEffect,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
} from "react";
import { AreaMarker, type MarkerArea } from "../AreaMarker/AreaMarker";
import { Icon } from "../Icon/Icon";
import styles from "./Sidebar.module.css";
import { useSidebarSlide, type SidebarSlide } from "./use-sidebar-slide";
import { useWording } from "../wording/WordingProvider";

export interface SidebarProps {
  header?: ReactNode;
  page?: ReactNode;
  pageOpen?: boolean;
  opensInPlace?: boolean;
  children: ReactNode;
}

function PagePanel({
  open,
  slide,
  children,
}: {
  open: boolean;
  slide: SidebarSlide;
  children: ReactNode;
}): ReactElement {
  const { page, onPageGone, onAnimationEnd } = slide;

  useLayoutEffect(() => {
    const panel = page.current;
    onPageGone(false);
    return () => {
      onPageGone(panel?.contains(document.activeElement) === true);
    };
  }, [page, onPageGone]);

  return (
    <div
      ref={page}
      className={styles["sections"]}
      data-part="page-navigation"
      hidden={!open}
      inert={!open}
      onAnimationEnd={onAnimationEnd}
    >
      {children}
    </div>
  );
}

export function Sidebar({
  header,
  page,
  pageOpen = false,
  opensInPlace = false,
  children,
}: SidebarProps): ReactElement {
  const { mainNavigation } = useWording().messages.frame;
  const hasPage = page !== undefined;
  const drilled = hasPage && pageOpen;
  const slide = useSidebarSlide(drilled, opensInPlace);
  return (
    <nav
      className={styles["sidebar"]}
      aria-label={mainNavigation}
      data-slide={slide.direction}
    >
      {header !== undefined && <div className={styles["header"]}>{header}</div>}
      <div
        ref={slide.menu}
        className={styles["sections"]}
        hidden={drilled}
        inert={drilled}
        onAnimationEnd={slide.onAnimationEnd}
      >
        {children}
      </div>
      {hasPage && (
        <PagePanel open={drilled} slide={slide}>
          {page}
        </PagePanel>
      )}
    </nav>
  );
}

export interface SidebarItemAction {
  label: string;
  icon: ReactNode;
  onClick: () => void;
}

export interface SidebarSectionProps {
  label?: string;
  action?: SidebarItemAction;
  children: ReactNode;
}

export function SidebarSection({
  label,
  action,
  children,
}: SidebarSectionProps): ReactElement {
  const labelId = useId();
  if (label === undefined) {
    return <ul className={styles["items"]}>{children}</ul>;
  }
  return (
    <section aria-labelledby={labelId}>
      <div className={styles["sectionHead"]}>
        <h2 id={labelId} className={styles["sectionLabel"]}>
          {label}
        </h2>
        {action !== undefined && (
          <button
            type="button"
            className={styles["sectionAction"]}
            aria-label={action.label}
            title={action.label}
            onClick={action.onClick}
          >
            {action.icon}
          </button>
        )}
      </div>
      <ul className={styles["items"]}>{children}</ul>
    </section>
  );
}

export interface SidebarItemProps {
  icon?: ReactNode;
  label: string;
  count?: number | string;
  active?: boolean;
  leadsToPages?: boolean;
  href?: string;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
}

export function SidebarItem({
  icon,
  label,
  count,
  active = false,
  leadsToPages = false,
  href,
  onClick,
}: SidebarItemProps): ReactElement {
  const current = active ? "page" : undefined;
  const content = (
    <>
      {icon !== undefined && <span className={styles["lead"]}>{icon}</span>}
      <span className={styles["label"]}>{label}</span>
      {count !== undefined && (
        <>
          {" "}
          <span className={styles["count"]}>{count}</span>
        </>
      )}
      {leadsToPages && (
        <span className={styles["pages"]} data-part="leads-to-pages">
          <Icon glyph={AltArrowRightIcon} size="sm" />
        </span>
      )}
    </>
  );
  return (
    <li className={styles["entry"]}>
      {href === undefined ? (
        <button
          type="button"
          className={styles["row"]}
          aria-current={current}
          onClick={onClick}
        >
          {content}
        </button>
      ) : (
        <a
          className={styles["row"]}
          href={href}
          aria-current={current}
          onClick={onClick}
        >
          {content}
        </a>
      )}
    </li>
  );
}

export interface SidebarAddItemProps {
  label: string;
  onClick?: () => void;
}

export function SidebarAddItem({
  label,
  onClick,
}: SidebarAddItemProps): ReactElement {
  return (
    <li className={styles["entry"]}>
      <button
        type="button"
        className={styles["row"]}
        data-muted="true"
        onClick={onClick}
      >
        <span className={styles["lead"]}>
          <Icon glyph={AddIcon} />
        </span>
        <span className={styles["label"]}>{label}</span>
      </button>
    </li>
  );
}

export interface SidebarCalendarItemProps {
  color: MarkerArea;
  label: string;
  visible: boolean;
  href: string;
  action?: SidebarItemAction;
  onToggle: () => void;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
}

export function SidebarCalendarItem({
  color,
  label,
  visible,
  href,
  action,
  onToggle,
  onClick,
}: SidebarCalendarItemProps): ReactElement {
  const { hide, show } = useWording().messages.frame.sidebar;
  return (
    <li className={styles["entry"]}>
      <div className={styles["splitRow"]} data-visible={visible}>
        <button
          type="button"
          className={styles["toggle"]}
          role="switch"
          aria-checked={visible}
          aria-label={show(label)}
          title={visible ? hide(label) : show(label)}
          onClick={onToggle}
        >
          <AreaMarker area={color} size="md" outlined={!visible} />
        </button>
        <a className={styles["splitLink"]} href={href} onClick={onClick}>
          <span className={styles["label"]}>{label}</span>
        </a>
        {action !== undefined && (
          <button
            type="button"
            className={styles["rowAction"]}
            aria-label={action.label}
            title={action.label}
            onClick={action.onClick}
          >
            {action.icon}
          </button>
        )}
      </div>
    </li>
  );
}
